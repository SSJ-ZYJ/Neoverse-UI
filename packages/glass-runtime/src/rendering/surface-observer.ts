import { hasSpatialTransform, needsLocalClip } from '../surface-effects.js';
import {
  createTopLayerHelpers,
  type StyleGetter,
  type TopLayerHelpers,
} from '../surface-geometry.js';
import { isSceneMutation, type SceneMutationContext } from './mutation-filter.js';
import type { OcclusionCandidate } from './occlusion.js';
import type { OcclusionCache } from './occlusion-cache.js';
import { mixSignature, mixSignatureText } from './scene-colors.js';
import { canRenderGlassEdge, glassSelector } from './style-resolution.js';
import type { CanvasViewport } from './viewport.js';

type ObserverWindow = Window & {
  ResizeObserver?: typeof ResizeObserver;
  MutationObserver?: typeof MutationObserver;
};

export const createStyleGetter = (view: Window): StyleGetter => {
  const styleCache = new Map<Element, CSSStyleDeclaration>();
  return (element) => {
    let cached = styleCache.get(element);
    if (cached === undefined) {
      cached = view.getComputedStyle(element);
      styleCache.set(element, cached);
    }
    return cached;
  };
};

export const computeSceneSignature = (
  mutationRevision: number,
  viewport: CanvasViewport,
  pixelRatio: number,
  candidates: readonly OcclusionCandidate[],
  elements: readonly HTMLElement[],
): number => {
  let hash = 2166136261;
  hash = mixSignature(hash, mutationRevision);
  hash = mixSignature(hash, viewport.left);
  hash = mixSignature(hash, viewport.top);
  hash = mixSignature(hash, viewport.width);
  hash = mixSignature(hash, viewport.height);
  hash = mixSignature(hash, pixelRatio);
  for (const { rect } of candidates) {
    hash = mixSignature(hash, rect.left);
    hash = mixSignature(hash, rect.top);
    hash = mixSignature(hash, rect.width);
    hash = mixSignature(hash, rect.height);
  }
  for (const element of elements) {
    hash = mixSignatureText(hash, element.className);
    hash = mixSignatureText(hash, element.getAttribute?.('style') ?? '');
  }
  return hash || 1;
};

type EdgePath = 'webgl' | 'hidden' | 'masked' | 'css';

// A post-composited signal cannot reproduce an arbitrary DOM clip or color
// filter. Use the existing local edge field there, not a second filter pass.
function createEdgePath(getStyle: StyleGetter) {
  const paths = new Map<HTMLElement, EdgePath>();
  const resolve = (element: HTMLElement): EdgePath => {
    const cached = paths.get(element);
    if (cached) return cached;
    const style = getStyle(element);
    const parent = element.parentElement;
    let path: EdgePath = parent ? resolve(parent) : 'webgl';
    if (style.display === 'none' || style.opacity === '0') path = 'hidden';
    else if (
      path !== 'hidden' &&
      path !== 'css' &&
      parent &&
      element !== element.ownerDocument.body
    ) {
      const { clipPath, filter, maskImage, position } = style;
      if (
        hasSpatialTransform(style) ||
        needsLocalClip(clipPath) ||
        (filter && filter !== 'none' && !/^(?:blur\([^)]+\)\s*)+$/.test(filter)) ||
        (path === 'masked' && (position === 'fixed' || position === 'sticky'))
      )
        path = 'css';
      else if (maskImage && maskImage !== 'none') path = 'masked';
    }
    paths.set(element, path);
    return path;
  };
  return (element: HTMLElement): EdgePath => {
    const style = getStyle(element);
    if (style.visibility === 'hidden' || style.visibility === 'collapse') return 'hidden';
    const path = resolve(element);
    // ScrollPlanes projects ancestor masks and the scissor handles ancestor
    // insets. Neither clips the surface's own pseudo-element.
    if (path === 'hidden') return path;
    return (style.clipPath && style.clipPath !== 'none') ||
      (style.maskImage && style.maskImage !== 'none')
      ? 'css'
      : path;
  };
}

/** Owns Glass surface eligibility discovery plus ResizeObserver and MutationObserver tracking. */
export class GlassSurfaceTracker {
  public readonly observedGlassElements = new Set<HTMLElement>();
  private resizeObserver: ResizeObserver | undefined;
  private mutationObserver: MutationObserver | undefined;
  private topLayer: TopLayerHelpers | undefined;
  private readonly localEdges = new Set<HTMLElement>();

  public getTopLayer(ownerDocument: Document): TopLayerHelpers {
    const topLayer = this.topLayer ?? createTopLayerHelpers(ownerDocument);
    this.topLayer = topLayer;
    return topLayer;
  }

  public clearTopLayer(): void {
    this.topLayer = undefined;
  }

  public observeMutations(
    ownerDocument: Document | undefined,
    view: ObserverWindow | undefined,
    onMutations: MutationCallback,
  ): void {
    const MutationObserverCtor = view?.MutationObserver;
    if (!ownerDocument?.documentElement || !MutationObserverCtor) return;
    const observer = new MutationObserverCtor(onMutations);
    observer.observe(ownerDocument.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      // Ordinary overlays can restack through arbitrary attribute selectors.
      characterData: true,
    });
    this.mutationObserver = observer;
  }

  public disconnectMutations(): void {
    this.mutationObserver?.disconnect();
    this.mutationObserver = undefined;
  }

  public observeResizes(view: ObserverWindow | undefined, onResize: ResizeObserverCallback): void {
    const ResizeObserverCtor = view?.ResizeObserver;
    if (ResizeObserverCtor && !this.resizeObserver) {
      this.resizeObserver = new ResizeObserverCtor(onResize);
    }
  }

  // Move both planes, not their pixels. A bounded scene then scrolls and
  // clips as a unit even when the compositor scrolls ahead of the main thread.
  public syncCanvasHost(
    canvas: HTMLCanvasElement,
    chroma: HTMLCanvasElement | undefined,
    local: HTMLElement | undefined,
    view: Window,
    getStyle: StyleGetter,
  ): void {
    const { body, documentElement: root } = canvas.ownerDocument;
    const host = local ?? body;
    const moving =
      !local && (root.scrollHeight > root.clientHeight || root.scrollWidth > root.clientWidth);
    const position = moving || local ? 'absolute' : 'fixed';
    // Percentages on an absolute plane can otherwise resolve against the
    // entire positioned body, including its margins and page-length height.
    const bodyPosition = moving && getStyle(body).position;
    const bounds = bodyPosition && bodyPosition !== 'static' ? body.getBoundingClientRect() : null;
    const top = moving ? `${bounds ? -bounds.top - body.clientTop : view.scrollY}px` : '0px';
    const left = moving ? `${bounds ? -bounds.left - body.clientLeft : view.scrollX}px` : '0px';
    const width = moving ? `${root.clientWidth || view.innerWidth}px` : '100%';
    const height = moving ? `${root.clientHeight || view.innerHeight}px` : '100%';
    const sync = (plane: HTMLCanvasElement) => {
      const style = plane.style;
      if (style.position !== position) style.position = position;
      if (style.top !== top) style.top = top;
      if (style.left !== left) style.left = left;
      if (style.width !== width) style.width = width;
      if (style.height !== height) style.height = height;
      if (plane.parentElement !== host) host.append(plane);
    };
    if (chroma) sync(chroma);
    const changed = canvas.parentElement !== host;
    sync(canvas);
    if (!changed) return;
    if (local) this.resizeObserver?.observe(canvas);
    else this.resizeObserver?.unobserve(canvas);
  }

  // Re-evaluate owned passes without removing and re-adding their marker on
  // every frame. Never claim or remove a consumer's explicit CSS subtree.
  public readonly useLocalEdge = (element: HTMLElement, local: boolean): boolean => {
    if (local) {
      if (!element.hasAttribute('data-neoverse-glass-edge-pass')) {
        this.localEdges.add(element);
        element.dataset.neoverseGlassEdgePass = 'css';
      }
      return true;
    }
    if (this.localEdges.delete(element) && element.dataset.neoverseGlassEdgePass === 'css')
      delete element.dataset.neoverseGlassEdgePass;
    return (
      this.localEdges.size > 0 &&
      !!element.parentElement?.closest('[data-neoverse-glass-edge-pass="css"]')
    );
  };

  public disconnectResizes(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    this.observedGlassElements.clear();
    for (const element of this.localEdges) this.useLocalEdge(element, false);
  }

  public classifyMutations(
    records: readonly MutationRecord[],
    context: Omit<SceneMutationContext, 'observedGlassElements' | 'previousCover'>,
    occlusion: OcclusionCache,
  ): 'none' | 'motion' | 'scene' {
    const fullContext: SceneMutationContext = {
      ...context,
      observedGlassElements: this.observedGlassElements,
      previousCover: (element) => occlusion.covers.has(element),
    };
    let moved = false;
    for (const record of records) {
      // Renderer-owned canvases and decorative motion can share a batch
      // with a moving control. They do not invalidate unrelated masks.
      if (!isSceneMutation(record, fullContext)) continue;
      if (!occlusion.invalidateTransform(record)) return 'scene';
      moved = true;
    }
    return moved ? 'motion' : 'none';
  }

  private eligible(ownerDocument: Document, getStyle: StyleGetter, mounted: boolean) {
    const topLayer = this.getTopLayer(ownerDocument);
    const topLayerCache = new Map<Element, boolean>();
    const pathFor = createEdgePath(getStyle);
    for (const element of this.localEdges) {
      if (
        !element.isConnected ||
        !element.matches(glassSelector) ||
        !canRenderGlassEdge(element, getStyle, true) ||
        pathFor(element) === 'hidden'
      ) {
        this.useLocalEdge(element, false);
      }
    }
    return (element: HTMLElement): boolean => {
      if (
        element.matches('.ui-overlay-panel') ||
        !canRenderGlassEdge(element, getStyle, this.localEdges.has(element))
      )
        return false;
      if (topLayer.isInTopLayer(element, getStyle, topLayerCache)) return false;
      const path = pathFor(element);
      if (path === 'hidden') return false;
      if (path !== 'css') return true;
      if (mounted) this.useLocalEdge(element, true);
      return false;
    };
  }

  public hasEffectiveGlass(ownerDocument: Document, view: Window): boolean {
    const eligible = this.eligible(ownerDocument, createStyleGetter(view), false);
    for (const element of ownerDocument.querySelectorAll<HTMLElement>(glassSelector)) {
      if (!eligible(element)) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return true;
    }
    return false;
  }

  public collectElements(
    ownerDocument: Document,
    candidates: readonly OcclusionCandidate[],
    getStyle: StyleGetter,
    active: boolean,
  ): HTMLElement[] {
    const eligible = this.eligible(ownerDocument, getStyle, true);
    const currentElements: HTMLElement[] = [];
    for (const { element, rect } of candidates) {
      if (rect.width > 0 && rect.height > 0 && eligible(element)) currentElements.push(element);
    }
    if (active) {
      for (const element of currentElements) {
        if (!this.observedGlassElements.has(element)) {
          this.observedGlassElements.add(element);
          this.resizeObserver?.observe(element);
        }
      }
      const currentSet = new Set(currentElements);
      for (const element of this.observedGlassElements) {
        if (!currentSet.has(element)) {
          this.resizeObserver?.unobserve(element);
          this.observedGlassElements.delete(element);
        }
      }
    }
    return currentElements;
  }
}
