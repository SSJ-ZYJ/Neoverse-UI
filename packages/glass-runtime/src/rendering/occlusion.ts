import {
  type ContourMask,
  type Mat2,
  maxContourMasks,
  parseFirstNumber,
  resolveContourMask,
  type StyleGetter,
} from '../surface-geometry.js';

const occlusionAttribute = 'data-neoverse-glass-occlusion';
/** Bind to a region where only tracked surfaces and occluders can cover Glass edges. */
export const surfaceOcclusionProps = Object.freeze({ [occlusionAttribute]: 'surfaces' });
export const surfaceOcclusionSelector = `[${occlusionAttribute}="${surfaceOcclusionProps[occlusionAttribute]}"]`;

export const occluderSelector = '[data-neoverse-glass-occluder]';
const occlusionSampleInset = 2;
const documentPositionFollowing = 4;

export type Occluder = ContourMask & {
  /** Bounding radius retained for consumers of collectOccluders */
  radius: number;
  area: number;
  topmost: boolean;
};

export type OcclusionCandidate = {
  element: HTMLElement;
  rect: DOMRect;
  visible?: boolean;
};

export type OcclusionContext = {
  hitTest?: (x: number, y: number) => Element[];
  sortedByTop?: boolean;
  getStyle?: StyleGetter;
  matrixCache?: Map<Element, Mat2>;
};

const parseZIndex = (style: CSSStyleDeclaration): number | undefined => {
  const raw = style.zIndex.trim();
  if (raw === '' || raw === 'auto') return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const createsStackingContext = (element: Element, style: CSSStyleDeclaration): boolean => {
  if (element.parentElement === null) return true;
  if (style.isolation === 'isolate' || style.position === 'fixed' || style.position === 'sticky')
    return true;
  const zIndex = parseZIndex(style);
  if (zIndex !== undefined && style.position !== '' && style.position !== 'static') return true;
  if (parseFirstNumber(style.opacity, 1) < 1) return true;
  if (
    (style.transform && style.transform !== 'none') ||
    (style.rotate && style.rotate !== 'none') ||
    (style.scale && style.scale !== 'none') ||
    (style.translate && style.translate !== 'none') ||
    (style.filter && style.filter !== 'none') ||
    (style.backdropFilter && style.backdropFilter !== 'none') ||
    (style.clipPath && style.clipPath !== 'none') ||
    (style.maskImage && style.maskImage !== 'none') ||
    (style.mixBlendMode && style.mixBlendMode !== 'normal')
  ) {
    return true;
  }
  return false;
};

const ancestorChain = (element: Element): Element[] => {
  const chain: Element[] = [];
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    chain.push(node);
  }
  return chain.reverse();
};

const findPaintBranch = (
  chain: readonly Element[],
  startIndex: number,
  getStyle: StyleGetter,
): { zIndex: number; positioned: boolean } => {
  for (let index = startIndex; index < chain.length; index += 1) {
    const node = chain[index];
    if (node === undefined) continue;
    const style = getStyle(node);
    const zIndex = parseZIndex(style);
    if (zIndex !== undefined || createsStackingContext(node, style)) {
      return {
        zIndex: zIndex ?? 0,
        positioned: style.position !== '' && style.position !== 'static',
      };
    }
  }
  return { zIndex: 0, positioned: false };
};

// Approximate stacking only when hit testing cannot order a pointer-transparent plane.
const isStackedAbove = (candidate: Element, target: Element, getStyle: StyleGetter): boolean => {
  const candidateChain = ancestorChain(candidate);
  const targetChain = ancestorChain(target);
  let commonContextIndex = 0;
  const limit = Math.min(candidateChain.length, targetChain.length);
  for (let index = 0; index < limit; index += 1) {
    const node = candidateChain[index];
    if (node === undefined || node !== targetChain[index]) break;
    if (createsStackingContext(node, getStyle(node))) commonContextIndex = index;
  }
  const candidateLayer = findPaintBranch(candidateChain, commonContextIndex + 1, getStyle);
  const targetLayer = findPaintBranch(targetChain, commonContextIndex + 1, getStyle);
  if (candidateLayer.zIndex !== targetLayer.zIndex) {
    return candidateLayer.zIndex > targetLayer.zIndex;
  }
  if (candidateLayer.positioned !== targetLayer.positioned) {
    return candidateLayer.positioned;
  }
  return (target.compareDocumentPosition(candidate) & documentPositionFollowing) !== 0;
};

// The shared edge canvas paints above every overlay, so an edge must be
// masked wherever an overlay covers its surface. Hit-test a small grid of
// points against the real paint order: everything stacked above the surface
// (drawers, popovers, scrims) at any sample point occludes it. Elements with
// pointer-events: none are already excluded from the hit test, which keeps
// the renderer's own canvas and probe out of the results.
export const occlusionSamplePoints = (rect: {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}): Array<[number, number]> => {
  const clampX = (x: number): number =>
    Math.min(Math.max(x, rect.left + occlusionSampleInset), rect.right - occlusionSampleInset);
  const clampY = (y: number): number =>
    Math.min(Math.max(y, rect.top + occlusionSampleInset), rect.bottom - occlusionSampleInset);
  const midX = clampX(rect.left + rect.width / 2);
  const midY = clampY(rect.top + rect.height / 2);
  return [
    [midX, midY],
    [midX, clampY(rect.top)],
    [midX, clampY(rect.bottom)],
    [clampX(rect.left), midY],
    [clampX(rect.right), midY],
  ];
};

const intersectionArea = (rect: DOMRect, bounds: DOMRect): number => {
  const width = Math.min(rect.right, bounds.right) - Math.max(rect.left, bounds.left);
  const height = Math.min(rect.bottom, bounds.bottom) - Math.max(rect.top, bounds.top);
  return width > 0 && height > 0 ? width * height : 0;
};

export const isVisibleOccluder = (
  candidate: OcclusionCandidate,
  getStyle: StyleGetter,
): boolean => {
  if (candidate.visible !== undefined) return candidate.visible;
  for (let node: HTMLElement | null = candidate.element; node !== null; node = node.parentElement) {
    const style = getStyle(node);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      style.visibility === 'collapse' ||
      parseFirstNumber(style.opacity, 1) <= 0
    ) {
      candidate.visible = false;
      return false;
    }
  }
  candidate.visible = true;
  return true;
};

export const collectOccluders = (
  element: HTMLElement,
  bounds: DOMRect,
  ownerDocument: Document,
  view: Window,
  candidates: readonly OcclusionCandidate[] = [],
  includeInterior = false,
  context: OcclusionContext = {},
): Occluder[] =>
  collectFrameOccluders(
    element,
    bounds,
    ownerDocument,
    view,
    candidates,
    includeInterior,
    context,
    element.closest(surfaceOcclusionSelector) !== null,
    undefined,
    Infinity,
  ).sort(
    (first, second) => Number(second.topmost) - Number(first.topmost) || second.area - first.area,
  );

/** Restrict probes to tracked overlaps only after ruling out other content */
export const collectFrameOccluders = (
  element: HTMLElement,
  bounds: DOMRect,
  ownerDocument: Document,
  view: Window,
  candidates: readonly OcclusionCandidate[],
  includeInterior: boolean,
  context: OcclusionContext,
  declared: boolean,
  intersection?: [number, number],
  capacity = maxContourMasks,
): Occluder[] => {
  if (context.hitTest === undefined && typeof ownerDocument.elementsFromPoint !== 'function') {
    return [];
  }

  // A document-wide refresh can probe the same point for several surfaces.
  // The caller may supply a per-frame cache so WebKit pays for each hit test once.
  const hitTest =
    context.hitTest ??
    ((x: number, y: number): Element[] => ownerDocument.elementsFromPoint?.(x, y) ?? []);
  const getStyle: StyleGetter =
    context.getStyle ?? ((target: Element) => view.getComputedStyle(target));
  // Authored scenes declare every possible cover. Only ask the browser for
  // paint order where a candidate can actually reach a probe. Keep the
  // independent intersection probes below for covers between sample points.
  let samples = declared ? undefined : occlusionSamplePoints(bounds);
  let sampleMask = declared ? 0 : -1;
  if (declared) {
    for (const { element: candidate, rect } of candidates) {
      if (context.sortedByTop && rect.top >= bounds.bottom) break;
      if (
        candidate === element ||
        !intersectionArea(rect, bounds) ||
        (!includeInterior && element.contains(candidate)) ||
        candidate.contains(element)
      )
        continue;
      samples ??= occlusionSamplePoints(bounds);
      let bit = 1;
      for (const [x, y] of samples) {
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
          sampleMask |= bit;
        }
        bit <<= 1;
      }
      if (sampleMask === bit - 1) break;
    }
  }
  if (!samples) return [];
  if (intersection) samples.push(intersection);

  const matrixCache = context.matrixCache ?? new Map<Element, Mat2>();
  const occluders = new Map<Element, Occluder>();
  const addOccluder = (entry: Element, rect: DOMRect): Occluder | undefined => {
    if (rect.width <= 0 || rect.height <= 0) return;
    const mask = resolveContourMask(entry, rect, getStyle, matrixCache);
    const { clipPath, maskImage } = getStyle(entry);
    if ((clipPath && clipPath !== 'none') || (maskImage && maskImage !== 'none'))
      mask.requiresLocalEdge = true;
    const occluder = {
      ...mask,
      radius: Math.min(Math.max(...mask.radii), mask.width / 2, mask.height / 2),
      area: intersectionArea(rect, bounds),
      topmost: entry.getAttribute('data-neoverse-glass-occluder') === 'topmost',
    };
    // A rectangular scrim already masks the entire rim. Its contents can
    // have unrepresentable fades. Public collection still reports every cover.
    if (
      capacity !== Infinity &&
      occluder.topmost &&
      !mask.requiresLocalEdge &&
      !mask.rotated &&
      occluder.radius === 0 &&
      rect.left <= bounds.left &&
      rect.top <= bounds.top &&
      rect.right >= bounds.right &&
      rect.bottom >= bounds.bottom
    )
      return occluder;
    occluders.set(entry, occluder);
  };
  const transparentTarget = getStyle(element).pointerEvents === 'none';
  const coversMissingTarget = (entry: Element): boolean =>
    transparentTarget && !entry.contains(element) && isStackedAbove(entry, element, getStyle);
  let sampleIndex = 0;
  for (const [x, y] of samples) {
    if (!(sampleMask & (1 << sampleIndex++))) continue;
    const stack = hitTest(x, y);
    const elementIndex = stack.indexOf(element);
    // An interactive surface can miss its rounded silhouette. Only a
    // pointer-transparent target needs a stacking comparison in its absence.
    if (elementIndex === 0 || (elementIndex < 0 && !transparentTarget)) continue;
    for (const entry of stack) {
      if (entry === element) break;
      if (element.contains(entry) || occluders.has(entry)) {
        continue;
      }
      if (elementIndex < 0 && !coversMissingTarget(entry)) continue;
      // Native choice inputs deliberately cover the visible control with
      // opacity: 0 to preserve native hit testing. They do not cover its edge.
      if (!isVisibleOccluder({ element: entry as HTMLElement, rect: bounds }, getStyle)) continue;
      const fullMask = addOccluder(entry, entry.getBoundingClientRect());
      if (fullMask) return [fullMask];
      // One extra mask is enough to route an overfull rim to DOM compositing.
      if (occluders.size > capacity) return [...occluders.values()];
    }
  }

  // Probe actual overlapping Glass rectangles as well as the fixed samples.
  // This catches small overlays between sample points without a dense per-edge
  // hit-test grid. Rectangles are measured once per frame by the caller.
  for (const candidate of candidates) {
    // Callers that sort candidates by top can stop at the first rectangle below
    // the surface instead of scanning the rest of the document.
    if (context.sortedByTop === true && candidate.rect.top >= bounds.bottom) break;
    const entry = candidate.element;
    const rect = candidate.rect;
    if (
      entry === element ||
      (!includeInterior && element.contains(entry)) ||
      entry.contains(element) ||
      occluders.has(entry)
    )
      continue;

    const left = Math.max(bounds.left, rect.left);
    const right = Math.min(bounds.right, rect.right);
    const top = Math.max(bounds.top, rect.top);
    const bottom = Math.min(bounds.bottom, rect.bottom);
    if (left >= right || top >= bottom) continue;
    const reachesEdge =
      left <= bounds.left + occlusionSampleInset ||
      right >= bounds.right - occlusionSampleInset ||
      top <= bounds.top + occlusionSampleInset ||
      bottom >= bounds.bottom - occlusionSampleInset;
    if (!includeInterior && !reachesEdge) continue;

    // A non-interactive topmost overlay is absent from elementsFromPoint. Its
    // owner may explicitly declare that it sits above ordinary page surfaces,
    // or a pointer-events: none Glass surface may stack above via CSS paint order.
    if (entry.getAttribute('data-neoverse-glass-occluder') === 'topmost') {
      // Topmost is relative to the page. Two such planes (toast and dismiss
      // badge) must not cut holes in each other at their overlap.
      if (
        element.getAttribute('data-neoverse-glass-occluder') === 'topmost' &&
        !isStackedAbove(entry, element, getStyle)
      ) {
        continue;
      }
    } else if (getStyle(entry).pointerEvents === 'none') {
      if (!isStackedAbove(entry, element, getStyle)) continue;
    } else {
      const stack = hitTest((left + right) / 2, (top + bottom) / 2);
      const targetIndex = stack.indexOf(element);
      const candidateIndex = stack.findIndex((item) => item === entry || entry.contains(item));
      if (candidateIndex < 0) continue;
      if (targetIndex < 0 ? !coversMissingTarget(entry) : candidateIndex >= targetIndex) continue;
    }
    if (!isVisibleOccluder(candidate, getStyle)) continue;
    const fullMask = addOccluder(entry, rect);
    if (fullMask) return [fullMask];
    if (occluders.size > capacity) break;
  }

  return [...occluders.values()];
};
