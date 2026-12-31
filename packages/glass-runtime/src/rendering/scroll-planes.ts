import { isContainingBlockForFixed } from '../overflow-clip.js';
import type { StyleGetter } from '../surface-geometry.js';
import { surfaceOcclusionSelector } from './occlusion.js';
import { projectedStrip } from './projected-strip.js';
import { clearGlassCanvases, sameElementList } from './suspension.js';
import { type CanvasViewport, intersectsViewport } from './viewport.js';
import { drawGlassSurfacesPass, type SurfacePassInput } from './webgl-surface-pass.js';

// null denotes the viewport. The document element denotes normal page flow.
type Host = HTMLElement | null;

function scrolls(node: HTMLElement, style: CSSStyleDeclaration): boolean {
  return (
    /auto|scroll|hidden/.test(style.overflow) &&
    (node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth)
  );
}

function scrollHost(
  element: HTMLElement,
  root: HTMLElement,
  getStyle: StyleGetter,
  cache: Map<HTMLElement, Host>,
): Host {
  const resolve = (node: HTMLElement): Host => {
    const cached = cache.get(node);
    if (cached !== undefined) return cached;
    const style = getStyle(node);
    let host: Host;
    if (style.position === 'sticky') {
      // Sticky creates an isolated stacking context, not a scrollport. Blending
      // inside it paints the raw dodge signal over transparent pixels. Keep both
      // passes on the viewport plane; scroll updates track the unstuck rect.
      host = null;
    } else {
      let parent = node.parentElement;
      if (style.position === 'fixed') {
        // A filter on the document root does not capture viewport-fixed descendants.
        while (parent && parent !== root && !isContainingBlockForFixed(getStyle(parent))) {
          parent = parent.parentElement;
        }
        if (parent === root) parent = null;
      }
      if (!parent) host = null;
      else if (parent === root || parent === root.ownerDocument.body) host = root;
      else {
        const outer = getStyle(parent);
        host =
          (outer.maskImage && outer.maskImage !== 'none') || scrolls(parent, outer)
            ? parent
            : resolve(parent);
      }
    }
    cache.set(node, host);
    return host;
  };
  return resolve(element);
}

// A mask or an isolated ancestor can leave only the translucent surface tint
// behind the blend. Only keep the signal inside a known opaque backing.
function hasOpaqueBackdrop(style: CSSStyleDeclaration): boolean {
  const color = style.backgroundColor;
  return Boolean(
    color &&
      color !== 'transparent' &&
      !color.startsWith('rgba(') &&
      !color.includes('/') &&
      style.backgroundClip !== 'text',
  );
}

const portAnchorPrefix = '--neoverse-glass-port-';
let nextAnchor = 0;

function projectionNode<K extends 'canvas' | 'div' | 'span'>(doc: Document, tag: K) {
  const node = doc.createElement(tag);
  node.setAttribute('data-neoverse-glass-projection', '');
  node.setAttribute('aria-hidden', 'true');
  node.style.pointerEvents = 'none';
  return node;
}

interface Plane {
  context: CanvasRenderingContext2D;
  layer: HTMLElement;
}

function makePlane(host: HTMLElement, fixed: boolean, external: boolean): Plane {
  const doc = host.ownerDocument;
  const canvas = projectionNode(doc, 'canvas');
  canvas.style.position = fixed || external ? 'fixed' : 'absolute';
  canvas.style.maxWidth = 'none';
  canvas.style.maxHeight = 'none';
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Cannot present a Glass scroll layer');
  const layer = external ? projectionNode(doc, 'div') : canvas;
  if (external) {
    layer.style.position = 'fixed';
    layer.append(canvas);
  }
  layer.style.zIndex = '2147483646';
  const parent = external ? doc.body : host;
  parent.append(layer);
  return { context, layer };
}

function nestedClip(parent: HTMLElement, canvas: HTMLCanvasElement): HTMLElement {
  const child = parent.firstElementChild;
  if (child && child !== canvas) return child as HTMLElement;
  const clip = projectionNode(parent.ownerDocument, 'div');
  clip.style.position = 'fixed';
  parent.append(clip);
  clip.append(canvas);
  return clip;
}

function placeLayer(style: CSSStyleDeclaration, left: number, top: number, anchor?: string): void {
  if (anchor) {
    style.setProperty('position-anchor', anchor);
    // A point can scroll offscreen while part of its bitmap is still visible.
    style.setProperty('position-visibility', 'always');
    style.left = `anchor(left, ${left}px)`;
    style.top = `anchor(top, ${top}px)`;
  } else {
    style.removeProperty('position-anchor');
    style.left = `${left}px`;
    style.top = `${top}px`;
  }
}

function placeClip(
  clip: HTMLElement,
  rect: CanvasViewport,
  mask: string,
  clipPath: string,
  anchor: string,
): void {
  const { style } = clip;
  placeLayer(style, rect.left, rect.top, anchor);
  style.width = `${rect.width}px`;
  style.height = `${rect.height}px`;
  style.clipPath = clipPath;
  style.mask = mask;
}

// Keep the fade stationary while the projected bitmap moves inside it. Blend
// the masked result, not the gray WebGL signal inside a transparent group.
function syncClips(
  host: HTMLElement,
  bounds: CanvasViewport,
  getStyle: StyleGetter,
  edge: Plane,
  chroma: Plane | undefined,
): void {
  let edgeClip = edge.layer;
  let chromaClip = chroma?.layer;
  const { body } = host.ownerDocument;
  for (let node: HTMLElement | null = host; node && node !== body; node = node.parentElement) {
    const style = getStyle(node);
    const masked = style.maskImage && style.maskImage !== 'none';
    const name = node.style.getPropertyValue('anchor-name');
    const anchor = name.startsWith(portAnchorPrefix) ? name : '';
    if (node !== host) {
      if (!masked && !anchor) continue;
      edgeClip = nestedClip(edgeClip, edge.context.canvas);
      if (chromaClip && chroma) chromaClip = nestedClip(chromaClip, chroma.context.canvas);
    }
    const rect = node === host ? bounds : node.getBoundingClientRect();
    const mask = masked ? style.mask : 'none';
    const clipPath = style.clipPath === 'none' ? 'inset(0)' : style.clipPath;
    placeClip(edgeClip, rect, mask, clipPath, anchor);
    if (chromaClip) placeClip(chromaClip, rect, mask, clipPath, anchor);
  }
  if (edgeClip !== edge.context.canvas.parentElement) edgeClip.replaceChildren(edge.context.canvas);
  if (chromaClip && chroma && chromaClip !== chroma.context.canvas.parentElement) {
    chromaClip.replaceChildren(chroma.context.canvas);
  }
}

// The shared GL drawing buffer supplies only edge pixels. Each independent
// scroll node presents its own cropped region; never sample page content.
class Projection {
  private readonly edge: Plane;
  private chroma?: Plane;
  private readonly anchor?: HTMLElement;
  private readonly portAnchor?: string;
  private readonly previousPosition?: string;

  constructor(
    private readonly host: HTMLElement,
    private readonly fixed: boolean,
    style: CSSStyleDeclaration,
    readonly external: boolean,
  ) {
    if (!fixed && style.position === 'static') {
      this.previousPosition = host.style.position;
      host.style.position = 'relative';
    }
    if (external && host.ownerDocument.defaultView?.CSS?.supports('position-anchor', '--origin')) {
      // Both passes follow a single zero-size point in the scrolling content,
      // including compositor scrolls that precede the next renderer update.
      this.anchor = projectionNode(host.ownerDocument, 'span');
      this.anchor.style.position = 'absolute';
      this.anchor.style.width = '0';
      this.anchor.style.height = '0';
      this.anchor.style.setProperty('anchor-name', `--neoverse-glass-${++nextAnchor}`);
      host.append(this.anchor);
      // The clip follows the port, not its contents, when an outer region scrolls.
      // Leave any author-defined anchor name untouched.
      if (
        style.getPropertyValue('anchor-name') === 'none' &&
        !host.style.getPropertyValue('anchor-name')
      ) {
        this.portAnchor = `${portAnchorPrefix}${nextAnchor}`;
        host.style.setProperty('anchor-name', this.portAnchor);
      }
    }
    this.edge = makePlane(host, fixed, external);
  }

  dispose(): void {
    this.anchor?.remove();
    if (this.portAnchor && this.host.style.getPropertyValue('anchor-name') === this.portAnchor) {
      this.host.style.removeProperty('anchor-name');
    }
    this.edge.layer.remove();
    this.chroma?.layer.remove();
    if (this.previousPosition !== undefined && this.host.style.position === 'relative') {
      this.host.style.position = this.previousPosition;
    }
  }

  syncVisibility(source: HTMLCanvasElement): void {
    const visibility = source.style.visibility;
    const display = source.ownerDocument.defaultView?.getComputedStyle(source).display;
    this.edge.layer.style.visibility = visibility;
    this.edge.layer.style.display = display === 'none' ? 'none' : 'block';
    if (this.chroma) {
      this.chroma.layer.style.visibility = visibility;
      this.chroma.layer.style.display = this.edge.layer.style.display;
    }
  }

  syncScrollMask(port: Element, view: Window): void {
    if (port !== this.host) {
      // Nested projections also carry the masks of their outer scrollports.
      syncClips(
        this.host,
        this.host.getBoundingClientRect(),
        (el) => view.getComputedStyle(el),
        this.edge,
        this.chroma,
      );
      return;
    }
    const { mask } = view.getComputedStyle(port);
    this.edge.layer.style.mask = mask;
    if (this.chroma) this.chroma.layer.style.mask = mask;
  }

  private retained = false;

  followsScroll(): boolean {
    return this.retained && this.anchor?.parentElement === this.host;
  }

  paint(input: SurfacePassInput, bounds: CanvasViewport, windowed: boolean): void {
    const strip =
      this.anchor && !windowed && this.host.matches(surfaceOcclusionSelector)
        ? projectedStrip(this.host, bounds, input)
        : undefined;
    this.retained = !!strip;
    if (strip) {
      // Move the drawing origin, not the DOM clip. The anchor carries the
      // entire strip, including rows beyond the currently visible portion.
      const top = strip.top;
      input = {
        ...input,
        viewport: { ...input.viewport, top, bottom: top + input.viewport.height },
      };
    }
    drawGlassSurfacesPass(input, strip ? this.host : undefined);

    const region = strip ?? bounds;
    const { resources, chromaCanvas, viewport, pixelRatio } = input;
    const { host } = this;
    const sx = !this.fixed && host.offsetWidth ? bounds.width / host.offsetWidth : 1;
    const sy = !this.fixed && host.offsetHeight ? bounds.height / host.offsetHeight : 1;
    const x = Math.max(0, Math.floor((bounds.left - viewport.left) * pixelRatio));
    const y = Math.max(0, Math.floor((region.top - viewport.top) * pixelRatio));
    const width =
      Math.min(input.drawingWidth, Math.ceil((bounds.right - viewport.left) * pixelRatio)) - x;
    const height =
      Math.min(input.drawingHeight, Math.ceil((region.bottom - viewport.top) * pixelRatio)) - y;
    const left = viewport.left + x / pixelRatio;
    const top = viewport.top + y / pixelRatio;
    const localX = this.fixed
      ? left
      : (left - bounds.left) / sx + host.scrollLeft - host.clientLeft;
    const localY = this.fixed ? top : (top - bounds.top) / sy + host.scrollTop - host.clientTop;
    // A framework can replace the scroll contents without replacing the port.
    // Reuse the original marker or local bitmaps rather than losing scroll tracking.
    if (this.anchor) {
      if (this.anchor.parentElement !== host) host.append(this.anchor);
      this.anchor.style.left = `${localX}px`;
      this.anchor.style.top = `${localY}px`;
    } else if (!this.external && this.edge.layer.parentElement !== host) {
      if (this.chroma) host.append(this.chroma.layer);
      host.append(this.edge.layer);
    }
    const origin = this.anchor?.style.getPropertyValue('anchor-name');
    const copy = ({ context, layer }: Plane, source: HTMLCanvasElement) => {
      const canvas = context.canvas;
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      if (this.external) placeLayer(canvas.style, left, top, origin);
      else {
        canvas.style.left = `${localX}px`;
        canvas.style.top = `${localY}px`;
      }
      canvas.style.width = `${width / pixelRatio / (this.external ? 1 : sx)}px`;
      canvas.style.height = `${height / pixelRatio / (this.external ? 1 : sy)}px`;
      layer.style.mixBlendMode = source.style.mixBlendMode;
      context.globalCompositeOperation = 'copy';
      context.drawImage(source, x, y, width, height, 0, 0, width, height);
    };
    if (chromaCanvas && input.chromaContext) {
      if (!this.chroma) {
        this.chroma = makePlane(host, this.fixed, this.external);
        this.edge.layer.before(this.chroma.layer);
      }
      copy(this.chroma, chromaCanvas);
    } else if (this.chroma) {
      const { context } = this.chroma;
      context.clearRect(0, 0, context.canvas.width, context.canvas.height);
    }
    if (this.external) syncClips(host, bounds, input.getStyle, this.edge, this.chroma);
    copy(this.edge, resources.canvas);
    this.syncVisibility(resources.canvas);
  }
}

export class ScrollPlanes {
  private readonly projections = new Map<Host, Projection>();
  private readonly owners = new Map<HTMLElement, Host>();
  private fixed: HTMLElement[] | undefined;

  syncScrollMask(port: Element, view: Window): boolean {
    let projected = false;
    for (const [host, plane] of this.projections) {
      if (!host || !plane.external || !port.contains(host)) continue;
      plane.syncScrollMask(port, view);
      projected = true;
    }
    return projected;
  }

  followsScroll(target: EventTarget | null): boolean {
    return this.projections.get(target as HTMLElement)?.followsScroll() ?? false;
  }

  // At the end of the page an old viewport-sized bitmap can itself hold
  // scrollHeight open after a resize or content removal. Release its offset
  // before measuring the new scroll position and surface rectangles.
  releaseExtent(canvas: HTMLCanvasElement, chroma: HTMLCanvasElement | undefined): void {
    const { body, documentElement: root } = canvas.ownerDocument;
    if (canvas.parentElement !== body || canvas.style.position !== 'absolute') return;
    const { top, left } = canvas.style;
    if (top !== '0px' && root.scrollTop + canvas.offsetHeight >= root.scrollHeight - 1) {
      canvas.style.top = '0px';
      if (chroma) chroma.style.top = '0px';
    }
    if (left !== '0px' && root.scrollLeft + canvas.offsetWidth >= root.scrollWidth - 1) {
      canvas.style.left = '0px';
      if (chroma) chroma.style.left = '0px';
    }
  }

  clear(): void {
    for (const plane of this.projections.values()) plane.dispose();
    this.projections.clear();
    this.owners.clear();
    this.fixed = undefined;
  }

  syncVisibility(canvas: HTMLCanvasElement | undefined, records: readonly MutationRecord[]): void {
    if (!canvas || !this.projections.size) return;
    if (
      records.some(
        ({ target }) => target === canvas || target === canvas.ownerDocument.documentElement,
      )
    ) {
      for (const plane of this.projections.values()) plane.syncVisibility(canvas);
    }
  }

  // A small masked scene can use the shared canvas directly, including the
  // portion outside the current viewport. Long pages keep viewport-sized buffers.
  prepare(
    elements: HTMLElement[],
    getStyle: StyleGetter,
    view: Window,
    windowed: boolean,
  ): HTMLElement | undefined {
    this.owners.clear();
    const root = view.document.documentElement;
    for (const element of elements) scrollHost(element, root, getStyle, this.owners);
    // A partial window cannot establish that every edge shares a local host.
    if (windowed) return;
    const first = elements[0];
    const host = first && this.owners.get(first);
    if (
      host &&
      host !== root &&
      hasOpaqueBackdrop(getStyle(host)) &&
      getStyle(host).position === 'relative' &&
      !scrolls(host, getStyle(host)) &&
      host.clientHeight <= view.innerHeight * 2 &&
      host.clientWidth <= view.innerWidth * 2 &&
      elements.every((element) => this.owners.get(element) === host)
    )
      return host;
    return undefined;
  }

  draw(input: SurfacePassInput, windowed: boolean): void {
    const { ownerDocument, resources, elements, viewport, measuredRects, getStyle } = input;
    const root = ownerDocument.documentElement;
    const local = resources.canvas.parentElement !== ownerDocument.body;
    const groups = new Map<Host, HTMLElement[]>();
    const main: HTMLElement[] = [];
    const moving = resources.canvas.style.position === 'absolute';
    for (const element of elements) {
      const host = this.owners.get(element);
      if (local || host === undefined || host === root || (!moving && host === null)) {
        main.push(element);
        continue;
      }
      const rect = measuredRects.get(element);
      if (
        !rect ||
        (!intersectsViewport(rect, viewport) &&
          (windowed || !host?.matches(surfaceOcclusionSelector)))
      )
        continue;
      let group = groups.get(host);
      if (!group) {
        group = [];
        groups.set(host, group);
      }
      group.push(element);
    }
    for (const [host, plane] of this.projections) {
      if (!groups.has(host)) {
        plane.dispose();
        this.projections.delete(host);
      }
    }
    const previous = this.fixed;
    this.fixed = groups.get(null);
    for (const [host, group] of groups) {
      const bounds = host?.getBoundingClientRect() ?? viewport;
      if (!intersectsViewport(bounds, viewport)) {
        this.projections.get(host)?.dispose();
        this.projections.delete(host);
        continue;
      }
      const target = host ?? ownerDocument.body;
      const style = getStyle(target);
      const external = host !== null && !hasOpaqueBackdrop(style);
      let projection = this.projections.get(host);
      if (!projection || projection.external !== external) {
        projection?.dispose();
        projection = new Projection(target, !host, style, external);
        this.projections.set(host, projection);
      }
      // Fixed planes already own an independent composited bitmap. Never reuse
      // one on a moving clip, a newly arriving cover or an ambiguous paint order.
      if (
        host === null &&
        windowed &&
        previous &&
        sameElementList(previous, group) &&
        group.every((element) => {
          const rect = measuredRects.get(element);
          return (
            rect &&
            getStyle(element).position === 'fixed' &&
            input.occlusionCache.canRetain(element, rect, input.mutationRevision, getStyle)
          );
        })
      )
        continue;
      projection.paint({ ...input, elements: group }, bounds, windowed);
      clearGlassCanvases(resources);
    }
    drawGlassSurfacesPass({ ...input, elements: main });
  }
}
