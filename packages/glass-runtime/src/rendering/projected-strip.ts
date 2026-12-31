import { clipSurfaceRect } from '../overflow-clip.js';
import { occluderSelector } from './occlusion.js';
import { surfaceLightness } from './scene-colors.js';
import { type CanvasViewport, intersectsViewport } from './viewport.js';
import type { SurfacePassInput } from './webgl-surface-pass.js';

/** A declared, isolated column can carry every rim on one scroll anchor.
 * Reject partial columns rather than leaving newly exposed rows unpainted. */
export function projectedStrip(
  host: HTMLElement,
  bounds: CanvasViewport,
  input: SurfacePassInput,
): CanvasViewport | undefined {
  const { elements, measuredRects, viewport, pixelRatio, drawingHeight, getStyle, view } = input;
  const style = getStyle(host);
  if (
    style.clipPath !== 'inset(0px)' ||
    (style.borderRadius && style.borderRadius !== '0px') ||
    host.scrollWidth > host.clientWidth ||
    bounds.top < viewport.top ||
    bounds.bottom > viewport.bottom ||
    bounds.left < viewport.left ||
    bounds.right > viewport.right
  )
    return;

  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  let rows = 0;
  for (const [element, rect] of measuredRects) {
    if (!rect.width || !rect.height) continue;
    if (!host.contains(element)) {
      // Even a stationary overlay can cross a moving edge during the scroll.
      if (intersectsViewport(rect, bounds) && !element.contains(host)) return;
      continue;
    }
    // All tracked descendants must belong to this plane, in vertical order.
    // Nested ports, CSS-only surfaces and explicit covers require live probes.
    if (
      element !== elements[rows++] ||
      rect.top < bottom ||
      element.matches(occluderSelector) ||
      element.localName === 'table' ||
      element.hasAttribute('data-neoverse-tooltip-surface') ||
      (!input.chromaContext && surfaceLightness(getStyle(element), view, 0) === 1)
    )
      return;
    for (let node: HTMLElement | null = element; node && node !== host; node = node.parentElement) {
      const { position } = getStyle(node);
      if (position === 'fixed' || position === 'sticky') return;
    }
    left = Math.min(left, rect.left);
    right = Math.max(right, rect.right);
    if (rows === 1) top = rect.top;
    bottom = rect.bottom;
  }
  // Align the copy to device pixels and stay within the existing GL buffer.
  top = viewport.top + Math.floor((top - viewport.top) * pixelRatio) / pixelRatio;
  const height = bottom - top;
  if (rows !== elements.length || Math.ceil(height * pixelRatio) > drawingHeight) return;
  // A rounded drawer may clip the port's corners without touching any field.
  // The entire moving column must remain inside every stationary ancestor clip.
  const column = { left, right, top: bounds.top, bottom: bounds.bottom };
  const clip = clipSurfaceRect(host, column, 0, view, new Map(), getStyle);
  if (
    clip.contours ||
    clip.left > left ||
    clip.right < right ||
    clip.top > bounds.top ||
    clip.bottom < bounds.bottom
  )
    return;
  return { left: bounds.left, right: bounds.right, width: bounds.width, top, bottom, height };
}
