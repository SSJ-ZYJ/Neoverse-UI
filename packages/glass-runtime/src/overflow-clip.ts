type ClipBounds = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

export type ClipRect = ClipBounds & {
  width: number;
  height: number;
};

export type OverflowClipCache = Map<HTMLElement, ClipBounds>;

const unclippedBounds: ClipBounds = {
  left: -Infinity,
  top: -Infinity,
  right: Infinity,
  bottom: Infinity,
};

const clipsOverflowAxis = (value: string): boolean =>
  value === 'auto' || value === 'clip' || value === 'hidden' || value === 'scroll';

const parseInsetLength = (token: string | undefined, base: number): number | undefined => {
  const trimmed = token?.trim();
  if (!trimmed) return undefined;
  const value = Number.parseFloat(trimmed);
  if (!Number.isFinite(value)) return undefined;
  if (trimmed.endsWith('%')) return (value / 100) * base;
  if (trimmed.endsWith('px')) return value;
  return value === 0 ? 0 : undefined;
};

// Curtain reveals and consumers animate `clip-path: inset(...)` on wrappers
// outside the fixed edge canvas. Intersect the inset box so rims cannot paint
// beyond the reveal boundary on the document-level canvas.
const resolveInsetClip = (style: CSSStyleDeclaration, rect: DOMRect): ClipBounds | undefined => {
  const raw = style.clipPath?.trim();
  if (!raw?.startsWith('inset(') || !raw.endsWith(')')) return undefined;
  const body =
    raw
      .slice(6, -1)
      .split(/\s+round\s+/i)[0]
      ?.trim() ?? '';
  const parts = body.split(/\s+/).filter(Boolean);
  if (parts.length < 1 || parts.length > 4) return undefined;
  const t = parseInsetLength(parts[0], rect.height);
  const r = parseInsetLength(parts[1] ?? parts[0], rect.width);
  const b = parseInsetLength(parts[2] ?? parts[0], rect.height);
  const l = parseInsetLength(parts[3] ?? parts[1] ?? parts[0], rect.width);
  if (t === undefined || r === undefined || b === undefined || l === undefined) return undefined;
  return { left: rect.left + l, top: rect.top + t, right: rect.right - r, bottom: rect.bottom - b };
};

const intersectBounds = (first: ClipBounds, second: ClipBounds): ClipBounds => ({
  left: Math.max(first.left, second.left),
  top: Math.max(first.top, second.top),
  right: Math.min(first.right, second.right),
  bottom: Math.min(first.bottom, second.bottom),
});

const applyAncestorClip = (
  inherited: ClipBounds,
  ancestor: HTMLElement,
  style: CSSStyleDeclaration,
  requireContainingBlock: boolean,
): ClipBounds => {
  if (requireContainingBlock && !isContainingBlockForFixed(style)) return inherited;
  const clipX = clipsOverflowAxis(style.overflowX || style.overflow);
  const clipY = clipsOverflowAxis(style.overflowY || style.overflow);
  const rect = ancestor.getBoundingClientRect();
  const inset = resolveInsetClip(style, rect);
  if (!clipX && !clipY && inset === undefined) return inherited;
  const overflowBounds: ClipBounds = {
    left: clipX ? rect.left : -Infinity,
    top: clipY ? rect.top : -Infinity,
    right: clipX ? rect.right : Infinity,
    bottom: clipY ? rect.bottom : Infinity,
  };
  return intersectBounds(inherited, intersectBounds(overflowBounds, inset ?? overflowBounds));
};

const hasTransformedAxis = (value: string | undefined): boolean =>
  value !== undefined && value !== '' && value !== 'none';

const isContainingBlockForFixed = (style: CSSStyleDeclaration): boolean => {
  if (
    hasTransformedAxis(style.transform) ||
    hasTransformedAxis(style.translate) ||
    hasTransformedAxis(style.scale) ||
    hasTransformedAxis(style.rotate) ||
    hasTransformedAxis(style.filter) ||
    hasTransformedAxis(style.backdropFilter) ||
    hasTransformedAxis(style.perspective)
  ) {
    return true;
  }
  const willChange = style.willChange;
  if (
    willChange &&
    (willChange.includes('transform') ||
      willChange.includes('filter') ||
      willChange.includes('perspective'))
  ) {
    return true;
  }
  const contain = style.contain;
  return (
    contain !== undefined &&
    (contain.includes('paint') ||
      contain.includes('layout') ||
      contain.includes('strict') ||
      contain.includes('content'))
  );
};

// Sibling surfaces share their ancestors' clip until the next paint. Cache
// the intersection so neither the style reads nor the walk repeat per edge.
const resolveOverflowClip = (
  ancestor: HTMLElement | null,
  getStyle: (element: Element) => CSSStyleDeclaration,
  cache: OverflowClipCache,
): ClipBounds => {
  if (ancestor === null) return unclippedBounds;
  const cached = cache.get(ancestor);
  if (cached !== undefined) return cached;

  const inherited = resolveOverflowClip(ancestor.parentElement, getStyle, cache);
  const bounds = applyAncestorClip(inherited, ancestor, getStyle(ancestor), false);
  cache.set(ancestor, bounds);
  return bounds;
};

const resolveFixedOverflowClip = (
  ancestor: HTMLElement | null,
  getStyle: (element: Element) => CSSStyleDeclaration,
): ClipBounds => {
  let bounds = unclippedBounds;
  for (let current = ancestor; current !== null; current = current.parentElement) {
    const style = getStyle(current);
    bounds = applyAncestorClip(bounds, current, style, true);
    if (isContainingBlockForFixed(style)) {
      // Once inside the fixed containing block, its own ancestors clip normally.
      const inherited = resolveOverflowClip(current.parentElement, getStyle, new Map());
      return {
        left: Math.max(bounds.left, inherited.left),
        top: Math.max(bounds.top, inherited.top),
        right: Math.min(bounds.right, inherited.right),
        bottom: Math.min(bounds.bottom, inherited.bottom),
      };
    }
  }
  return bounds;
};

/** Clip a surface and its tooltip pointer using the current paint's ancestor bounds */
export const clipSurfaceRect = (
  element: HTMLElement,
  rect: ClipBounds,
  pointerHeight: number,
  view: Window,
  cache: OverflowClipCache,
  getStyle: (target: Element) => CSSStyleDeclaration = (target) => view.getComputedStyle(target),
): ClipRect => {
  const isFixed = getStyle(element).position === 'fixed';
  const bounds = isFixed
    ? resolveFixedOverflowClip(element.parentElement, getStyle)
    : resolveOverflowClip(element.parentElement, getStyle, cache);
  const left = Math.max(rect.left, bounds.left);
  const top = Math.max(rect.top, bounds.top);
  const right = Math.min(rect.right, bounds.right);
  const bottom = Math.min(rect.bottom + pointerHeight, bounds.bottom);

  return {
    left,
    top,
    right,
    bottom,
    width: Math.max(right - left, 0),
    height: Math.max(bottom - top, 0),
  };
};
