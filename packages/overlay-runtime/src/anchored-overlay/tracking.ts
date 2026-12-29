import { bindElementScrollbars } from '../scrollbar/element-scrollbars.js';
import { pendingOverlayExit } from './overlay-exit.js';
import { isOverlayOpen } from './popover-state.js';
import { positionAnchoredOverlay, resolveLayoutViewportSize } from './positioning.js';
import { readTooltipBoundary } from './tooltip-layout.js';
import type { AnchoredOverlayOptions } from './types.js';

const overlayCleanup = new WeakMap<HTMLElement, () => void>();

export function stopOverlayTracking(overlay: HTMLElement): void {
  overlayCleanup.get(overlay)?.();
  overlayCleanup.delete(overlay);
  if (!overlay.isConnected) pendingOverlayExit(overlay)?.();
}

/** Compensate a panel's own scroll without remeasuring its stationary trigger */
export function overlayScrollHandler(overlay: HTMLElement, position: () => void) {
  const sync = () => {
    const { scrollLeft, scrollTop } = overlay;
    // An empty CSSOM value releases the offset when the list returns to its origin.
    overlay.style.setProperty(
      '--neoverse-overlay-scroll-offset',
      scrollLeft || scrollTop ? `${scrollLeft}px ${scrollTop}px` : '',
    );
  };
  // Reopening a mounted list can restore a nonzero scroll position.
  sync();
  if (overlay.matches?.('.ui-overlay-panel')) {
    addOverlayCleanup(overlay, bindElementScrollbars(overlay));
  }
  return (event: Event) => {
    if (event.target === overlay) sync();
    else position();
  };
}

export function startOverlayTracking(options: AnchoredOverlayOptions): void {
  stopOverlayTracking(options.overlay);
  const view = options.overlay.ownerDocument.defaultView;
  if (!view) return;
  const update = () => positionAnchoredOverlay(options);
  // A point anchor does not move with the layout, so only the panel's own
  // geometry is sampled; an element trigger also contributes its rect.
  const readGeometry = () => {
    const rect = options.trigger?.getBoundingClientRect();
    const geometry = [
      rect?.left ?? options.point?.x ?? 0,
      rect?.top ?? options.point?.y ?? 0,
      rect?.width ?? 0,
      rect?.height ?? 0,
      options.overlay.offsetWidth,
      options.overlay.offsetHeight,
    ];
    if (options.tooltip && options.trigger) {
      const boundary = readTooltipBoundary(options.trigger, view, resolveLayoutViewportSize(view));
      geometry.push(boundary.left, boundary.top, boundary.right, boundary.bottom);
    }
    return geometry;
  };
  let previous = readGeometry();
  const updateGeometry = () => {
    const next = readGeometry();
    if (next.some((value, index) => value !== previous[index])) {
      previous = next;
      update();
    }
  };
  // Layout can change after the frame callback. Re-clamp a bounded menu
  // before that larger box gets painted over the reserved area.
  const size = options.contextMenu?.viewportInsets
    ? new view.ResizeObserver(updateGeometry)
    : undefined;
  size?.observe(options.overlay);
  let frame = 0;
  // Scroll/resize events do not cover async content or an ancestor's layout /
  // transform changes. Sample only while open and write only on geometry changes.
  const track = () => {
    if (
      options.trigger?.isConnected === false ||
      !options.overlay.isConnected ||
      !isOverlayOpen(options.overlay, options.fallbackOpenClass)
    ) {
      stopOverlayTracking(options.overlay);
      options.tooltip?.onHidden();
      return;
    }
    updateGeometry();
    frame = view.requestAnimationFrame(track);
  };
  frame = view.requestAnimationFrame(track);
  const scroll = options.tooltip ? update : overlayScrollHandler(options.overlay, update);
  view.addEventListener('resize', update);
  view.addEventListener('scroll', scroll, true);
  addOverlayCleanup(options.overlay, () => {
    view.cancelAnimationFrame(frame);
    size?.disconnect();
    view.removeEventListener('resize', update);
    view.removeEventListener('scroll', scroll, true);
  });
}

export function addOverlayCleanup(overlay: HTMLElement, cleanup: () => void): void {
  const previousCleanup = overlayCleanup.get(overlay);
  overlayCleanup.set(overlay, () => {
    previousCleanup?.();
    cleanup();
  });
}
