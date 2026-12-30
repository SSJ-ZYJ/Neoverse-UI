import { createNativeGlassRenderer, supportsNativeRefraction } from '../native.js';
import { maxContourMasks } from '../surface-geometry.js';
import type { GlassRenderer, GlassRendererOptions, GlassSuspendOptions } from '../types.js';
import { GlassFrameScheduler } from './frame-scheduler.js';
import {
  appearanceCaptureAttribute,
  glassRendererAttribute,
  isDecorativeMotionMutation,
  isRelevantScrollTarget,
} from './mutation-filter.js';
import { OcclusionCache } from './occlusion-cache.js';
import { SceneColorCache } from './scene-colors.js';
import { ScrollPlanes } from './scroll-planes.js';
import { glassSelector } from './style-resolution.js';
import {
  computeSceneSignature,
  createStyleGetter,
  GlassSurfaceTracker,
} from './surface-observer.js';
import {
  clearGlassCanvases,
  isInsideExcluded,
  normalizeExcludedElements,
  querySurfaceCandidates,
  sameElementList,
  syncRetainedCanvases,
} from './suspension.js';
import {
  getCanvasViewport,
  intersectsViewport,
  normalizeMaxDevicePixelRatio,
  resolveDevicePixelRatio,
  syncCanvasDrawingSize,
} from './viewport.js';
import { getDocument, getWindow, observeGlassViewport } from './viewport-observation.js';
import {
  createChromaCanvas,
  createWebGLPassResources,
  getChromaContext,
  removeStaleGlassCanvases,
  syncChromaCanvasVisibility,
  type WebGLPassResources,
} from './webgl-surface-pass.js';

export { glassRendererAttribute };

const reducedTransparencyQuery = '(prefers-reduced-transparency: reduce)';
const systemDarkQuery = '(prefers-color-scheme: dark)';

const activeRenderers = new WeakMap<Document, GlassRenderer>();

class GlassRendererImpl implements GlassRenderer {
  private readonly ownerDocument: Document | undefined;
  private readonly maxDevicePixelRatio: number;
  private mounted = false;
  private stopViewportObservation: (() => void) | undefined;
  private active = false;
  // Undefined tracks the full scene; an empty exclusion list suspends every edge.
  private suspended: readonly Element[] | undefined;
  private resources: WebGLPassResources | undefined;
  private chromaCanvas: HTMLCanvasElement | undefined;
  private chromaContext: CanvasRenderingContext2D | undefined;
  private transparencyQuery: MediaQueryList | undefined;
  private systemSchemeQuery: MediaQueryList | undefined;
  private paintedEdges = false;
  private contextLost = false;
  private isRendering = false;
  private readonly occluderRects = new Float32Array(maxContourMasks * 4);
  private readonly occluderBases = new Float32Array(maxContourMasks * 4);
  private readonly occluderRadii = new Float32Array(maxContourMasks * 4);
  private readonly occlusionCache = new OcclusionCache();
  private readonly sceneColorCache = new SceneColorCache();
  private readonly planes = new ScrollPlanes();
  private readonly tracker = new GlassSurfaceTracker();
  private readonly scheduler: GlassFrameScheduler;
  private mutationRevision = 0;
  private sceneSignature = 0;
  private previousRendererAttribute: string | null = null;

  public constructor(options: GlassRendererOptions) {
    this.ownerDocument = getDocument(options.document);
    this.maxDevicePixelRatio = normalizeMaxDevicePixelRatio(options.maxDevicePixelRatio);
    this.scheduler = new GlassFrameScheduler(
      {
        getDocument: () => this.ownerDocument,
        getWindow: () => getWindow(this.ownerDocument),
        isMounted: () => this.mounted,
        isActive: () => this.active,
        isSuspended: () => this.suspended !== undefined || this.capturingAppearance(),
        isContextLost: () => this.contextLost,
        activateIfNeeded: () => this.activateIfNeeded(),
        render: (force) => this.render(force),
        refresh: (force) => this.refresh(force),
      },
      this.tracker,
    );
  }

  private capturingAppearance(): boolean {
    return this.ownerDocument?.documentElement.hasAttribute(appearanceCaptureAttribute) === true;
  }

  private readonly handleMotion = (event: Event): void => {
    this.scheduler.trackMotionEvent(event);
  };

  private refreshOrProbe(uncapped: boolean): void {
    if (this.active) this.scheduler.scheduleRefresh(uncapped);
    else this.scheduler.queueActivationProbe();
  }

  private readonly handleViewportResize = (): void => {
    if (this.suspended) {
      // The retained frame is in viewport coordinates, so even fixed chrome
      // can move when the CSS viewport or device pixel ratio changes.
      if (this.suspended.length > 0 && !this.ownerDocument?.hidden) {
        this.render(false, this.suspended);
      }
      return;
    }
    this.sceneSignature = 0;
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
    this.render(false);
    if (this.scheduler.hasLiveEdgeMotion()) this.scheduler.scheduleRefresh(true);
  };

  private readonly handleScroll = (event?: Event): void => {
    if (!isRelevantScrollTarget(event, this.ownerDocument, this.resources?.canvas)) return;
    if ((event?.target as Node | null)?.nodeType === 1) this.sceneSignature = 0;
    this.scheduler.scheduleRefresh(true);
  };

  private readonly handleToggle = (): void => {
    this.invalidateScene();
    this.refreshOrProbe(true);
  };

  private readonly handleSystemSchemeChange = (): void => {
    this.invalidateScene();
    this.scheduler.scheduleRefresh(true);
  };

  private readonly handleVisibilityChange = (): void => {
    if (!this.mounted) return;
    if (this.ownerDocument?.hidden) {
      this.scheduler.pause();
      return;
    }
    if (this.suspended) return;
    this.sceneSignature = 0;
    this.refreshOrProbe(true);
  };

  private readonly handleMutations = (records: MutationRecord[]): void => {
    this.planes.syncVisibility(this.resources?.canvas, records);
    if (this.capturingAppearance()) return;
    // Decorative-only batches must not force animation style resolution.
    if (records.every(isDecorativeMotionMutation)) return;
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
    this.planes.clear();
    this.scheduler.cancel();
    this.scheduler.clearMotionState();
    this.tracker.disconnectResizes();
    this.tracker.disconnectMutations();
    if (this.resources) this.resources.canvas.style.display = 'none';
    if (this.chromaCanvas) this.chromaCanvas.style.display = 'none';
    this.restoreRendererAttribute();
    this.active = false;
  };

  private readonly handleContextRestore = (): void => {
    if (!this.mounted || !this.contextLost) return;
    this.detachResources(false);
    const view = getWindow(this.ownerDocument);
    this.tracker.observeMutations(this.ownerDocument, view, this.handleMutations);
    if (this.transparencyQuery?.matches !== true) this.syncAfterActivation();
  };

  public mount(): void {
    if (this.mounted || !this.ownerDocument?.body) return;
    const existing = activeRenderers.get(this.ownerDocument);
    if (existing !== undefined && existing !== this) return;

    this.mounted = true;
    activeRenderers.set(this.ownerDocument, this);
    const view = getWindow(this.ownerDocument);
    this.transparencyQuery = view?.matchMedia?.(reducedTransparencyQuery);
    this.transparencyQuery?.addEventListener('change', this.handleTransparencyChange);
    this.systemSchemeQuery = view?.matchMedia?.(systemDarkQuery);
    this.systemSchemeQuery?.addEventListener('change', this.handleSystemSchemeChange);
    this.stopViewportObservation = observeGlassViewport(this.ownerDocument, view, {
      scroll: this.handleScroll,
      toggle: this.handleToggle,
      visibility: this.handleVisibilityChange,
      motion: this.handleMotion,
      resize: this.handleViewportResize,
    });
    // Observation starts without optics: a page with no eligible Glass surface
    // must not create a canvas, GL context, program or buffer.
    removeStaleGlassCanvases(this.ownerDocument, glassRendererAttribute);
    this.tracker.observeMutations(this.ownerDocument, view, this.handleMutations);
    this.syncAfterActivation();
  }

  public refresh(force = true): void {
    if (!this.mounted) return;
    if (!this.active && !this.activateIfNeeded()) return;
    if (this.active) this.render(force, this.suspended);
  }

  public suspend(options?: GlassSuspendOptions): void {
    const excluded = normalizeExcludedElements(options?.exclude);
    if (this.suspended && sameElementList(this.suspended, excluded)) return;
    this.suspended = excluded;
    this.scheduler.cancel();
    this.scheduler.clearMotionState();
    if (!this.active || !this.resources) return;
    if (excluded.length > 0) this.render(true, excluded);
    else this.clearSuspendedFrame();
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
    this.suspended = undefined;
    this.transparencyQuery?.removeEventListener('change', this.handleTransparencyChange);
    this.transparencyQuery = undefined;
    this.systemSchemeQuery?.removeEventListener('change', this.handleSystemSchemeChange);
    this.systemSchemeQuery = undefined;
    this.stopViewportObservation?.();
    this.stopViewportObservation = undefined;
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
    if (!this.mounted || this.active || this.contextLost) return false;
    if (this.transparencyQuery?.matches === true) return false;
    const view = getWindow(this.ownerDocument);
    if (!this.ownerDocument || !view) return false;
    if (!this.tracker.hasEffectiveGlass(this.ownerDocument, view, this.active)) return false;
    return this.activate();
  }

  private activate(): boolean {
    if (!this.mounted || this.active || !this.ownerDocument?.body) return false;
    this.invalidateScene();
    removeStaleGlassCanvases(this.ownerDocument, glassRendererAttribute);
    if (this.transparencyQuery?.matches === true) return false;
    const resources = createWebGLPassResources(this.ownerDocument);
    if (!resources) return false;

    this.resources = resources;
    this.previousRendererAttribute =
      this.ownerDocument.documentElement.getAttribute(glassRendererAttribute);
    this.ownerDocument.documentElement.setAttribute(glassRendererAttribute, 'webgl');
    // Mount both planes together. Inserting a sibling on the first dark-to-light
    // switch invalidates document selectors after the palette has already settled.
    const view = getWindow(this.ownerDocument);
    if (view) this.chromaCanvas = createChromaCanvas(this.ownerDocument, view);
    if (this.chromaCanvas) this.ownerDocument.body.append(this.chromaCanvas);
    this.ownerDocument.body.append(resources.canvas, resources.colorProbe);
    resources.canvas.addEventListener('webglcontextlost', this.handleContextLoss);
    resources.canvas.addEventListener('webglcontextrestored', this.handleContextRestore);
    this.tracker.observeResizes(view, this.handleElementResize);
    this.active = true;
    return true;
  }

  private invalidateScene(): void {
    this.sceneColorCache.invalidate();
    this.sceneSignature = 0;
    this.scheduler.resetClock();
  }

  private restoreRendererAttribute(): void {
    const root = this.ownerDocument?.documentElement;
    if (!root) return;
    if (this.previousRendererAttribute === null) root.removeAttribute(glassRendererAttribute);
    else root.setAttribute(glassRendererAttribute, this.previousRendererAttribute);
  }

  private detachResources(deleteGpuObjects: boolean): void {
    this.planes.clear();
    if (this.resources) {
      this.resources.canvas.removeEventListener('webglcontextlost', this.handleContextLoss);
      this.resources.canvas.removeEventListener('webglcontextrestored', this.handleContextRestore);
      this.resources.canvas.remove();
      this.resources.colorProbe.remove();
      if (deleteGpuObjects && !this.contextLost) {
        this.resources.gl.deleteProgram(this.resources.program);
        this.resources.gl.deleteBuffer(this.resources.buffer);
      }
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
    this.scheduler.cancel();
    this.scheduler.clearMotionState();
    this.paintedEdges = false;
    this.tracker.disconnectResizes();
    this.restoreRendererAttribute();
    this.detachResources(true);
    this.active = false;
  }

  private render(force = false, excluded: readonly Element[] = []): void {
    const view = getWindow(this.ownerDocument);
    if (!this.active || !this.ownerDocument || !this.resources || !view) return;
    this.isRendering = true;
    try {
      this.planes.releaseExtent(this.resources.canvas, this.chromaCanvas);
      const getStyle = createStyleGetter(view);
      const topLayer = this.tracker.getTopLayer(this.ownerDocument);
      const candidates = querySurfaceCandidates(
        this.ownerDocument,
        `${glassSelector}, [data-neoverse-glass-occluder]`,
        excluded,
      );
      const elements = this.tracker.collectElements(
        this.ownerDocument,
        candidates.map(({ element }) => element),
        getStyle,
        new Map(),
        topLayer,
        this.active && excluded.length === 0,
      );
      if (elements.length === 0) {
        if (excluded.length > 0) this.clearSuspendedFrame();
        else this.releaseOptics();
        return;
      }
      const local = this.planes.prepare(elements, getStyle, view);
      this.tracker.syncCanvasHost(this.resources.canvas, this.chromaCanvas, local, view);
      const viewport = getCanvasViewport(this.resources.canvas, this.ownerDocument, view);
      const visibleCandidates = candidates
        .filter(({ rect }) => intersectsViewport(rect, viewport))
        .sort((first, second) => first.rect.top - second.rect.top);
      const changedSurfaces = this.occlusionCache.updateSurfaceRects(candidates, getStyle);
      const pixelRatio = resolveDevicePixelRatio(view, this.maxDevicePixelRatio);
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
      if (sceneColors.isLight && this.chromaCanvas && !this.chromaContext) {
        this.chromaContext = getChromaContext(this.chromaCanvas);
        if (!this.chromaContext) this.chromaCanvas = undefined;
      }
      if (excluded.length > 0) {
        syncRetainedCanvases(this.resources.canvas, this.chromaCanvas, true);
      }
      this.planes.draw({
        ownerDocument: this.ownerDocument,
        view,
        resources: this.resources,
        chromaCanvas: this.chromaCanvas,
        chromaContext: this.chromaContext,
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
        occluderRects: this.occluderRects,
        occluderBases: this.occluderBases,
        occluderRadii: this.occluderRadii,
      });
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
