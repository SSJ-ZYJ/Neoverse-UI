export interface CornerRadii {
  topLeft: number;
  topRight: number;
  bottomRight: number;
  bottomLeft: number;
}

export interface ChromeClipEdges {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface ChromeClipResult {
  clip: DOMRect;
  edges: ChromeClipEdges;
}

const documentPositionFollowing = 4;
const maxSearchDepth = 8;
const maxStickyChildDepth = 4;
const floatingEdgeTolerance = 32;
const stackedChromeGapTolerance = 24;

const skippedTags = new Set([
  'SCRIPT',
  'STYLE',
  'LINK',
  'META',
  'NOSCRIPT',
  'TEMPLATE',
  'SVG',
  'CANVAS',
  'IMG',
  'PICTURE',
  'VIDEO',
  'AUDIO',
  'IFRAME',
  'BR',
  'HR',
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'OPTION',
]);

export function createRect(left: number, top: number, width: number, height: number): DOMRect {
  const safeWidth = Math.max(0, width);
  const safeHeight = Math.max(0, height);
  if (typeof DOMRect === 'function') {
    return new DOMRect(left, top, safeWidth, safeHeight);
  }
  const right = left + safeWidth;
  const bottom = top + safeHeight;
  return {
    x: left,
    y: top,
    left,
    top,
    right,
    bottom,
    width: safeWidth,
    height: safeHeight,
    toJSON() {
      return { x: left, y: top, left, top, right, bottom, width: safeWidth, height: safeHeight };
    },
  };
}

export function intersectRect(a: DOMRect, b: DOMRect): DOMRect {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  return createRect(
    left,
    top,
    Math.min(a.right, b.right) - left,
    Math.min(a.bottom, b.bottom) - top,
  );
}

export function isVisibleRect(rect: DOMRect): boolean {
  return rect.width > 1 && rect.height > 1;
}

function parseZIndex(style: CSSStyleDeclaration): number | undefined {
  const raw = style.zIndex?.trim() ?? '';
  if (raw === '' || raw === 'auto') return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function createsStackingContext(
  element: Element,
  style: CSSStyleDeclaration,
  getStyle: (node: Element) => CSSStyleDeclaration,
): boolean {
  if (element.parentElement === null) return true;
  if (style.isolation === 'isolate') return true;
  if (style.position === 'fixed' || style.position === 'sticky') return true;
  const zIndex = parseZIndex(style);
  if (zIndex !== undefined) {
    if (style.position !== '' && style.position !== 'static') return true;
    const parentDisplay = getStyle(element.parentElement).display ?? '';
    if (parentDisplay.includes('flex') || parentDisplay.includes('grid')) return true;
  }
  const opacity = Number.parseFloat(style.opacity);
  if (Number.isFinite(opacity) && opacity < 1) return true;
  return Boolean(
    (style.transform && style.transform !== 'none') ||
      (style.rotate && style.rotate !== 'none') ||
      (style.scale && style.scale !== 'none') ||
      (style.translate && style.translate !== 'none') ||
      (style.filter && style.filter !== 'none') ||
      (style.backdropFilter && style.backdropFilter !== 'none') ||
      (style.mixBlendMode && style.mixBlendMode !== 'normal'),
  );
}

function ancestorChain(element: Element): Element[] {
  const chain: Element[] = [];
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    chain.push(node);
  }
  return chain.reverse();
}

function findPaintBranch(
  chain: readonly Element[],
  startIndex: number,
  getStyle: (node: Element) => CSSStyleDeclaration,
): { zIndex: number; positioned: boolean } {
  let positioned = false;
  for (let index = startIndex; index < chain.length; index += 1) {
    const node = chain[index];
    if (!node) continue;
    const style = getStyle(node);
    const isPositioned = style.position !== '' && style.position !== 'static';
    if (isPositioned) positioned = true;
    if (createsStackingContext(node, style, getStyle)) {
      return { zIndex: parseZIndex(style) ?? 0, positioned: positioned || isPositioned };
    }
  }
  return { zIndex: 0, positioned };
}

function isStackedAbove(
  candidate: Element,
  target: Element,
  getStyle: (node: Element) => CSSStyleDeclaration,
): boolean {
  const candidateChain = ancestorChain(candidate);
  const targetChain = ancestorChain(target);
  let commonContextIndex = 0;
  const limit = Math.min(candidateChain.length, targetChain.length);
  for (let index = 0; index < limit; index += 1) {
    const node = candidateChain[index];
    if (!node || node !== targetChain[index]) break;
    if (createsStackingContext(node, getStyle(node), getStyle)) commonContextIndex = index;
  }
  const candidateLayer = findPaintBranch(candidateChain, commonContextIndex + 1, getStyle);
  const targetLayer = findPaintBranch(targetChain, commonContextIndex + 1, getStyle);
  if (candidateLayer.zIndex !== targetLayer.zIndex) {
    return candidateLayer.zIndex > targetLayer.zIndex;
  }
  if (candidateLayer.positioned !== targetLayer.positioned) {
    return candidateLayer.positioned;
  }
  if (typeof target.compareDocumentPosition === 'function') {
    return (target.compareDocumentPosition(candidate) & documentPositionFollowing) !== 0;
  }
  return false;
}

function hasVisibleBackground(color: string | undefined): boolean {
  const normalized = color?.trim().toLowerCase() ?? '';
  if (!normalized || normalized === 'transparent') return false;
  const slashIndex = normalized.indexOf('/');
  if (slashIndex !== -1) {
    const alpha = Number.parseFloat(normalized.slice(slashIndex + 1));
    return Number.isFinite(alpha) && alpha > 0;
  }
  if (normalized.startsWith('rgba(') || normalized.startsWith('hsla(')) {
    const parts = normalized.slice(5, -1).split(',');
    const alpha = Number.parseFloat(parts[3] ?? '1');
    return Number.isFinite(alpha) && alpha > 0;
  }
  return true;
}

function hasPaintedSurface(style: CSSStyleDeclaration): boolean {
  if (style.pointerEvents === 'none') return false;
  if (style.visibility === 'hidden' || style.visibility === 'collapse') return false;
  if (hasVisibleBackground(style.backgroundColor)) return true;
  if (style.backgroundImage && style.backgroundImage !== 'none') return true;
  if (style.backdropFilter && style.backdropFilter !== 'none') return true;
  const webkitBackdrop = style.getPropertyValue?.('-webkit-backdrop-filter')?.trim();
  return Boolean(webkitBackdrop && webkitBackdrop !== 'none');
}

function expandFloatingEdge(
  rect: DOMRect,
  stickyRootRect: DOMRect | undefined,
  view: Window,
): DOMRect {
  let { left, top, right, bottom } = rect;
  const viewportHeight = view.innerHeight;
  const viewportWidth = view.innerWidth;
  if (
    bottom <= viewportHeight / 2 &&
    ((stickyRootRect && stickyRootRect.top <= 1) || top <= floatingEdgeTolerance)
  ) {
    top = Math.min(top, 0);
  }
  if (
    top >= viewportHeight / 2 &&
    ((stickyRootRect && stickyRootRect.bottom >= viewportHeight - 1) ||
      viewportHeight - bottom <= floatingEdgeTolerance)
  ) {
    bottom = Math.max(bottom, viewportHeight);
  }
  if (
    right <= viewportWidth / 2 &&
    ((stickyRootRect && stickyRootRect.left <= 1) || left <= floatingEdgeTolerance)
  ) {
    left = Math.min(left, 0);
  }
  if (
    left >= viewportWidth / 2 &&
    ((stickyRootRect && stickyRootRect.right >= viewportWidth - 1) ||
      viewportWidth - right <= floatingEdgeTolerance)
  ) {
    right = Math.max(right, viewportWidth);
  }
  return createRect(left, top, right - left, bottom - top);
}

function collectChromeOccluders(
  origin: HTMLImageElement,
  clip: DOMRect,
  view: Window,
  dialog?: HTMLDialogElement,
): DOMRect[] {
  const doc = origin.ownerDocument;
  const styleCache = new Map<Element, CSSStyleDeclaration>();
  const getStyle = (element: Element): CSSStyleDeclaration => {
    let cached = styleCache.get(element);
    if (!cached) {
      cached = view.getComputedStyle(element);
      styleCache.set(element, cached);
    }
    return cached;
  };
  const results: DOMRect[] = [];

  const inspect = (
    node: Element,
    depth: number,
    inStickyChrome: boolean,
    stickyRootRect: DOMRect | undefined,
  ): void => {
    if (node === dialog || skippedTags.has(node.tagName)) return;
    const style = getStyle(node);
    if (style.display === 'none') return;
    const opacity = Number.parseFloat(style.opacity);
    if (Number.isFinite(opacity) && opacity <= 0) return;

    const isStickyOrFixed = style.position === 'fixed' || style.position === 'sticky';
    if (createsStackingContext(node, style, getStyle) && !isStackedAbove(node, origin, getStyle)) {
      return;
    }

    if (isStickyOrFixed || inStickyChrome) {
      const rect = node.getBoundingClientRect();
      const rootRect = isStickyOrFixed ? rect : stickyRootRect;
      const chromeDepth = isStickyOrFixed && !inStickyChrome ? 0 : depth;
      if (hasPaintedSurface(style) && isStackedAbove(node, origin, getStyle)) {
        const effective = expandFloatingEdge(rect, rootRect, view);
        if (isVisibleRect(intersectRect(effective, clip))) {
          results.push(effective);
        }
        return;
      }
      if (chromeDepth >= maxStickyChildDepth || !('children' in node)) return;
      for (const child of Array.from(node.children)) {
        inspect(child, chromeDepth + 1, true, rootRect);
      }
      return;
    }

    if (depth >= maxSearchDepth || !('children' in node)) return;
    for (const child of Array.from(node.children)) {
      inspect(child, depth + 1, false, undefined);
    }
  };

  for (
    let branch: Element | null = origin;
    branch && branch !== doc?.documentElement;
    branch = branch.parentElement
  ) {
    const parent: Element | null = branch.parentElement;
    if (!parent?.children) continue;
    for (const sibling of Array.from(parent.children)) {
      if (sibling === branch || sibling === dialog) continue;
      inspect(sibling, 0, false, undefined);
    }
  }

  return results;
}

function nearestEdgeDistance(rect: DOMRect, view: Window): number {
  return Math.min(
    Math.max(0, rect.top),
    Math.max(0, view.innerHeight - rect.bottom),
    Math.max(0, rect.left),
    Math.max(0, view.innerWidth - rect.right),
  );
}

/** Trim a thumbnail's visible clip rect against higher-stacked sticky or fixed chrome. */
export function trimClipForChromeOccluders(
  origin: HTMLImageElement,
  initialClip: DOMRect,
  radii: CornerRadii,
  view: Window,
  dialog?: HTMLDialogElement,
): ChromeClipResult {
  let clip = initialClip;
  const edges: ChromeClipEdges = {};
  const occluders = collectChromeOccluders(origin, clip, view, dialog);
  if (occluders.length === 0) return { clip, edges };

  // Apply chrome closest to the viewport boundary first so stacked bars (such as a
  // sticky header above a sticky sub-navigation rail) trim inward in paint order.
  occluders.sort((a, b) => nearestEdgeDistance(a, view) - nearestEdgeDistance(b, view));

  let trimmedTop = false;
  let trimmedBottom = false;

  for (const occ of occluders) {
    if (!isVisibleRect(clip)) break;
    const hit = intersectRect(clip, occ);
    if (!isVisibleRect(hit)) continue;

    const effectiveTop =
      trimmedTop && occ.top > clip.top && occ.top - clip.top <= stackedChromeGapTolerance
        ? clip.top
        : occ.top;
    const effectiveBottom =
      trimmedBottom &&
      occ.bottom < clip.bottom &&
      clip.bottom - occ.bottom <= stackedChromeGapTolerance
        ? clip.bottom
        : occ.bottom;

    const horizontalSpan = hit.width >= clip.width * 0.5;
    const verticalSpan = hit.height >= clip.height * 0.5;
    if (!horizontalSpan && !verticalSpan) continue;

    type TrimCandidate = {
      area: number;
      next: DOMRect;
      edge: 'top' | 'bottom' | 'left' | 'right';
    };
    const candidates: TrimCandidate[] = [];

    if (horizontalSpan) {
      const below = Math.max(0, clip.bottom - effectiveBottom);
      const above = Math.max(0, effectiveTop - clip.top);
      if (below >= above) {
        const nextTop = Math.min(clip.bottom, Math.max(clip.top, effectiveBottom));
        const next = createRect(clip.left, nextTop, clip.width, clip.bottom - nextTop);
        candidates.push({ area: next.width * next.height, next, edge: 'top' });
      } else {
        const nextBottom = Math.max(clip.top, Math.min(clip.bottom, effectiveTop));
        const next = createRect(clip.left, clip.top, clip.width, nextBottom - clip.top);
        candidates.push({ area: next.width * next.height, next, edge: 'bottom' });
      }
    }

    if (verticalSpan) {
      const rightRemaining = Math.max(0, clip.right - occ.right);
      const leftRemaining = Math.max(0, occ.left - clip.left);
      if (rightRemaining >= leftRemaining) {
        const nextLeft = Math.min(clip.right, Math.max(clip.left, occ.right));
        const next = createRect(nextLeft, clip.top, clip.right - nextLeft, clip.height);
        candidates.push({ area: next.width * next.height, next, edge: 'left' });
      } else {
        const nextRight = Math.max(clip.left, Math.min(clip.right, occ.left));
        const next = createRect(clip.left, clip.top, nextRight - clip.left, clip.height);
        candidates.push({ area: next.width * next.height, next, edge: 'right' });
      }
    }

    candidates.sort((a, b) => b.area - a.area);
    const chosen = candidates[0];
    if (!chosen) continue;

    clip = chosen.next;
    if (chosen.edge === 'top') {
      trimmedTop = true;
      edges.top = clip.top;
      radii.topLeft = 0;
      radii.topRight = 0;
    } else if (chosen.edge === 'bottom') {
      trimmedBottom = true;
      edges.bottom = clip.bottom;
      radii.bottomLeft = 0;
      radii.bottomRight = 0;
    } else if (chosen.edge === 'left') {
      edges.left = clip.left;
      radii.topLeft = 0;
      radii.bottomLeft = 0;
    } else {
      edges.right = clip.right;
      radii.topRight = 0;
      radii.bottomRight = 0;
    }
  }

  return { clip, edges };
}
