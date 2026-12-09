/** Shared horizontal selection drag used by selection indicators and segmented controls. */

export interface DragOption {
  readonly button: HTMLButtonElement;
  readonly center: number;
  readonly width: number;
}

export interface Drag {
  readonly options: DragOption[];
  readonly first: DragOption;
  readonly last: DragOption;
  readonly startCenter: number;
  readonly scale: number;
  center: number;
}

export interface PointerDragRelease {
  readonly button: HTMLButtonElement;
  readonly drag: Drag;
  readonly nearest: HTMLButtonElement | undefined;
}

export interface PointerDragOptions {
  /** Enabled option selector, relative to the track. */
  readonly optionSelector: string;
  /** Called after the pointer lands on an enabled option. */
  readonly onPress?: (button: HTMLButtonElement) => void;
  /** Called on every tracked pointer move, with `drag` absent before the threshold. */
  readonly onMove?: (state: {
    button: HTMLButtonElement;
    drag: Drag | undefined;
    delta: number;
  }) => void;
  /** Called on release after a drag activated; `nearest` is absent outside the track. */
  readonly onRelease?: (state: PointerDragRelease) => void;
  /** Called when a press or drag ends without activating an option. */
  readonly onEnd?: () => void;
}

const dragThreshold = 5;

function dragCenter(drag: Drag, delta: number): number {
  const center = drag.startCenter + delta / drag.scale;
  return Math.max(drag.first.center, Math.min(drag.last.center, center));
}

export function dragWidth(drag: Drag): number {
  let previous = drag.first;
  for (const next of drag.options) {
    if (drag.center > next.center) {
      previous = next;
      continue;
    }
    if (next.center === previous.center) return next.width;
    const progress = (drag.center - previous.center) / (next.center - previous.center);
    return previous.width + (next.width - previous.width) * progress;
  }
  return previous.width;
}

function nearestEnabled(drag: Drag, center: number): HTMLButtonElement | undefined {
  let result: HTMLButtonElement | undefined;
  let closest = Infinity;
  for (const option of drag.options) {
    const distance = Math.abs(option.center - center);
    if (option.button.disabled || distance >= closest) continue;
    result = option.button;
    closest = distance;
  }
  return result;
}

function measureDrag(
  track: HTMLElement,
  optionSelector: string,
  pressed: HTMLButtonElement,
): Drag | undefined {
  const options: DragOption[] = [];
  let startCenter: number | undefined;
  for (const child of track.children) {
    if (!child.matches(optionSelector)) continue;
    const button = child as HTMLButtonElement;
    const width = button.offsetWidth;
    if (!width) continue;
    const center = button.offsetLeft + width / 2;
    options.push({ button, center, width });
    if (button === pressed) startCenter = center;
  }
  if (options.length < 2 || startCenter === undefined || !track.offsetWidth) return;
  options.sort((left, right) => left.center - right.center);
  const scale = track.getBoundingClientRect().width / track.offsetWidth;
  const first = options[0];
  const last = options.at(-1);
  if (!scale || !first || !last) return;
  return { options, first, last, startCenter, scale, center: startCenter };
}

/**
 * Track a horizontal press-and-drag on enabled options inside one track.
 * The drag commits the nearest option on release; a native click that follows
 * the same gesture is suppressed so the origin option cannot reclaim it.
 */
export function attachPointerDrag(track: HTMLElement, options: PointerDragOptions): () => void {
  const view = track.ownerDocument.defaultView;
  if (!view) return () => undefined;

  let target: HTMLButtonElement | undefined;
  let pointerId: number | undefined;
  let originX = 0;
  let originY = 0;
  let drag: Drag | undefined;
  let suppressClick = false;

  const finish = () => {
    view.removeEventListener('pointermove', onPointerMove, true);
    view.removeEventListener('pointerup', onPointerUp, true);
    view.removeEventListener('pointercancel', onPointerCancel, true);
    view.removeEventListener('blur', end);
    const capturedPointer = pointerId;
    target = undefined;
    drag = undefined;
    pointerId = undefined;
    if (capturedPointer !== undefined && track.hasPointerCapture(capturedPointer)) {
      track.releasePointerCapture(capturedPointer);
    }
  };

  const end = () => {
    finish();
    options.onEnd?.();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || pointerId !== undefined) return;
    const button = (event.target as Element).closest<HTMLButtonElement>(options.optionSelector);
    if (button?.parentElement !== track || button.disabled) return;
    suppressClick = false;
    target = button;
    pointerId = event.pointerId;
    originX = event.clientX;
    originY = event.clientY;
    view.addEventListener('pointermove', onPointerMove, true);
    view.addEventListener('pointerup', onPointerUp, true);
    view.addEventListener('pointercancel', onPointerCancel, true);
    view.addEventListener('blur', end);
    options.onPress?.(button);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== pointerId || target === undefined) return;
    const delta = event.clientX - originX;
    if (!drag) {
      if (Math.abs(delta) < Math.max(dragThreshold, Math.abs(event.clientY - originY))) return;
      drag = measureDrag(track, options.optionSelector, target);
      if (!drag) {
        end();
        return;
      }
      track.setPointerCapture(event.pointerId);
    }
    drag.center = dragCenter(drag, delta);
    options.onMove?.({ button: target, drag, delta });
  };

  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== pointerId || target === undefined) return;
    const button = target;
    const current = drag;
    if (!current) {
      end();
      return;
    }
    const { top, bottom } = track.getBoundingClientRect();
    const inside = event.clientY >= top && event.clientY <= bottom;
    const nearest = inside ? nearestEnabled(current, current.center) : undefined;
    suppressClick = true;
    finish();
    options.onRelease?.({ button, drag: current, nearest });
  };

  const onPointerCancel = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    end();
  };

  const onLostPointerCapture = (event: PointerEvent) => {
    if (event.target === track && event.pointerId === pointerId) end();
  };

  const onPointerOut = (event: PointerEvent) => {
    if (
      drag === undefined &&
      event.pointerId === pointerId &&
      !track.contains(event.relatedTarget as Node | null)
    ) {
      end();
    }
  };

  const onClick = (event: MouseEvent) => {
    // Programmatic activation has detail 0 and must pass; a native click that
    // follows the same drag is canceled even when the engine targets the origin.
    if (event.detail <= 0) return;
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  track.addEventListener('pointerdown', onPointerDown);
  track.addEventListener('lostpointercapture', onLostPointerCapture);
  track.addEventListener('pointerout', onPointerOut);
  track.addEventListener('click', onClick, true);

  return () => {
    track.removeEventListener('pointerdown', onPointerDown);
    track.removeEventListener('lostpointercapture', onLostPointerCapture);
    track.removeEventListener('pointerout', onPointerOut);
    track.removeEventListener('click', onClick, true);
    finish();
  };
}
