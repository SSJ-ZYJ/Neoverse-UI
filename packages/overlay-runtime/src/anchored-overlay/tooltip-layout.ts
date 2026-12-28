import type { OverlayRect, OverlayViewport } from './types.js';

type Boundary = Pick<OverlayRect, 'top' | 'right' | 'bottom' | 'left'>;

/** Intersect the visible viewport with the clipping axes of each scrollport */
export function readTooltipBoundary(trigger: HTMLElement, view: Window, viewport: OverlayViewport) {
  const visual = view.visualViewport;
  let left = visual?.offsetLeft ?? 0;
  let top = visual?.offsetTop ?? 0;
  let right = Math.min(viewport.width, left + (visual?.width ?? viewport.width));
  let bottom = Math.min(viewport.height, top + (visual?.height ?? viewport.height));
  const document = trigger.ownerDocument;
  for (
    let node = trigger.parentElement;
    node && node !== document.body;
    node = node.parentElement
  ) {
    const style = view.getComputedStyle(node);
    const paint = /\b(paint|strict|content)\b/.test(style.contain);
    const clipX = paint || style.overflowX !== 'visible';
    const clipY = paint || style.overflowY !== 'visible';
    if (!clipX && !clipY) continue;
    const rect = node.getBoundingClientRect();
    if (clipX && node.offsetWidth) {
      const scale = rect.width / node.offsetWidth;
      left = Math.max(left, rect.left + node.clientLeft * scale);
      right = Math.min(right, rect.left + (node.clientLeft + node.clientWidth) * scale);
    }
    if (clipY && node.offsetHeight) {
      const scale = rect.height / node.offsetHeight;
      top = Math.max(top, rect.top + node.clientTop * scale);
      bottom = Math.min(bottom, rect.top + (node.clientTop + node.clientHeight) * scale);
    }
  }
  return { top, right, bottom, left };
}

/** Wrap the label before choosing a side, keeping the pointer clear of the trigger */
export function fitTooltip(
  overlay: HTMLElement,
  trigger: OverlayRect,
  boundary: Boundary,
  viewport: OverlayViewport,
  gap: number,
  zoom: number,
) {
  const available = boundary.right - boundary.left - 2 * gap;
  const center = trigger.left + trigger.width / 2;
  if (
    available <= 0 ||
    center < boundary.left ||
    center > boundary.right ||
    trigger.bottom <= boundary.top ||
    trigger.top >= boundary.bottom ||
    trigger.width <= 0 ||
    trigger.height <= 0
  ) {
    return;
  }
  overlay.style.setProperty('--neoverse-tooltip-max-width', `${available / zoom}px`);
  if (overlay.offsetWidth * zoom > available + 1) return;
  const required = overlay.offsetHeight * zoom + 2 * gap;
  // A one-row scroller can be shorter than either placement. Keep clamping
  // horizontally, but let the top layer escape vertically in that case.
  if (trigger.top - boundary.top < required && boundary.bottom - trigger.bottom < required) {
    const visual = overlay.ownerDocument.defaultView?.visualViewport;
    boundary.top = visual?.offsetTop ?? 0;
    boundary.bottom = Math.min(viewport.height, boundary.top + (visual?.height ?? viewport.height));
  }
  if (trigger.top - boundary.top >= required) return 'top';
  if (boundary.bottom - trigger.bottom >= required) return 'bottom';
}
