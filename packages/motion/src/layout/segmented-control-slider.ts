import {
  appearanceMotionAttribute,
  appearanceSnapshotAttribute,
  pendingThumbAttribute,
} from '../transitions/appearance-transition.js';
import type { DragFocusOptions } from './selection-drag.js';
import { activateDragTarget, attachPointerDrag, createDragPreview } from './selection-drag.js';
import { selectionPaint } from './selection-paint.js';
import { selectionTravel, setSelectionRebound } from './selection-rebound.js';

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
  let dragging = false;
  let releaseVelocity = 0;
  let height = 0;
  let frame = 0;
  let readyFrame = 0;

  const setSlider = (next: HTMLElement | null) => {
    if (next === slider) return;
    view.cancelAnimationFrame(readyFrame);
    if (slider) {
      selectionPaint.delete(slider);
      setSelectionRebound(slider);
    }
    if (sliderTrack) selectionPaint.delete(sliderTrack);
    slider = next;
    sliderTrack = next?.parentElement ?? null;
    if (slider) selectionPaint.add(slider);
    if (sliderTrack) selectionPaint.add(sliderTrack);
    target = null;
  };

  const paint = (thumb: HTMLElement, left: number, width: number) => {
    const offset = `${left}px`;
    if (offset !== thumb.style.getPropertyValue('--segment-active-offset')) {
      thumb.style.setProperty('--segment-active-offset', offset);
    }
    const inlineSize = `${width}px`;
    if (inlineSize !== thumb.style.getPropertyValue('--segment-active-width')) {
      thumb.style.setProperty('--segment-active-width', inlineSize);
    }
    if (height > 0) {
      const circular = width <= Math.max(height + 1, height * 1.05) ? 'true' : 'false';
      if (thumb.dataset.circular !== circular) thumb.dataset.circular = circular;
    } else {
      thumb.removeAttribute('data-circular');
    }
  };

  const measure = () => {
    frame = 0;
    if (dragging) return;
    setSlider(track.querySelector<HTMLElement>('.ui-segmented-control__slider'));
    if (!slider) return;

    const control = track.parentElement;
    const appearanceKind = root.getAttribute(appearanceMotionAttribute);
    const language = control?.dataset.variant === 'language';
    const liveLocale = language && appearanceKind === 'locale';
    // The locale cutout shows the real radio, even before capture commits.
    // Covered controls must keep their preview until the snapshot is taken.
    if (
      target &&
      ((!liveLocale && root.hasAttribute(appearanceSnapshotAttribute)) ||
        control?.hasAttribute(pendingThumbAttribute))
    )
      return;
    const chrome = control?.hasAttribute('data-neoverse-appearance-chrome');
    const liveTheme =
      chrome && (appearanceKind === 'theme-reveal' || appearanceKind === 'theme-fade');
    const instant = appearanceKind !== null && appearanceKind !== 'locale' && !liveTheme;
    // A tentative press must not start a flight that capture would freeze.
    const preview =
      !reducedMotion.matches &&
      pressed?.parentElement === track &&
      !pressed.disabled &&
      ((!chrome && !language) || liveTheme || pressed === target);
    const next = preview
      ? pressed
      : track.querySelector<HTMLButtonElement>('button[aria-checked="true"]');
    const width = next?.offsetWidth;
    if (!next || !width) return;
    const left = next.offsetLeft;
    height = slider.offsetHeight;
    const wasDragging = slider.hasAttribute('data-dragging');
    if (wasDragging) slider.removeAttribute('data-dragging');
    const moved = `${left}px` !== slider.style.getPropertyValue('--segment-active-offset');
    // The option already owns the layout curve. Only a new target or drag release glides.
    const following =
      !wasDragging &&
      target === next &&
      (moved || `${width}px` !== slider.style.getPropertyValue('--segment-active-width'));
    slider.toggleAttribute('data-instant', instant || following);
    if (instant && typeof slider.getAnimations === 'function') {
      for (const animation of slider.getAnimations()) {
        if (!('transitionProperty' in animation)) continue;
        const property = animation.transitionProperty;
        if (property === 'translate' || property === 'width' || property === 'scale') {
          animation.finish();
        }
      }
    }

    if (following || instant || reducedMotion.matches) {
      setSelectionRebound(slider);
    } else if (wasDragging || moved) {
      const travel = target ? selectionTravel(slider, next) : 0;
      setSelectionRebound(slider, travel, {
        targetSize: width,
        clearance: 1,
        velocity: wasDragging ? releaseVelocity : 0,
      });
    }
    paint(slider, left, width);
    if (!target) sliderTrack?.style.setProperty('--segment-active-column', '1 / -1');
    slider.toggleAttribute('data-pressed', preview);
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
  const dragPreview = createDragPreview(paint);
  const endPress = (velocity = 0) => {
    dragPreview.finish();
    pressed = null;
    dragging = false;
    releaseVelocity = velocity;
    schedule();
  };
  const detachDrag = attachPointerDrag(track, {
    optionSelector: 'button[role="radio"]:not(:disabled)',
    onPress: (button) => {
      pressed = button;
      schedule();
    },
    onMove: (drag) => {
      if (!slider) return;
      if (!dragging) {
        dragging = true;
        slider.setAttribute('data-dragging', '');
        slider.toggleAttribute('data-pressed', !reducedMotion.matches);
      }
      dragPreview.move(slider, drag);
      return slider;
    },
    onRelease: (nearest, _origin, velocity) => {
      endPress(velocity);
      if (nearest?.parentElement === track) activateDragTarget(nearest, options);
    },
    onEnd: endPress,
  });

  // Collapse the group together; text-only fallbacks must remain visible.
  let labels: NodeListOf<HTMLElement> | undefined;
  const fitLabels = () => {
    if (!labels) return;
    for (const label of labels) {
      if (label.scrollWidth > label.clientWidth) {
        track.toggleAttribute('data-neoverse-labels-collapsed', true);
        return;
      }
    }
    track.removeAttribute('data-neoverse-labels-collapsed');
  };
  const onResize = () => {
    fitLabels();
    // ResizeObserver runs after animation frames, but still before paint.
    if (frame) view.cancelAnimationFrame(frame);
    measure();
  };
  const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(onResize);
  const observeSizes = () => {
    resize?.disconnect();
    resize?.observe(track);
    for (const button of track.querySelectorAll('button')) {
      if (button.parentElement === track) resize?.observe(button);
    }
    if (track.parentElement?.dataset.variant === 'icon-label') {
      labels = track.querySelectorAll<HTMLElement>(
        '.ui-segmented-control__icon + .ui-segmented-control__label',
      );
      for (const label of labels) resize?.observe(label);
      fitLabels();
    } else if (labels) {
      labels = undefined;
      track.removeAttribute('data-neoverse-labels-collapsed');
    }
  };
  const changes = new MutationObserver((records) => {
    if (
      records.some(
        ({ type, target }) =>
          type === 'childList' && (target === track || target.parentNode === track),
      )
    ) {
      observeSizes();
    } else if (labels && records.some(({ type }) => type !== 'attributes')) {
      fitLabels();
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
    characterData: true,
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
  if (track.parentElement?.hasAttribute('data-neoverse-appearance-chrome')) {
    // Release the thumb in the same rendering update as the live cutout.
    changes.observe(track.parentElement, { attributeFilter: [pendingThumbAttribute] });
  }
  reducedMotion.addEventListener('change', schedule);
  observeSizes();
  measure();

  return () => {
    reducedMotion.removeEventListener('change', schedule);
    changes.disconnect();
    appearance.disconnect();
    resize?.disconnect();
    track.removeAttribute('data-neoverse-labels-collapsed');
    detachDrag();
    dragPreview.finish();
    slider?.removeAttribute('data-ready');
    slider?.removeAttribute('data-pressed');
    slider?.removeAttribute('data-dragging');
    slider?.removeAttribute('data-instant');
    slider?.removeAttribute('data-circular');
    view.cancelAnimationFrame(frame);
    setSlider(null);
  };
}
