import { dockWidthMotionAttribute } from './dock-width-motion.js';
import { attachNavigationDrag } from './navigation-drag.js';
import type { DragFocusOptions } from './selection-drag.js';
import {
  selectionMaterialAttribute,
  selectionPaint,
  trackSelectionMaterial,
} from './selection-paint.js';
import { setSelectionRebound, stopSelectionStretch } from './selection-rebound.js';

/** Configure the shared marker and optional Dock interactions */
export interface ControlSurfaceIndicatorOptions extends DragFocusOptions {
  readonly selection?: boolean;
  readonly onReady: (ready: boolean) => void;
}

type IndicatorRect = {
  marker: HTMLElement;
  left: number;
  top: number;
  width: number;
  height: number;
};

const itemSelector = '.ui-navigation-item';
const markerSelector = '.ui-navigation-item--active .ui-navigation-item__indicator';

function trackScale(view: Window, track: HTMLElement): number {
  // CSS zoom and ancestor scale both contribute to the measured rect.
  let scale = 1;
  for (let element: HTMLElement | null = track; element; element = element.parentElement) {
    const style = view.getComputedStyle(element);
    const zoom = Number.parseFloat(style.zoom);
    const factor = Number.parseFloat(style.scale);
    if (Number.isFinite(zoom) && zoom > 0) scale *= zoom;
    if (Number.isFinite(factor) && factor > 0) scale *= factor;
  }
  return scale;
}

/** Keep the navigation marker and selection background in one transform */
export function attachControlSurfaceIndicator(
  track: HTMLElement,
  indicator: HTMLElement,
  { selection = false, onReady, focusOnRelease }: ControlSurfaceIndicatorOptions,
): () => void {
  const view = track.ownerDocument.defaultView;
  if (!view) return () => undefined;

  let frame = 0;
  let readyFrame = 0;
  let ready = false;
  let resizing = false;
  let base: IndicatorRect | undefined;
  let target: IndicatorRect | undefined;
  let dragging = false;
  let releaseVelocity = 0;
  const style = indicator.style;
  // Both surfaces can carry a plate. Only Dock opts into drag and width tracking.
  const background = indicator.querySelector<HTMLElement>(
    selection ? '.ui-dock__selection' : '.ui-navigation-selection',
  );
  const centered = selection || background !== null;
  const material = background && trackSelectionMaterial(track, background);

  const place = (rect: IndicatorRect) => {
    style.left = `${rect.left}px`;
    style.top = `${rect.top}px`;
    style.width = `${rect.width}px`;
    style.height = `${rect.height}px`;
    style.transform = '';
    style.visibility = 'inherit';
    base = rect;
  };

  const commit = (rect: IndicatorRect) => {
    // Clear the translate against the new base without animating back to the old box.
    style.transition = 'none';
    place(rect);
    void indicator.offsetWidth;
    style.transition = '';
  };

  const translate = (x: number, y: number) => {
    const transform = x || y ? `translate(${x}px, ${y}px)` : '';
    if (style.transform !== transform) style.transform = transform;
  };

  const measure = (fromResize = false) => {
    frame = 0;
    if (dragging) return;
    const wasResizing = resizing;
    resizing = selection && track.hasAttribute(dockWidthMotionAttribute);
    if (resizing !== wasResizing) style.transition = resizing ? 'none' : '';

    const wasDragging = indicator.hasAttribute('data-dragging');
    delete indicator.dataset.dragging;
    const marker = track.querySelector<HTMLElement>(markerSelector);
    const item = marker?.closest(itemSelector);
    if (!marker || !item) {
      material?.select(null);
      if (readyFrame) view.cancelAnimationFrame(readyFrame);
      readyFrame = 0;
      if (ready) onReady(false);
      ready = false;
      base = undefined;
      target = undefined;
      if (background) stopSelectionStretch(background);
      style.visibility = 'hidden';
      style.transform = '';
      return;
    }

    const group = track.getBoundingClientRect();
    const rect = marker.getBoundingClientRect();
    const scale = trackScale(view, track);
    const fromSize =
      background && (wasDragging || target?.marker !== marker)
        ? background.getBoundingClientRect().width
        : 0;
    if (centered) {
      const plate = item.getBoundingClientRect();
      material?.select(item);
      style.setProperty('--neoverse-selection-offset', `${(plate.left - rect.left) / scale}px`);
      style.setProperty('--neoverse-selection-block-offset', `${(plate.top - rect.top) / scale}px`);
      style.setProperty('--neoverse-selection-width', `${plate.width / scale}px`);
      style.setProperty('--neoverse-selection-height', `${plate.height / scale}px`);
    }

    const previous = target;
    target = {
      marker,
      left: (rect.left - group.left + (centered ? rect.width / 2 : 0)) / scale,
      top: (rect.top - group.top + (centered ? rect.height / 2 : 0)) / scale,
      width: rect.width / scale,
      height: rect.height / scale,
    };
    if (!base) {
      place(target);
      if (!readyFrame) {
        readyFrame = view.requestAnimationFrame(() => {
          readyFrame = 0;
          ready = true;
          onReady(true);
        });
      }
      return;
    }
    // The widths already supply the curve. A second flight would trail the selected link.
    if (resizing || wasResizing) {
      if (background) stopSelectionStretch(background);
      place(target);
      return;
    }
    if (
      !wasDragging &&
      previous?.left === target.left &&
      previous.top === target.top &&
      previous.width === target.width &&
      previous.height === target.height
    )
      return;

    if (fromResize && !selection && !wasDragging) {
      // A resizing row already drives the marker on the spatial curve.
      // Only interrupt a transform once, not on each ResizeObserver update.
      if (background) stopSelectionStretch(background);
      if (style.transform) commit(target);
      else place(target);
      return;
    }
    if (
      base.width === 0 ||
      base.height === 0 ||
      view
        .getComputedStyle(indicator)
        .transitionDuration.split(',')
        .every((value) => Number.parseFloat(value) === 0)
    ) {
      if (background) stopSelectionStretch(background);
      commit(target);
      return;
    }
    if (background) {
      // The marker changes length before it moves. Measure its center, not its
      // leading edge, while an interrupted flight still has its painted size.
      if (wasDragging || previous?.marker !== marker) {
        const current = indicator.getBoundingClientRect();
        const travel = rect.left - current.left + (rect.width - current.width) / 2;
        setSelectionRebound(indicator, travel, {
          plate: background,
          fromSize,
          velocity: wasDragging ? releaseVelocity : 0,
        });
        if (wasDragging && Math.abs(travel) < 0.5) {
          // A drag can land exactly on the marker: no transitionend will fire.
          commit(target);
          return;
        }
      } else {
        setSelectionRebound(indicator, undefined, { plate: background });
      }
    }
    if (target.width !== previous?.width) style.width = `${target.width}px`;
    if (target.height !== previous?.height) style.height = `${target.height}px`;
    translate(target.left - base.left, target.top - base.top);
    if (!style.transform) base = target;
  };

  const schedule = () => {
    if (!frame) frame = view.requestAnimationFrame(() => measure());
  };
  const settle = (event: TransitionEvent) => {
    if (
      event.target === indicator &&
      event.propertyName === 'transform' &&
      target !== base &&
      target &&
      !dragging
    ) {
      commit(target);
    }
  };
  indicator.addEventListener('transitionend', settle);

  const refresh = (fromResize = false) => {
    view.cancelAnimationFrame(frame);
    measure(fromResize);
  };
  const resize =
    typeof ResizeObserver === 'undefined'
      ? undefined
      : new ResizeObserver(() => (resizing || !selection ? refresh(true) : schedule()));
  const observeItems = () => {
    if (!resize) return;
    resize.disconnect();
    resize.observe(track);
    for (const item of track.querySelectorAll(itemSelector)) resize.observe(item);
  };
  observeItems();
  const changes = new view.MutationObserver((records) => {
    if (records.every(({ target }) => target === indicator || target === background)) return;
    if (material && !material.layoutChanged(records)) return;
    if (records.some((record) => record.type === 'childList')) observeItems();
    refresh();
  });
  changes.observe(track, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [
      'class',
      'aria-current',
      dockWidthMotionAttribute,
      ...(material ? [selectionMaterialAttribute] : []),
    ],
  });
  const detachDrag = selection
    ? attachNavigationDrag(track, indicator, {
        axis: 'x',
        ...(focusOnRelease ? { focusOnRelease } : {}),
        onPreview: (offset) => {
          if (!target || !base) return;
          if (!dragging) indicator.setAttribute('data-dragging', '');
          dragging = true;
          translate(target.left - base.left + offset, target.top - base.top);
          return background ?? undefined;
        },
        onEnd: (velocity) => {
          dragging = false;
          releaseVelocity = velocity;
          schedule();
        },
      })
    : undefined;
  selectionPaint.add(indicator);
  measure();

  return () => {
    selectionPaint.delete(indicator);
    indicator.removeEventListener('transitionend', settle);
    if (background) setSelectionRebound(indicator, undefined, { plate: background });
    if (resizing) style.transition = '';
    delete indicator.dataset.dragging;
    resize?.disconnect();
    changes.disconnect();
    material?.select(null);
    detachDrag?.();
    view.cancelAnimationFrame(frame);
    view.cancelAnimationFrame(readyFrame);
  };
}
