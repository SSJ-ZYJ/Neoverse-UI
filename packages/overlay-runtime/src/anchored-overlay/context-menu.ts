import { supportsPopover } from './popover-state.js';
import {
  fitContextMenuViewport,
  resolveEffectiveScale,
  resolveLayoutViewportSize,
  resolveOverlayViewportLayoutBounds,
} from './positioning.js';
import { openOverlayWithMotion } from './shared-motion.js';
import { addOverlayCleanup, overlayScrollHandler, stopOverlayTracking } from './tracking.js';
import type { AnchoredOverlayOptions } from './types.js';

// Paint the column over the parent's rim, not just up to its edge.
const overlap = 4;
const margin = 8;

/** Open and track the portaled column until its own overlay closes */
export function showContextSubmenu(
  panel: HTMLElement,
  submenu: HTMLElement,
  opener: HTMLElement,
  menu: NonNullable<AnchoredOverlayOptions['contextMenu']>,
  replay = true,
): void {
  const view = submenu.ownerDocument.defaultView;
  if (!view) return;
  stopOverlayTracking(submenu);
  const place = () => {
    if (!panel.isConnected || !submenu.isConnected || !opener.isConnected) return;
    const parent = resolveOverlayViewportLayoutBounds(panel);
    const viewport = resolveLayoutViewportSize(view);
    const zoom = resolveEffectiveScale(submenu);
    const bounds = fitContextMenuViewport(submenu, viewport, menu.viewportInsets, margin, zoom);
    const width = submenu.offsetWidth * zoom;
    const height = submenu.offsetHeight * zoom;
    const end = (bounds?.right ?? viewport.width) - margin;
    const start = (bounds?.left ?? 0) + margin;
    const above = (bounds?.top ?? 0) + margin;
    const below = (bounds?.bottom ?? viewport.height) - margin;
    const preferLeft =
      parent.right + width > end && (!bounds || parent.left - start > end - parent.right);
    const left = preferLeft ? parent.left - width + overlap : parent.right - overlap;
    const padding = Number.parseFloat(view.getComputedStyle(submenu).paddingTop) || 0;
    const top = opener.getBoundingClientRect().top - padding * zoom;
    submenu.style.setProperty(
      '--neoverse-overlay-left',
      `${(bounds ? Math.max(start, Math.min(left, end - width)) : left) / zoom}px`,
    );
    submenu.style.setProperty(
      '--neoverse-overlay-top',
      `${Math.max(above, Math.min(top, below - height)) / zoom}px`,
    );
  };
  openOverlayWithMotion(
    submenu,
    opener,
    () => {
      if (supportsPopover(submenu)) {
        if (!submenu.matches(':popover-open')) submenu.showPopover();
      } else {
        submenu.classList.add('ui-context-menu__submenu--open');
      }
      place();
    },
    replay,
  );
  const position = new view.MutationObserver(place);
  position.observe(panel, {
    attributes: true,
    attributeFilter: ['style', 'data-neoverse-menu-bounded'],
  });
  const size = new view.ResizeObserver(place);
  size.observe(panel);
  size.observe(submenu);
  const scroll = overlayScrollHandler(submenu, place);
  view.addEventListener('scroll', scroll, true);
  view.addEventListener('resize', place);
  addOverlayCleanup(submenu, () => {
    position.disconnect();
    size.disconnect();
    view.removeEventListener('scroll', scroll, true);
    view.removeEventListener('resize', place);
  });
}
