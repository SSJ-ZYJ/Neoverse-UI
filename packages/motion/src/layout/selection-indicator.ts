import type { Drag, DragFocusOptions } from './selection-drag.js';
import { activateDragTarget, attachPointerDrag, dragWidth } from './selection-drag.js';
import { selectionPaint } from './selection-paint.js';

export interface SelectionIndicatorOptions extends DragFocusOptions {
  /** Follow a horizontal drag and activate the nearest option on release. */
  readonly draggable?: boolean;
  /** Enabled option selector used while dragging. */
  readonly optionSelector?: string;
}

/**
 * Move the selected plate between native controls without coupling the
 * animation to Vue or React render cycles. Components retain a static
 * selected paint until the first usable measurement.
 */
export function attachSelectionIndicator(
  track: HTMLElement,
  indicator: HTMLElement,
  selectedSelector: string,
  options: SelectionIndicatorOptions = {},
): () => void {
  const { draggable = false, optionSelector = '[role="tab"]' } = options;
  const view = track.ownerDocument.defaultView;
  if (!view) return () => undefined;

  let measureFrame = 0;
  let readyFrame = 0;
  let ready = false;
  let drag: Drag | undefined;
  const paint = (offset: string, width: string) => {
    if (indicator.style.getPropertyValue('--neoverse-selection-offset') !== offset) {
      indicator.style.setProperty('--neoverse-selection-offset', offset);
    }
    if (indicator.style.getPropertyValue('--neoverse-selection-width') !== width) {
      indicator.style.setProperty('--neoverse-selection-width', width);
    }
  };
  const measure = () => {
    measureFrame = 0;
    indicator.toggleAttribute('data-dragging', drag !== undefined);
    if (drag) {
      const width = dragWidth(drag);
      paint(`${drag.center - width / 2}px`, `${width}px`);
      return;
    }
    const selected = track.querySelector<HTMLElement>(selectedSelector);
    if (!selected || selected.offsetWidth === 0) {
      view.cancelAnimationFrame(readyFrame);
      ready = false;
      indicator.dataset.ready = 'false';
      return;
    }
    paint(`${selected.offsetLeft}px`, `${selected.offsetWidth}px`);
    if (!ready) {
      readyFrame = view.requestAnimationFrame(() => {
        ready = true;
        indicator.dataset.ready = 'true';
      });
    }
  };
  const schedule = () => {
    if (measureFrame) return;
    measureFrame = view.requestAnimationFrame(measure);
  };
  const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : undefined;
  const observeSizes = () => {
    if (!resize) return;
    resize.disconnect();
    resize.observe(track);
    for (const button of track.querySelectorAll('button')) resize.observe(button);
  };
  const changes = new view.MutationObserver((records) => {
    if (records.some((record) => record.type === 'childList')) observeSizes();
    schedule();
  });
  changes.observe(track, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['aria-selected', 'aria-current', 'class', 'disabled'],
  });
  const detachDrag = draggable
    ? attachPointerDrag(track, {
        optionSelector,
        onMove: (next) => {
          drag = next;
          schedule();
        },
        onRelease: (nearest) => {
          drag = undefined;
          schedule();
          if (nearest) activateDragTarget(nearest, options);
        },
        onEnd: () => {
          if (!drag) return;
          drag = undefined;
          schedule();
        },
      })
    : undefined;
  selectionPaint.add(indicator);
  observeSizes();
  measure();
  return () => {
    selectionPaint.delete(indicator);
    changes.disconnect();
    resize?.disconnect();
    detachDrag?.();
    indicator.removeAttribute('data-dragging');
    view.cancelAnimationFrame(measureFrame);
    view.cancelAnimationFrame(readyFrame);
  };
}
