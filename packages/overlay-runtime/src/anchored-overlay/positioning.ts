import { isOverlayOpen, supportsPopover } from './popover-state.js';
import { fitTooltip, readTooltipBoundary } from './tooltip-layout.js';
import type {
  AnchoredOverlayOptions,
  AnchoredPosition,
  OverlayViewport,
  OverlayViewportInsets,
  ResolveAnchoredPositionOptions,
} from './types.js';

export function resolveAnchoredPosition({
  trigger,
  overlayWidth,
  overlayHeight,
  boundary,
  viewport,
  gap,
  placement = 'auto',
}: ResolveAnchoredPositionOptions): AnchoredPosition {
  const normalizedGap = Math.max(0, gap);
  const minLeft = (boundary?.left ?? 0) + normalizedGap;
  const minTop = (boundary?.top ?? 0) + normalizedGap;
  const right = boundary?.right ?? viewport.width;
  const bottom = boundary?.bottom ?? viewport.height;
  const maxLeft = Math.max(minLeft, right - overlayWidth - normalizedGap);
  const maxTop = Math.max(minTop, bottom - overlayHeight - normalizedGap);
  const clampLeft = (value: number) => Math.min(Math.max(value, minLeft), maxLeft);
  const clampTop = (value: number) => Math.min(Math.max(value, minTop), maxTop);

  if (placement === 'left-start' || placement === 'left-end') {
    const left = clampLeft(trigger.left - overlayWidth - normalizedGap);
    const preferredTop = placement === 'left-end' ? trigger.bottom - overlayHeight : trigger.top;
    return { left, top: clampTop(preferredTop), opensAbove: false };
  }

  if (placement === 'right-start' || placement === 'right-end') {
    const left = clampLeft(trigger.right + normalizedGap);
    const preferredTop = placement === 'right-end' ? trigger.bottom - overlayHeight : trigger.top;
    return { left, top: clampTop(preferredTop), opensAbove: false };
  }

  const preferredLeft =
    placement === 'bottom-end' || placement === 'top-end'
      ? trigger.right - overlayWidth
      : placement === 'bottom' || placement === 'top'
        ? trigger.left + (trigger.width - overlayWidth) / 2
        : trigger.left;
  const left = clampLeft(preferredLeft);

  const spaceBelow = bottom - trigger.bottom - normalizedGap;
  const spaceAbove = trigger.top - minTop;
  const opensAbove =
    placement === 'top-start' ||
    placement === 'top' ||
    placement === 'top-end' ||
    (placement === 'auto' && overlayHeight > spaceBelow && spaceAbove >= overlayHeight);
  const unclampedTop = opensAbove
    ? trigger.top - overlayHeight - normalizedGap
    : trigger.bottom + normalizedGap;

  return { left, top: clampTop(unclampedTop), opensAbove };
}

function resolveGapLength(element: HTMLElement, view: Window, raw: string): number {
  const value = raw.trim();
  if (!value) return 0;
  const simple = /^([+-]?(?:\d+\.?\d*|\.\d+))(px|rem|em)?$/i.exec(value);
  if (simple) {
    const amount = Number(simple[1]);
    switch (simple[2]?.toLowerCase()) {
      case 'rem':
        return (
          amount *
          Number.parseFloat(view.getComputedStyle(element.ownerDocument.documentElement).fontSize)
        );
      case 'em':
        return amount * Number.parseFloat(view.getComputedStyle(element).fontSize);
      default:
        return amount;
    }
  }

  // Letter spacing accepts CSS lengths, but not percentages. Resolve functions
  // and viewport units in situ so inherited font and container sizes still apply.
  const probe = element.ownerDocument.createElement('span');
  probe.style.letterSpacing = value;
  if (!probe.style.letterSpacing) return 0;
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  element.append(probe);
  const resolved = Number.parseFloat(view.getComputedStyle(probe).letterSpacing);
  probe.remove();
  return resolved || 0;
}

/**
 * Rendered scale from CSS `zoom` and, for fallback overlays still laid out in
 * the ancestor subtree, ancestor `scale` transforms. Native top-layer popovers
 * escape ancestor transforms so they inherit CSS `zoom` only; dividing top-layer
 * coordinates by an ancestor `scale` pushes panels away from zoomed stages.
 */
export function resolveEffectiveScale(
  element: HTMLElement,
  includeAncestorScale = !supportsPopover(element),
): number {
  const view = element.ownerDocument.defaultView;
  if (!view) return 1;
  let scale = 1;
  const ownZoom = Number.parseFloat(view.getComputedStyle(element).zoom);
  if (Number.isFinite(ownZoom) && ownZoom > 0) scale *= ownZoom;
  let node: HTMLElement | null = element.parentElement;
  while (node !== null) {
    const style = view.getComputedStyle(node);
    const zoom = Number.parseFloat(style.zoom);
    if (Number.isFinite(zoom) && zoom > 0) scale *= zoom;
    if (includeAncestorScale) {
      // `scale` takes one or two values; the uniform factor is the first.
      const factor = Number.parseFloat((style.scale || '1').split(/\s+/)[0] ?? '1');
      if (Number.isFinite(factor) && factor > 0) scale *= factor;
    }
    node = node.parentElement;
  }
  return scale;
}

// `window.innerWidth` follows the scrollable overflow of the document, so a
// panel that overflows the right edge widens the value that is supposed to
// clamp it (mobile emulation, or any layout viewport that is allowed to
// expand). The root element's client box is the nominal layout viewport and
// keeps fixed-position coordinates and their clamps in the same space.
export function resolveLayoutViewportSize(view: Window): { width: number; height: number } {
  const root = view.document.documentElement;
  return {
    width: Math.min(view.innerWidth, root.clientWidth || view.innerWidth),
    height: Math.min(view.innerHeight, root.clientHeight || view.innerHeight),
  };
}

function resolveMotionOffset(element: HTMLElement, style: CSSStyleDeclaration) {
  const scales = (style.scale || 'none').split(/\s+/);
  const scale = (value: string | undefined, fallback: number) => {
    const parsed = Number.parseFloat(value ?? '');
    return Number.isFinite(parsed) ? parsed / (value?.endsWith('%') ? 100 : 1) : fallback;
  };
  const scaleX = scale(scales[0], 1);
  const scaleY = scale(scales[1], scaleX);
  const length = (value: string | undefined, size: number) =>
    value?.endsWith('%')
      ? (Number.parseFloat(value) * size) / 100
      : Number.parseFloat(value ?? '') || 0;
  const origins = style.transformOrigin.split(/\s+/);
  const translations = (style.translate || 'none').split(/\s+/);
  return {
    x:
      length(origins[0], element.offsetWidth) * (1 - scaleX) +
      length(translations[0], element.offsetWidth),
    y:
      length(origins[1], element.offsetHeight) * (1 - scaleY) +
      length(translations[1], element.offsetHeight),
  };
}

/** Read fractional viewport dimensions before rounding to integer layout offsets.
 * Anchored reveals only translate; preset-based presence may also scale the box. */
export function measureOverlayViewport(element: HTMLElement) {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  const zoom = resolveEffectiveScale(element);
  const rect = element.getBoundingClientRect();
  const motion = style ? resolveMotionOffset(element, style) : undefined;
  return {
    left: rect.left - (motion?.x ?? 0) * zoom,
    top: rect.top - (motion?.y ?? 0) * zoom,
    width: rect.width,
    height: rect.height,
    zoom,
  };
}

/**
 * The CSS left/top of a fallback panel can be relative to a transformed ancestor.
 * A submenu teleported to the document body instead needs viewport coordinates.
 * Exclude the panel's own presence motion so the layout bounds stay stable during entry.
 */
export function resolveOverlayViewportLayoutBounds(element: HTMLElement): {
  left: number;
  right: number;
  top: number;
  bottom: number;
} {
  const { left, top, zoom } = measureOverlayViewport(element);
  return {
    left,
    right: left + element.offsetWidth * zoom,
    top,
    bottom: top + element.offsetHeight * zoom,
  };
}

// The document client box can be smaller than the mobile layout viewport.
// Viewport units also shrink before WebKit dispatches its resize event.
function menuExtent(unit: 'vw' | 'vh', size: number, reserved: number, zoom: number) {
  const available = Math.max(0, size - reserved) / zoom;
  return `max(0px, min(${available}px, (100${unit} - ${reserved}px) / ${zoom}))`;
}

/** Size both menu levels before measuring them for placement */
export function fitContextMenuViewport(
  overlay: HTMLElement,
  viewport: OverlayViewport,
  insets: OverlayViewportInsets | undefined,
  gap: number,
  zoom: number,
) {
  if (!insets) {
    if (overlay.dataset.neoverseMenuBounded !== undefined) {
      delete overlay.dataset.neoverseMenuBounded;
      for (const key of ['left', 'top', 'available-width', 'available-height', 'width', 'height']) {
        overlay.style.removeProperty(`--neoverse-context-menu-${key}`);
      }
    }
    return;
  }
  const left = Math.max(0, insets.left ?? 0);
  const top = Math.max(0, insets.top ?? 0);
  const right = Math.max(0, insets.right ?? 0);
  const bottom = Math.max(0, insets.bottom ?? 0);
  overlay.dataset.neoverseMenuBounded = '';
  const { style } = overlay;
  style.setProperty('--neoverse-context-menu-left', `${(left + gap) / zoom}px`);
  style.setProperty('--neoverse-context-menu-top', `${(top + gap) / zoom}px`);
  style.setProperty(
    '--neoverse-context-menu-available-width',
    menuExtent('vw', viewport.width, left + right + 2 * gap, zoom),
  );
  style.setProperty(
    '--neoverse-context-menu-available-height',
    menuExtent('vh', viewport.height, top + bottom + 2 * gap, zoom),
  );
  const { offsetWidth, offsetHeight } = overlay;
  style.setProperty('--neoverse-context-menu-width', `${offsetWidth}px`);
  style.setProperty('--neoverse-context-menu-height', `${offsetHeight}px`);
  return { left, top, right: viewport.width - right, bottom: viewport.height - bottom };
}

export function positionAnchoredOverlay({
  trigger,
  point,
  contextMenu,
  overlay,
  gapVariable,
  leftVariable,
  topVariable,
  inlineSizeVariable,
  matchTriggerWidth = false,
  placement = 'auto',
  tooltip,
  fallbackOpenClass,
}: AnchoredOverlayOptions): void {
  if (!isOverlayOpen(overlay, fallbackOpenClass)) return;
  const view = overlay.ownerDocument.defaultView;
  if (!view) return;

  // A cursor anchor is a zero-size rect: the panel opens from the pointer and
  // reuses the same flip, clamp and zoom compensation as an element trigger.
  const triggerRect =
    trigger === undefined
      ? {
          top: point?.y ?? 0,
          bottom: point?.y ?? 0,
          left: point?.x ?? 0,
          right: point?.x ?? 0,
          width: 0,
          height: 0,
        }
      : trigger.getBoundingClientRect();
  const overlayStyle = view.getComputedStyle(overlay);
  const effectiveZoom = resolveEffectiveScale(overlay);
  const gap =
    Math.max(0, resolveGapLength(overlay, view, overlayStyle.getPropertyValue(gapVariable))) *
    effectiveZoom;

  if (matchTriggerWidth && inlineSizeVariable !== undefined) {
    overlay.style.setProperty(inlineSizeVariable, `${triggerRect.width / effectiveZoom}px`);
  }

  const viewport = resolveLayoutViewportSize(view);
  const boundary = contextMenu
    ? fitContextMenuViewport(overlay, viewport, contextMenu.viewportInsets, gap, effectiveZoom)
    : tooltip && trigger && readTooltipBoundary(trigger, view, viewport);
  if (boundary && tooltip) {
    const side = fitTooltip(overlay, triggerRect, boundary, viewport, gap, effectiveZoom);
    if (!side) {
      tooltip.onHidden();
      return;
    }
    placement = side;
  }
  // A tooltip has no entrance transform. Keep its fractional width so a
  // pointer on a tiny edge trigger uses the same coordinates as the plate.
  const overlayWidth = tooltip
    ? overlay.getBoundingClientRect().width
    : overlay.offsetWidth * effectiveZoom;
  const position = resolveAnchoredPosition({
    trigger: triggerRect,
    overlayWidth,
    overlayHeight: overlay.offsetHeight * effectiveZoom,
    boundary,
    viewport,
    gap,
    placement,
  });
  if (tooltip && boundary) {
    const center = triggerRect.left + triggerRect.width / 2;
    // Give up the horizontal gutter before moving the arrow off its target.
    if (center - boundary.left < 2 * gap) position.left = boundary.left;
    else if (boundary.right - center < 2 * gap) position.left = boundary.right - overlayWidth;
    const anchor = (center - position.left) / effectiveZoom;
    const room = Math.max(0, Math.min(anchor, overlayWidth / effectiveZoom - anchor));
    overlay.style.setProperty('--neoverse-tooltip-anchor-x', `${anchor}px`);
    overlay.style.setProperty('--neoverse-tooltip-anchor-room', `${room}px`);
  }

  overlay.style.setProperty(leftVariable, `${position.left / effectiveZoom}px`);
  overlay.style.setProperty(topVariable, `${position.top / effectiveZoom}px`);

  // A filtered/transformed ancestor establishes a containing block for fixed
  // fallback overlays. Correct from the *rendered* viewport rect rather than
  // assuming that fixed CSS coordinates are viewport-relative. Native popovers
  // in the top layer need no adjustment.
  if (!supportsPopover(overlay)) {
    // A panel without a layout box reports an all-zero rect, which would turn
    // the correction into a duplicate offset instead of a containing-block fix.
    if (overlay.offsetWidth > 0 || overlay.offsetHeight > 0) {
      const rect = overlay.getBoundingClientRect();
      // The panel's own presence scale/translate is intentional entrance motion,
      // not a containing-block offset. Exclude it or the initial correction leaves
      // a permanent drift after the animation reaches its resting geometry.
      const motion = resolveMotionOffset(overlay, overlayStyle);
      const deltaX = position.left - (rect.left - motion.x * effectiveZoom);
      const deltaY = position.top - (rect.top - motion.y * effectiveZoom);
      if (Math.abs(deltaX) > 0.5 || Math.abs(deltaY) > 0.5) {
        // A transformed containing block shifts the clamp's origin as well as the point.
        if (contextMenu && boundary) {
          overlay.style.setProperty(
            '--neoverse-context-menu-left',
            `${(boundary.left + gap + deltaX) / effectiveZoom}px`,
          );
          overlay.style.setProperty(
            '--neoverse-context-menu-top',
            `${(boundary.top + gap + deltaY) / effectiveZoom}px`,
          );
        }
        overlay.style.setProperty(leftVariable, `${(position.left + deltaX) / effectiveZoom}px`);
        overlay.style.setProperty(topVariable, `${(position.top + deltaY) / effectiveZoom}px`);
      }
    }
  }
  overlay.dataset.neoverseOverlaySide = placement.startsWith('left')
    ? 'left'
    : placement.startsWith('right')
      ? 'right'
      : position.opensAbove
        ? 'top'
        : 'bottom';
}
