import { createNativeGlassRenderer, supportsNativeRefraction } from '../native.js';
import type { GlassRenderer, GlassRendererOptions, GlassSuspendOptions } from '../types.js';
import { DocumentScroll } from './document-scroll.js';
import { GlassFrameScheduler } from './frame-scheduler.js';
import {
  appearanceCaptureAttribute,
  glassRendererAttribute,
  isRelevantScrollTarget,
} from './mutation-filter.js';
import { OcclusionCache } from './occlusion-cache.js';
import { SceneColorCache, surfaceLightness } from './scene-colors.js';
import { ScrollPlanes } from './scroll-planes.js';
import {
  computeSceneSignature,
  createStyleGetter,
  GlassSurfaceTracker,
} from './surface-observer.js';
import {
  clearGlassCanvases,
  isInsideExcluded,
  normalizeExcludedElements,
  sameElementList,
  syncRetainedCanvases,
} from './suspension.js';
import {
  getCanvasViewport,
  intersectsViewport,
  resolveDevicePixelRatio,
  syncCanvasDrawingSize,
} from './viewport.js';
import { getDocument, getWindow, observeGlassViewport } from './viewport-observation.js';
import {
  createChromaCanvas,
  createWebGLPassResources,
  getChromaContext,
  releaseWebGLContext,
  removeStaleGlassCanvases,
  syncChromaCanvasVisibility,
  type WebGLPassResources,
} from './webgl-surface-pass.js';

export { glassRendererAttribute };

const activeRenderers = new WeakMap<Document, GlassRenderer>();

class GlassRendererImpl implements GlassRenderer {
  private readonly ownerDocument: Document | undefined;
  private readonly maxDevicePixelRatio: number | undefined;
  private mounted = false;
  private viewport: ReturnType<typeof observeGlassViewport> | undefined;
  private active = false;
  // Undefined tracks the full scene; an empty exclusion list suspends every edge.
  private suspended: readonly Element[] | undefined;
  private resources: WebGLPassResources | undefined;
  private chromaCanvas: HTMLCanvasElement | undefined;
  private chromaContext: CanvasRenderingContext2D | undefined;
  private paintedEdges = false;
  private contextLost = false;
  private unavailable = false;
  private isRendering = false;
  private readonly occlusionCache = new OcclusionCache();
  private readonly sceneColorCache = new SceneColorCache();
  private readonly planes = new ScrollPlanes();
  private readonly tracker = new GlassSurfaceTracker();
  private readonly scheduler: GlassFrameScheduler;
  private readonly scroll = new DocumentScroll(() => {
    this.sceneSignature = 0;
    this.scheduler.scheduleRefresh(true);
  });
  private mutationRevision = 0;
  private sceneSignature = 0;
  private previousRendererAttribute: string | null = null;

  public constructor(options: GlassRendererOptions) {
    this.ownerDocument = getDocument(options.document);
    this.maxDevicePixelRatio = options.maxDevicePixelRatio;
    this.scheduler = new GlassFrameScheduler(
      {
        getDocument: () => this.ownerDocument,
        getWindow: () => getWindow(this.ownerDocument),
        isMounted: () => this.mounted,
        isActive: () => this.active,
        isSuspended: () => this.suspended !== undefined || this.capturingAppearance(),
        isContextLost: () => this.contextLost,
        wasCover: (element) => this.occlusionCache.covers.has(element),
        syncScrollMask: (target, view) => this.planes.syncScrollMask(target, view),
        activateIfNeeded: () => this.activateIfNeeded(),
        render: (force) => this.render(force, [], force),
        refresh: (force) => this.refresh(force),
      },
      this.tracker,
    );
  }

  private capturingAppearance(): boolean {
    return this.ownerDocument?.documentElement.hasAttribute(appearanceCaptureAttribute) === true;
  }

  private refreshOrProbe(uncapped: boolean): void {
    if (this.active) this.scheduler.scheduleRefresh(uncapped);
    else this.scheduler.queueActivationProbe();
  }

  private readonly handleViewportResize = (): void => {
    if (this.suspended) {
      if (this.suspended.length && !this.ownerDocument?.hidden) this.render(false, this.suspended);
      return;
    }
    this.scroll.invalidate(this.ownerDocument);
    this.mutationRevision++;
    this.refreshOrProbe(false);
  };

  private readonly handleElementResize: ResizeObserverCallback = (entries) => {
    if (!this.active || this.isRendering || this.ownerDocument?.hidden) return;
    if (this.capturingAppearance()) return;
    if (this.suspended) {
      const excluded = this.suspended;
      if (
        excluded.length > 0 &&
        entries.some(({ target }) => !isInsideExcluded(target, excluded))
      ) {
        this.render(false, excluded);
      }
      return;
    }
    this.scroll.invalidate(this.ownerDocument);
    const moving = this.scheduler.hasLiveEdgeMotion();
    this.render(false, [], moving);
    if (moving) this.scheduler.scheduleRefresh(true);
  };

  private readonly handleScroll = (event: Event): void => {
    const doc = this.ownerDocument;
    if (
      !doc ||
      doc.hidden ||
      this.suspended ||
      this.capturingAppearance() ||
      this.contextLost ||
      this.viewport?.reducedTransparency
    )
      return;
    this.scroll.track(event, doc);
    if (this.planes.followsScroll(event.target)) return;
    if (!this.active || !isRelevantScrollTarget(event, doc, this.resources?.canvas)) return;
    if (this.occlusionCache.scrolled(event, getWindow(doc))) this.sceneSignature = 0;
    this.scheduler.scheduleRefresh(true);
  };

  private readonly handleAppearanceChange = (): void => {
    this.invalidateScene();
    this.refreshOrProbe(true);
  };

  private readonly handleVisibilityChange = (): void => {
    if (!this.mounted) return;
    if (this.ownerDocument?.hidden) {
      this.scroll.stop();
      this.scheduler.pause();
      return;
    }
    if (this.suspended) return;
    this.mutationRevision++;
    this.refreshOrProbe(true);
  };

  private readonly handleMutations = (records: MutationRecord[]): void => {
    this.planes.syncVisibility(this.resources?.canvas, records);
    if (this.capturingAppearance()) {
      this.scroll.stop();
      return;
    }
    if (this.scheduler.trackDecorations(records)) return;
    if (this.suspended?.length) {
      syncRetainedCanvases(this.resources?.canvas, this.chromaCanvas, true, records);
    }
    if (records.some((record) => record.target === this.resources?.canvas)) {
      syncChromaCanvasVisibility(
        getWindow(this.ownerDocument),
        this.resources?.canvas,
        this.chromaCanvas,
      );
    }
    const change = this.tracker.classifyMutations(
      records,
      {
        ownerDocument: this.ownerDocument,
        canvas: this.resources?.canvas,
        chromaCanvas: this.chromaCanvas,
        colorProbe: this.resources?.colorProbe,
      },
      this.occlusionCache,
    );
    if (change === 'none') {
      if (this.active && this.scheduler.hasLiveDocumentEdgeMotion()) {
        this.scheduler.scheduleRefresh(true);
      }
      return;
    }
    this.scroll.invalidate(change === 'scene' ? this.ownerDocument : undefined);
    if (change === 'scene') this.mutationRevision += 1;
    this.refreshOrProbe(true);
  };

  private readonly handleTransparencyChange = (event: MediaQueryListEvent): void => {
    if (event.matches) this.releaseOptics();
    else if (this.mounted && !this.active && !this.contextLost) this.syncAfterActivation();
  };

  private readonly handleContextLoss = (event: Event): void => {
    event.preventDefault();
    if (!this.active) return;
    this.contextLost = true;
    this.scroll.stop();
    this.planes.clear();
    this.scheduler.pause();
    this.tracker.disconnectResizes();
    if (this.resources) this.resources.canvas.style.display = 'none';
    if (this.chromaCanvas) this.chromaCanvas.style.display = 'none';
    this.restoreRendererAttribute();
    this.active = false;
  };

  private readonly handleContextRestore = (): void => {
    if (!this.mounted || !this.contextLost) return;
    this.detachResources();
    if (!this.viewport?.reducedTransparency) this.syncAfterActivation();
  };

  public mount(): void {
    if (this.mounted || !this.ownerDocument?.body) return;
    const existing = activeRenderers.get(this.ownerDocument);
    if (existing !== undefined && existing !== this) return;

    this.mounted = true;
    activeRenderers.set(this.ownerDocument, this);
    const view = getWindow(this.ownerDocument);
    this.viewport = observeGlassViewport(this.ownerDocument, view, {
      scroll: this.handleScroll,
      toggle: this.handleAppearanceChange,
      scheme: this.handleAppearanceChange,
      transparency: this.handleTransparencyChange,
      visibility: this.handleVisibilityChange,
      motion: (event) => this.scheduler.trackMotionEvent(event),
      resize: this.handleViewportResize,
    });
    removeStaleGlassCanvases(this.ownerDocument, glassRendererAttribute);
    this.tracker.observeMutations(this.ownerDocument, view, this.handleMutations);
    this.syncAfterActivation();
  }

  public refresh(force = true): void {
    if (!this.mounted || this.suspended?.length === 0) return;
    if (!this.active && !this.activateIfNeeded()) return;
    this.scroll.invalidate();
    if (this.active) this.render(force, this.suspended);
  }

  public suspend(options?: GlassSuspendOptions): void {
    const excluded = normalizeExcludedElements(options?.exclude);
    if (this.suspended && sameElementList(this.suspended, excluded)) return;
    this.suspended = excluded;
    this.scroll.stop();
    this.scheduler.pause();
    if (excluded.length > 0) this.refresh();
    else if (this.active) this.clearSuspendedFrame();
  }

  public resume(): void {
    if (!this.suspended) return;
    this.suspended = undefined;
    syncRetainedCanvases(this.resources?.canvas, this.chromaCanvas, false);
    this.invalidateScene();
    this.refresh(true);
    if (this.active && this.scheduler.hasLiveEdgeMotion()) this.scheduler.scheduleRefresh(true);
  }

  public destroy(): void {
    if (!this.mounted) return;
    this.mounted = false;
    this.unavailable = false;
    this.suspended = undefined;
    this.viewport?.disconnect();
    this.viewport = undefined;
    this.releaseOptics();
    this.tracker.disconnectMutations();
    this.tracker.clearTopLayer();
    if (this.ownerDocument !== undefined && activeRenderers.get(this.ownerDocument) === this) {
      activeRenderers.delete(this.ownerDocument);
    }
  }

  private syncAfterActivation(): void {
    if (this.suspended?.length === 0) this.activateIfNeeded();
    else this.refresh(true);
  }

  private activateIfNeeded(): boolean {
    if (!this.mounted || this.active || this.contextLost || this.unavailable) return false;
    if (this.viewport?.reducedTransparency || !this.ownerDocument?.body) return false;
    const view = getWindow(this.ownerDocument);
    if (!view || !this.tracker.hasEffectiveGlass(this.ownerDocument, view)) return false;
    this.invalidateScene();
    removeStaleGlassCanvases(this.ownerDocument, glassRendererAttribute);
    const resources = createWebGLPassResources(this.ownerDocument);
    this.unavailable = !resources;
    if (!resources) return false;

    this.resources = resources;
    this.previousRendererAttribute =
      this.ownerDocument.documentElement.getAttribute(glassRendererAttribute);
    this.ownerDocument.documentElement.setAttribute(glassRendererAttribute, 'webgl');
    // Mount both planes before theme switches to keep sibling selectors stable.
    this.chromaCanvas = createChromaCanvas(this.ownerDocument, view);
    if (this.chromaCanvas) this.ownerDocument.body.append(this.chromaCanvas);
    this.ownerDocument.body.append(resources.canvas, resources.colorProbe);
    resources.canvas.addEventListener('webglcontextlost', this.handleContextLoss);
    resources.canvas.addEventListener('webglcontextrestored', this.handleContextRestore);
    this.tracker.observeResizes(view, this.handleElementResize);
    this.active = true;
    return true;
  }

  private invalidateScene(): void {
    this.scroll.invalidate();
    this.sceneColorCache.invalidate();
    this.mutationRevision++;
    this.sceneSignature = 0;
    this.scheduler.resetClock();
  }

  private restoreRendererAttribute(): void {
    const root = this.ownerDocument?.documentElement;
    if (!root) return;
    if (this.previousRendererAttribute === null) root.removeAttribute(glassRendererAttribute);
    else root.setAttribute(glassRendererAttribute, this.previousRendererAttribute);
  }

  private detachResources(): void {
    this.planes.clear();
    this.occlusionCache.clear();
    if (this.resources) {
      this.resources.canvas.removeEventListener('webglcontextlost', this.handleContextLoss);
      this.resources.canvas.removeEventListener('webglcontextrestored', this.handleContextRestore);
      this.resources.canvas.remove();
      this.resources.colorProbe.remove();
      if (!this.contextLost) {
        this.resources.gl.deleteProgram(this.resources.program);
        this.resources.gl.deleteBuffer(this.resources.buffer);
      }
      releaseWebGLContext(this.resources.gl);
      this.resources = undefined;
    }
    this.chromaCanvas?.remove();
    this.chromaCanvas = undefined;
    this.chromaContext = undefined;
    this.previousRendererAttribute = null;
    this.contextLost = false;
  }

  private clearSuspendedFrame(): void {
    this.planes.clear();
    if (!this.resources) return;
    clearGlassCanvases(this.resources, this.chromaCanvas, this.chromaContext);
    syncRetainedCanvases(this.resources.canvas, this.chromaCanvas, false);
    this.paintedEdges = false;
    this.sceneSignature = 0;
  }

  /** Remove every optical resource; structural observation stays installed. */
  private releaseOptics(): void {
    this.scroll.stop();
    this.scheduler.pause();
    this.paintedEdges = false;
    this.tracker.disconnectResizes();
    if (this.active) this.restoreRendererAttribute();
    this.detachResources();
    this.active = false;
  }

  private render(force = false, excluded: readonly Element[] = [], motion = false): void {
    const view = getWindow(this.ownerDocument);
    if (!this.active || !this.ownerDocument || !this.resources || !view) return;
    this.isRendering = true;
    try {
      this.planes.releaseExtent(this.resources.canvas, this.chromaCanvas);
      const getStyle = createStyleGetter(view);
      const { candidates, elements, windowed } = this.scroll.collect(
        view,
        this.tracker,
        getStyle,
        excluded,
        force || motion,
      );
      if (elements.length === 0) {
        // An active animation can cross zero and return before its end event.
        if (windowed || excluded.length || (motion && this.scheduler.hasLiveEdgeMotion()))
          this.clearSuspendedFrame();
        else this.releaseOptics();
        return;
      }
      const local = this.planes.prepare(elements, getStyle, view, windowed);
      this.tracker.syncCanvasHost(this.resources.canvas, this.chromaCanvas, local, view, getStyle);
      const viewport = getCanvasViewport(this.resources.canvas, this.ownerDocument, view);
      const visibleCandidates = candidates
        .filter(({ rect }) => intersectsViewport(rect, viewport))
        .sort((first, second) => first.rect.top - second.rect.top);
      const changedSurfaces = this.occlusionCache.updateSurfaceRects(
        candidates,
        getStyle,
        this.ownerDocument,
        motion,
        visibleCandidates,
      );
      const pixelRatio = resolveDevicePixelRatio(
        view,
        this.maxDevicePixelRatio,
        viewport,
        this.resources.drawingLimits,
      );
      const sceneSignature = computeSceneSignature(
        this.mutationRevision,
        viewport,
        pixelRatio,
        candidates,
        elements,
      );
      if (
        !force &&
        this.paintedEdges &&
        changedSurfaces.length === 0 &&
        this.sceneSignature === sceneSignature
      ) {
        return;
      }
      this.sceneSignature = sceneSignature;

      const { drawingWidth, drawingHeight } = syncCanvasDrawingSize(
        this.resources.canvas,
        viewport,
        pixelRatio,
      );
      this.resources.gl.viewport(0, 0, drawingWidth, drawingHeight);
      clearGlassCanvases(this.resources);
      this.paintedEdges = true;

      const sceneColors = this.sceneColorCache.resolve(
        getStyle(this.ownerDocument.documentElement),
        view,
        this.resources.colorProbe,
      );
      const needsChroma =
        this.chromaCanvas &&
        (sceneColors.isLight ||
          visibleCandidates.some(
            ({ element }) => surfaceLightness(getStyle(element), view, 0) === 1,
          ));
      if (needsChroma && this.chromaCanvas && !this.chromaContext) {
        this.chromaContext = getChromaContext(this.chromaCanvas);
        if (!this.chromaContext) this.chromaCanvas = undefined;
      }
      if (excluded.length) syncRetainedCanvases(this.resources.canvas, this.chromaCanvas, true);
      this.planes.draw(
        {
          ownerDocument: this.ownerDocument,
          view,
          resources: this.resources,
          chromaCanvas: this.chromaCanvas,
          chromaContext: needsChroma ? this.chromaContext : undefined,
          elements,
          measuredRects: new Map(candidates.map(({ element, rect }) => [element, rect])),
          visibleCandidates,
          changedSurfaces,
          mutationRevision: this.mutationRevision,
          viewport,
          pixelRatio,
          drawingWidth,
          drawingHeight,
          sceneColors,
          getStyle,
          occlusionCache: this.occlusionCache,
          useLocalEdge: this.tracker.useLocalEdge,
        },
        windowed,
      );
    } finally {
      this.isRendering = false;
    }
  }
}

export const createGlassRenderer = (options: GlassRendererOptions = {}): GlassRenderer => {
  const doc = getDocument(options.document);
  if (options.backend === 'native' && doc && supportsNativeRefraction(doc)) {
    return createNativeGlassRenderer(doc, activeRenderers);
  }
  return new GlassRendererImpl(options);
};
