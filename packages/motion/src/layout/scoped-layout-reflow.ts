import { motionRoles } from '../foundation/motion-tokens.js';
import { resolveMotionDuration, resolveMotionEasing } from './motion-track.js';

export const scopedLayoutItemAttribute = 'data-neoverse-layout-item';
export const scopedLayoutStaticAttribute = 'data-neoverse-layout-static';

export interface ScopedLayoutReflowOptions {
  /** Only eligible direct children matching this selector move. */
  readonly itemSelector?: string;
  /** Extra application-specific paint owners that must stay in ordinary layout. */
  readonly isExcluded?: (item: HTMLElement) => boolean;
}

export interface ScopedLayoutReflow {
  /** Read the visible frame immediately before a discrete layout update. */
  capture(): void;
  /** After the DOM update, move only surviving children to their new positions. */
  reconcile(): readonly Animation[];
  /** Release every effect and listener. Safe to call more than once. */
  dispose(): void;
}

interface Position {
  readonly x: number;
  readonly y: number;
}

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const materialPaintSelector = [
  '[class*="material-role-"]',
  '.ui-input',
  '.ui-textarea',
  '.ui-select',
  '.ui-choice__control',
  '.ui-disclosure',
  '.ui-table',
  '.neoverse-prose',
  '.neoverse-prose *',
  '.neoverse-code-block',
  '.neoverse-callout',
].join(', ');
const protectedSelector = [
  `[${scopedLayoutStaticAttribute}]`,
  '[data-neoverse-motion-fallback="fade-only"]',
  '.material-glass-subtle',
  '.material-glass-elevated',
  '.material-glass-immersive',
  '[data-surface^="glass-"]',
  '[data-neoverse-glass-occluder]',
  '[data-neoverse-glass-edge-pass]',
  '.ui-overlay-panel',
  '.ui-overlay-portal',
  '.ui-hover-card__trigger',
  '.ui-tooltip-surface',
  '[data-neoverse-overlay-motion]',
  '[data-neoverse-overlay-layer]',
  '[aria-haspopup]:not([aria-haspopup="false"])',
  '[popovertarget]',
  '[popover]',
  'dialog',
].join(', ');

const idle = (): ScopedLayoutReflow => ({
  capture: () => undefined,
  reconcile: () => [],
  dispose: () => undefined,
});

/**
 * Placement-only motion for a local, explicitly owned layout change. No layout
 * measurement runs until the owner calls capture/reconcile, and no size, style,
 * or transform is committed to the DOM. Use normal CSS for responsive sizing.
 */
export function attachScopedLayoutReflow(
  owner: HTMLElement,
  { itemSelector = `[${scopedLayoutItemAttribute}]`, isExcluded }: ScopedLayoutReflowOptions = {},
): ScopedLayoutReflow {
  const win = owner.ownerDocument.defaultView;
  if (!win?.matchMedia || typeof owner.animate !== 'function') return idle();
  // Retain narrowing inside closures without relying on a global Window.
  const view = win;
  const reduced = view.matchMedia(reducedMotionQuery);
  const active = new Map<HTMLElement, Animation>();
  let snapshot: ReturnType<typeof measure> | undefined;
  let disposed = false;

  function paintsGlass(element: Element): boolean {
    return /^(subtle|elevated|immersive)$/.test(
      view.getComputedStyle(element).getPropertyValue('--neoverse-glass-tier').trim(),
    );
  }

  function ownerIsSafe(): boolean {
    for (let ancestor: Element | null = owner; ancestor; ancestor = ancestor.parentElement) {
      if (
        ancestor.matches(protectedSelector) ||
        (ancestor.matches(materialPaintSelector) && paintsGlass(ancestor))
      )
        return false;

      const style = view.getComputedStyle(ancestor);
      // A pure translation cancels out when subtracting the owner origin.
      // Scaling, rotation, perspective, or zoom do not preserve local pixels.
      const transform = style.transform;
      if (transform && transform !== 'none') {
        if (!view.DOMMatrixReadOnly) return false;
        const matrix = new view.DOMMatrixReadOnly(transform);
        if (!matrix.is2D || matrix.a !== 1 || matrix.d !== 1 || matrix.b !== 0 || matrix.c !== 0)
          return false;
      }
      if (
        (style.rotate && style.rotate !== 'none' && style.rotate !== '0deg') ||
        (style.scale &&
          style.scale !== 'none' &&
          style.scale.split(' ').some((value) => +value !== 1)) ||
        (style.perspective && style.perspective !== 'none') ||
        (style.zoom && style.zoom !== 'normal' && Number.parseFloat(style.zoom) !== 1)
      )
        return false;
    }
    return true;
  }

  function eligible(item: Element): item is HTMLElement {
    return (
      item instanceof view.HTMLElement &&
      item.matches(itemSelector) &&
      !item.matches(protectedSelector) &&
      !item.querySelector(protectedSelector) &&
      !isExcluded?.(item) &&
      !(item.matches(materialPaintSelector) && paintsGlass(item)) &&
      !Array.from(item.querySelectorAll(materialPaintSelector)).some(paintsGlass)
    );
  }

  function measure() {
    if (!owner.isConnected || !ownerIsSafe()) return undefined;
    const origin = owner.getBoundingClientRect();
    const positions = new Map<HTMLElement, Position>();
    for (const item of owner.children) {
      if (!eligible(item)) continue;
      const position = view.getComputedStyle(item).position;
      if (position === 'fixed' || position === 'sticky') continue;
      const rect = item.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        positions.set(item, {
          x: rect.left - origin.left + owner.scrollLeft,
          y: rect.top - origin.top + owner.scrollTop,
        });
      }
    }
    return { positions, width: view.innerWidth, height: view.innerHeight };
  }

  function cancel() {
    const animations = [...active.values()];
    active.clear();
    for (const animation of animations) animation.cancel();
  }

  function reset() {
    snapshot = undefined;
    cancel();
  }

  reduced.addEventListener('change', reset);

  return {
    capture() {
      if (disposed) return;
      if (view.matchMedia(reducedMotionQuery).matches) reset();
      else {
        snapshot = measure();
        if (!snapshot) cancel();
      }
    },
    reconcile() {
      if (disposed) return [];
      const before = snapshot;
      snapshot = undefined;
      if (!before) return [];
      // The captured rects include any in-flight displacement. Cancel only
      // our own effects before measuring all CSS destinations in one batch.
      cancel();
      if (view.matchMedia(reducedMotionQuery).matches) return [];
      const after = measure();
      if (!after || before.width !== after.width || before.height !== after.height) return [];

      const duration = resolveMotionDuration(motionRoles.spatial.duration, owner);
      if (duration <= 1) return [];
      const easing = resolveMotionEasing(motionRoles.spatial.easing, owner);
      for (const [item, destination] of after.positions) {
        const source = before.positions.get(item);
        if (!source) continue;
        const dx = source.x - destination.x;
        const dy = source.y - destination.y;
        if (Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5) continue;

        // Individual translate avoids changing rotation/scale/transform and
        // additive composition preserves an authored translate as well.
        const animation = item.animate(
          [{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }],
          { duration, easing, fill: 'both', composite: 'add' },
        );
        active.set(item, animation);
        void animation.finished.then(
          () => {
            if (active.get(item) !== animation) return;
            active.delete(item);
            animation.cancel();
          },
          () => {
            if (active.get(item) === animation) active.delete(item);
          },
        );
      }
      return [...active.values()];
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      reduced.removeEventListener('change', reset);
      reset();
    },
  };
}
