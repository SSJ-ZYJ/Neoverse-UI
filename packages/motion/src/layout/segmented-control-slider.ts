import {
  appearanceMotionAttribute,
  appearanceSnapshotAttribute,
} from '../transitions/appearance-transition.js';
import type { Drag, DragFocusOptions } from './selection-drag.js';
import { activateDragTarget, attachPointerDrag, dragWidth } from './selection-drag.js';
import { selectionPaint } from './selection-paint.js';

/** Move the segmented thumb independently of the committed radio selection */
export function attachSegmentedControlSlider(
  track: HTMLElement,
  options: DragFocusOptions = {},
): () => void {
  const view = track.ownerDocument.defaultView;
  if (!view) return () => undefined;

  const root = track.ownerDocument.documentElement;
  const reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)');
  let slider: HTMLElement | null = null;
  let sliderTrack: HTMLElement | null = null;
  let target: HTMLButtonElement | null = null;
  let pressed: HTMLButtonElement | null = null;
  let drag: Drag | undefined;
  let frame = 0;
  let readyFrame = 0;

  const setSlider = (next: HTMLElement | null) => {
    if (next === slider) return;
    view.cancelAnimationFrame(readyFrame);
    if (slider) selectionPaint.delete(slider);
    if (sliderTrack) selectionPaint.delete(sliderTrack);
    slider = next;
    sliderTrack = next?.parentElement ?? null;
    if (slider) selectionPaint.add(slider);
    if (sliderTrack) selectionPaint.add(sliderTrack);
    target = null;
  };

  const measure = () => {
    frame = 0;
    setSlider(track.querySelector<HTMLElement>('.ui-segmented-control__slider'));
    if (!slider) return;

    // Pointer release ends the preview before a controlled radio commits.
    // Never paint the old checked value back into the outgoing snapshot.
    if (target && root.hasAttribute(appearanceSnapshotAttribute)) return;
    const appearanceKind = root.getAttribute(appearanceMotionAttribute);
    const instant = appearanceKind !== null && appearanceKind !== 'locale';
    slider.toggleAttribute('data-instant', instant);
    if (instant && typeof slider.getAnimations === 'function') {
      for (const animation of slider.getAnimations()) {
        if (!('transitionProperty' in animation)) continue;
        const property = animation.transitionProperty;
        if (property === 'translate' || property === 'width' || property === 'scale') {
          animation.finish();
        }
      }
    }

    const preview = !reducedMotion.matches && pressed?.parentElement === track && !pressed.disabled;
    const next = preview
      ? pressed
      : track.querySelector<HTMLButtonElement>('button[aria-checked="true"]');
    const width = drag ? dragWidth(drag) : next?.offsetWidth;
    const height = slider.offsetHeight;
    if (!next || !width) return;

    const offset = `${drag ? drag.center - width / 2 : next.offsetLeft}px`;
    const inlineSize = `${width}px`;
    slider.toggleAttribute('data-dragging', Boolean(drag));
    if (offset !== slider.style.getPropertyValue('--segment-active-offset')) {
      slider.style.setProperty('--segment-active-offset', offset);
    }
    if (inlineSize !== slider.style.getPropertyValue('--segment-active-width')) {
      slider.style.setProperty('--segment-active-width', inlineSize);
    }
    if (!target) sliderTrack?.style.setProperty('--segment-active-column', '1 / -1');
    if (height > 0) {
      slider.dataset.circular = width <= Math.max(height + 1, height * 1.05) ? 'true' : 'false';
    } else {
      slider.removeAttribute('data-circular');
    }
    slider.toggleAttribute('data-pressed', !reducedMotion.matches && Boolean(preview || drag));
    if (!target) {
      readyFrame = view.requestAnimationFrame(() => {
        if (slider) slider.dataset.ready = 'true';
      });
    }
    target = next;
  };

  const schedule = () => {
    if (!frame) frame = view.requestAnimationFrame(measure);
  };
  const endPress = () => {
    pressed = null;
    drag = undefined;
    schedule();
  };
  const detachDrag = attachPointerDrag(track, {
    optionSelector: 'button[role="radio"]:not(:disabled)',
    onPress: (button) => {
      pressed = button;
      drag = undefined;
      schedule();
    },
    onMove: (next) => {
      if (!drag) {
        // A release may arrive before the first drag frame paints.
        slider?.setAttribute('data-dragging', '');
      }
      drag = next;
      schedule();
    },
    onRelease: (nearest) => {
      endPress();
      if (nearest?.parentElement === track) activateDragTarget(nearest, options);
    },
    onEnd: endPress,
  });

  const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(schedule);
  const observeSizes = () => {
    resize?.disconnect();
    resize?.observe(track);
    for (const button of track.querySelectorAll('button')) {
      if (button.parentElement === track) resize?.observe(button);
    }
  };
  const changes = new MutationObserver((records) => {
    if (records.some((record) => record.type === 'childList' && record.target === track)) {
      observeSizes();
    }
    const appearanceKind = root.getAttribute(appearanceMotionAttribute);
    if (appearanceKind !== null && appearanceKind !== 'locale') {
      if (frame) {
        view.cancelAnimationFrame(frame);
        frame = 0;
      }
      measure();
      return;
    }
    schedule();
  });
  changes.observe(track, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['aria-checked', 'disabled'],
  });
  // The snapshot releases before the adapter commits aria-checked. The radio
  // observer measures that commit immediately; reconcile unchanged values at paint.
  const appearance = new MutationObserver(schedule);
  appearance.observe(root, {
    attributes: true,
    attributeFilter: [appearanceMotionAttribute, appearanceSnapshotAttribute],
  });
  reducedMotion.addEventListener('change', schedule);
  observeSizes();
  measure();

  return () => {
    reducedMotion.removeEventListener('change', schedule);
    changes.disconnect();
    appearance.disconnect();
    resize?.disconnect();
    detachDrag();
    slider?.removeAttribute('data-ready');
    slider?.removeAttribute('data-pressed');
    slider?.removeAttribute('data-dragging');
    slider?.removeAttribute('data-instant');
    slider?.removeAttribute('data-circular');
    view.cancelAnimationFrame(frame);
    setSlider(null);
  };
}
