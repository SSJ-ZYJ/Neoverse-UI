import { prefersReducedMotion } from '../foundation/reduced-motion.js';
import {
  animateLayoutWidths,
  captureLayoutWidths,
  type LayoutWidthSample,
} from './layout-width.js';

/** Mark the primary group while item widths drive its selection geometry */
export const dockWidthMotionAttribute = 'data-neoverse-dock-width-motion';

/** Coordinate one Dock's primary navigation widths around a label change */
export interface DockWidthMotion {
  /** Sample the visible links before replacing their labels */
  capture(group: HTMLElement): void;
  /** Start the sampled transition after the DOM update, before paint */
  animate(): void;
  /** Release pending samples and running widths on layout changes or unmount */
  cancel(): void;
}

/** Keep the Dock selection attached to the active link while all labels resize together */
export function createDockWidthMotion(): DockWidthMotion {
  let pending: { group: HTMLElement; samples: LayoutWidthSample[] } | undefined;
  let stop: (() => void) | undefined;

  function cancel() {
    pending = undefined;
    stop?.();
  }

  function capture(group: HTMLElement) {
    // An interrupted animation's fill is the visible starting width, not the old endpoint.
    const samples = prefersReducedMotion()
      ? undefined
      : captureLayoutWidths(group.querySelectorAll(':scope > .ui-navigation-item'));
    cancel();
    if (samples?.length) pending = { group, samples };
  }

  function animate() {
    if (!pending) return;
    const { group, samples } = pending;
    pending = undefined;
    const view = group.ownerDocument.defaultView;
    if (!view || !group.isConnected) return;
    const motion = animateLayoutWidths(
      samples.filter(({ element }) => element.parentElement === group),
    );
    if (!motion.animations.length) return;

    const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
    group.toggleAttribute(dockWidthMotionAttribute, true);
    view.addEventListener('resize', cancel);
    reduced.addEventListener('change', cancel);
    const release = () => {
      if (stop !== release) return;
      stop = undefined;
      view.removeEventListener('resize', cancel);
      reduced.removeEventListener('change', cancel);
      motion.cancel();
      group.removeAttribute(dockWidthMotionAttribute);
    };
    stop = release;
    void motion.finished.then(release);
  }

  return { capture, animate, cancel };
}
