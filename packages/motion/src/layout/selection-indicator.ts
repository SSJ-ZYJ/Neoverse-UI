import type { DragFocusOptions } from './selection-drag.js';
import { activateDragTarget, attachPointerDrag, createDragPreview } from './selection-drag.js';
import { selectionPaint } from './selection-paint.js';
import { selectionTravel, setSelectionRebound } from './selection-rebound.js';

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
  let previousSelected: HTMLElement | undefined;
  let dragging = false;
  let releaseVelocity = 0;
  const paint = (plate: HTMLElement, left: number, width: number) => {
    const style = plate.style;
    if (style.getPropertyValue('--neoverse-selection-offset') !== `${left}px`) {
      style.setProperty('--neoverse-selection-offset', `${left}px`);
    }
    if (style.getPropertyValue('--neoverse-selection-width') !== `${width}px`) {
      style.setProperty('--neoverse-selection-width', `${width}px`);
    }
  };
  const preview = draggable ? createDragPreview(paint) : undefined;
  const measure = () => {
    measureFrame = 0;
    if (dragging) return;
    const selected = track.querySelector<HTMLElement>(selectedSelector);
    const width = selected?.offsetWidth;
    const wasDragging = indicator.hasAttribute('data-dragging');
    if (wasDragging) indicator.removeAttribute('data-dragging');
    if (!selected || !width) {
      view.cancelAnimationFrame(readyFrame);
      readyFrame = 0;
      ready = false;
      previousSelected = undefined;
      indicator.removeAttribute('data-instant');
      indicator.dataset.ready = 'false';
      return;
    }
    const left = selected.offsetLeft;
    const moved = `${left}px` !== indicator.style.getPropertyValue('--neoverse-selection-offset');
    const following =
      !wasDragging &&
      selected === previousSelected &&
      (moved || `${width}px` !== indicator.style.getPropertyValue('--neoverse-selection-width'));
    indicator.toggleAttribute('data-instant', following);
    if (draggable && following) {
      setSelectionRebound(indicator);
    } else if (draggable && (wasDragging || moved)) {
      const travel = ready ? selectionTravel(indicator, selected) : 0;
      setSelectionRebound(indicator, travel, {
        targetSize: width,
        velocity: wasDragging ? releaseVelocity : 0,
      });
    }
    previousSelected = selected;
    paint(indicator, left, width);
    if (!ready && !readyFrame) {
      readyFrame = view.requestAnimationFrame(() => {
        readyFrame = 0;
        ready = true;
        indicator.dataset.ready = 'true';
      });
    }
  };
  const schedule = () => {
    if (measureFrame) return;
    measureFrame = view.requestAnimationFrame(measure);
  };
  const onResize = () => {
    // Commit the current layout before paint, not in the next animation frame.
    if (measureFrame) view.cancelAnimationFrame(measureFrame);
    measure();
  };
  const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : undefined;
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
  const end = (velocity = 0) => {
    if (!dragging) return;
    preview?.finish();
    dragging = false;
    releaseVelocity = velocity;
    schedule();
  };
  const detachPointer = preview
    ? attachPointerDrag(track, {
        optionSelector,
        onMove: (drag) => {
          if (!dragging) indicator.setAttribute('data-dragging', '');
          dragging = true;
          preview.move(indicator, drag);
          return indicator;
        },
        onRelease: (nearest, _origin, velocity) => {
          end(velocity);
          if (nearest) activateDragTarget(nearest, options);
        },
        onEnd: end,
      })
    : attachPointerDrag(track, { optionSelector: selectedSelector });
  selectionPaint.add(indicator);
  observeSizes();
  measure();
  return () => {
    selectionPaint.delete(indicator);
    changes.disconnect();
    resize?.disconnect();
    detachPointer();
    preview?.finish();
    indicator.removeAttribute('data-dragging');
    indicator.removeAttribute('data-instant');
    if (draggable) setSelectionRebound(indicator);
    view.cancelAnimationFrame(measureFrame);
    view.cancelAnimationFrame(readyFrame);
  };
}
