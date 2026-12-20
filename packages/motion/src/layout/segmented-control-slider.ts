import {
  appearanceMotionAttribute,
  appearanceSnapshotAttribute,
} from '../transitions/appearance-transition.js';
import type { Drag, DragFocusOptions } from './selection-drag.js';
import { activateDragTarget, attachPointerDrag, dragWidth } from './selection-drag.js';

const stretchKeyframes: Keyframe[] = [
  { transform: 'scaleX(1)', easing: 'ease-out' },
  { transform: 'scaleX(1.12)', offset: 0.24, easing: 'ease-out' },
  { transform: 'scaleX(1)' },
];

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
  let target: HTMLButtonElement | null = null;
  let pressed: HTMLButtonElement | null = null;
  let drag: Drag | undefined;
  let frame = 0;
  let readyFrame = 0;
  let stretch: Animation | undefined;

  const measure = () => {
    frame = 0;
    const nextSlider = track.querySelector<HTMLElement>('.ui-segmented-control__slider');
    if (nextSlider !== slider) {
      view.cancelAnimationFrame(readyFrame);
      stretch?.cancel();
      slider = nextSlider;
      target = null;
    }
    if (!slider) return;

    // Palette reveals need the destination geometry underneath the snapshot.
    // A locale crossfade keeps the language thumb live: wait until the old
    // snapshot capture hands off so the glide plays in full view.
    const appearanceKind = root.getAttribute(appearanceMotionAttribute);
    if (
      appearanceKind === 'locale' &&
      root.hasAttribute(appearanceSnapshotAttribute) &&
      target !== null
    ) {
      return;
    }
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
    const wasDragging = slider.hasAttribute('data-dragging');
    const width = drag ? dragWidth(drag) : next?.offsetWidth;
    const height = slider.offsetHeight;
    if (!next || !width) return;

    const offset = `${drag ? drag.center - width / 2 : next.offsetLeft}px`;
    const inlineSize = `${width}px`;
    slider.toggleAttribute('data-dragging', Boolean(drag));
    if (offset !== slider.style.getPropertyValue('--segment-active-offset')) {
      slider.style.setProperty('--segment-active-offset', offset);
      if (
        !instant &&
        !drag &&
        !wasDragging &&
        target &&
        target !== next &&
        !reducedMotion.matches &&
        stretch?.playState !== 'running'
      ) {
        stretch = slider.animate?.(stretchKeyframes, { duration: 240 });
        stretch?.finished?.catch(() => undefined);
      }
    }
    if (inlineSize !== slider.style.getPropertyValue('--segment-active-width')) {
      slider.style.setProperty('--segment-active-width', inlineSize);
    }
    if (!target) slider.parentElement?.style.setProperty('--segment-active-column', '1 / -1');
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
        stretch?.cancel();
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
  const onMotionChange = () => {
    if (reducedMotion.matches) stretch?.cancel();
    schedule();
  };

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
  // Release the instant commit as soon as the appearance snapshot is gone so
  // later selections animate normally again.
  const appearance = new MutationObserver(() => {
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
  appearance.observe(root, {
    attributes: true,
    attributeFilter: [appearanceMotionAttribute, appearanceSnapshotAttribute],
  });
  reducedMotion.addEventListener('change', onMotionChange);
  observeSizes();
  measure();

  return () => {
    reducedMotion.removeEventListener('change', onMotionChange);
    changes.disconnect();
    appearance.disconnect();
    resize?.disconnect();
    stretch?.cancel();
    detachDrag();
    slider?.removeAttribute('data-ready');
    slider?.removeAttribute('data-pressed');
    slider?.removeAttribute('data-dragging');
    slider?.removeAttribute('data-instant');
    slider?.removeAttribute('data-circular');
    view.cancelAnimationFrame(frame);
    view.cancelAnimationFrame(readyFrame);
  };
}
