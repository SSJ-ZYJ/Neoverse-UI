/** Pointer tracking and snapping shared by selection controls and navigation. */

type DragAxis = 'x' | 'y';

export interface DragOption<T extends HTMLElement = HTMLButtonElement> {
  readonly button: T;
  readonly center: number;
  readonly size: number;
}

export interface Drag<T extends HTMLElement = HTMLButtonElement> {
  readonly options: DragOption<T>[];
  readonly first: DragOption<T>;
  readonly last: DragOption<T>;
  readonly startCenter: number;
  readonly scale: number;
  center: number;
}

export interface DragFocusOptions {
  /** Let the adapter apply its pointer focus policy without coupling Motion to overlays. */
  readonly focusOnRelease?: (target: HTMLElement, options: { modality: 'pointer' }) => void;
}

export function activateDragTarget(target: HTMLElement, { focusOnRelease }: DragFocusOptions) {
  if (focusOnRelease) focusOnRelease(target, { modality: 'pointer' });
  else target.focus({ preventScroll: true });
  target.click();
}

export interface PointerDragOptions<T extends HTMLElement> {
  /** Candidate selector, relative to the track. */
  readonly optionSelector: string;
  readonly axis?: DragAxis;
  /** Navigation starts from the current item and accepts nested rows. */
  readonly pressSelector?: string;
  readonly groupSelector?: string;
  readonly canStart?: () => boolean;
  readonly onPress?: (button: T) => void;
  readonly onMove: (drag: Drag<T>) => void;
  /** The nearest enabled item is absent if the pointer is released off the track's cross-axis. */
  readonly onRelease: (nearest: T | undefined, origin: T) => void;
  readonly onEnd?: () => void;
}

const dragThreshold = 5;

function dragCenter(drag: Drag<HTMLElement>, delta: number): number {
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
    if (next.center === previous.center) return next.size;
    const progress = (drag.center - previous.center) / (next.center - previous.center);
    return previous.size + (next.size - previous.size) * progress;
  }
  return previous.size;
}

function nearestEnabled<T extends HTMLElement>(
  drag: Drag<T>,
  enabled: (item: T) => boolean,
): T | undefined {
  let result: T | undefined;
  let closest = Infinity;
  for (const option of drag.options) {
    const distance = Math.abs(option.center - drag.center);
    if (!enabled(option.button) || distance >= closest) continue;
    result = option.button;
    closest = distance;
  }
  return result;
}

function measureDrag<T extends HTMLElement>(
  track: HTMLElement,
  options: PointerDragOptions<T>,
  pressed: T,
  axis: DragAxis,
): Drag<T> | undefined {
  const vertical = axis === 'y';
  const bounds = track.getBoundingClientRect();
  const trackSize = vertical ? track.offsetHeight : track.offsetWidth;
  const scale = (vertical ? bounds.height : bounds.width) / trackSize;
  if (!trackSize || !scale) return;

  const { optionSelector, groupSelector, pressSelector } = options;
  const group = groupSelector && pressed.closest(groupSelector);
  const items = pressSelector ? track.querySelectorAll<T>(optionSelector) : track.children;
  const measured: DragOption<T>[] = [];
  let startCenter: number | undefined;
  for (const child of items) {
    if (
      !child.matches(optionSelector) ||
      (groupSelector && child.closest(groupSelector) !== group)
    ) {
      continue;
    }
    const button = child as T;
    let size = vertical ? button.offsetHeight : button.offsetWidth;
    let offset = vertical ? button.offsetTop : button.offsetLeft;
    if (pressSelector) {
      const rect = button.getBoundingClientRect();
      if (
        rect.bottom <= bounds.top ||
        rect.top >= bounds.bottom ||
        rect.right <= bounds.left ||
        rect.left >= bounds.right
      )
        continue;
      size = (vertical ? rect.height : rect.width) / scale;
      offset = (vertical ? rect.top - bounds.top : rect.left - bounds.left) / scale;
    }
    if (!size) continue;
    const center = offset + size / 2;
    measured.push({ button, center, size });
    if (button === pressed) startCenter = center;
  }
  if (measured.length < 2 || startCenter === undefined) return;
  measured.sort((left, right) => left.center - right.center);
  const first = measured[0];
  const last = measured.at(-1);
  if (!first || !last) return;
  return { options: measured, first, last, startCenter, scale, center: startCenter };
}

/**
 * Track a press-and-drag on enabled options inside one track.
 * The drag commits the nearest option on release; a native click that follows
 * the same gesture is suppressed so the origin option cannot reclaim it.
 */
export function attachPointerDrag<T extends HTMLElement = HTMLButtonElement>(
  track: HTMLElement,
  options: PointerDragOptions<T>,
): () => void {
  const view = track.ownerDocument.defaultView;
  if (!view) return () => undefined;

  let target: T | undefined;
  let pointerId: number | undefined;
  let originX = 0;
  let originY = 0;
  let drag: Drag<T> | undefined;
  const axis = options.axis ?? 'x';
  let suppressClick = false;

  const enabled = (button: T) =>
    track.contains(button) &&
    button.matches(options.optionSelector) &&
    !button.matches(':disabled, [aria-disabled="true"]') &&
    !button.closest('[inert], [hidden], [aria-hidden="true"]');

  const withinTrack = (event: PointerEvent) => {
    const { top, bottom, left, right } = track.getBoundingClientRect();
    const inside =
      axis === 'x'
        ? event.clientY >= top && event.clientY <= bottom
        : event.clientX >= left && event.clientX <= right;
    if (inside || event.pointerType !== 'touch') return inside;

    // Pointer capture retargets the release. Hit-test the actual expanded CSS
    // target instead of duplicating its inset or assuming an unscaled track.
    const hit = track.ownerDocument
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<T>(options.optionSelector);
    return hit != null && hit.parentElement === track && enabled(hit);
  };

  const finish = () => {
    view.removeEventListener('pointermove', onPointerMove, true);
    view.removeEventListener('pointerup', onPointerUp, true);
    view.removeEventListener('pointercancel', onPointerCancel, true);
    view.removeEventListener('blur', end);
    const capturedPointer = pointerId;
    target?.removeAttribute('data-neoverse-selection-pressed');
    target = undefined;
    drag = undefined;
    pointerId = undefined;
    if (capturedPointer !== undefined && track.hasPointerCapture(capturedPointer)) {
      track.releasePointerCapture(capturedPointer);
    }
  };

  const end = () => {
    if (drag) suppressClick = true;
    finish();
    options.onEnd?.();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || pointerId !== undefined) return;
    suppressClick = false;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const button = (event.target as Element).closest<T>(options.optionSelector);
    if (!button || !enabled(button)) return;
    if (
      options.pressSelector
        ? !button.matches(options.pressSelector)
        : button.parentElement !== track
    )
      return;
    if (options.canStart?.() === false) return;
    target = button;
    // Touch browsers can clear :active before the pointer is released.
    button.setAttribute('data-neoverse-selection-pressed', '');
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
    const deltaX = event.clientX - originX;
    const deltaY = event.clientY - originY;
    const delta = axis === 'x' ? deltaX : deltaY;
    if (!drag) {
      const crossDelta = axis === 'x' ? deltaY : deltaX;
      if (Math.abs(delta) < Math.max(dragThreshold, Math.abs(crossDelta))) return;
      drag = measureDrag(track, options, target, axis);
      if (!drag) {
        end();
        return;
      }
      track.setPointerCapture(event.pointerId);
    }
    drag.center = dragCenter(drag, delta);
    options.onMove(drag);
  };

  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== pointerId || target === undefined) return;
    const button = target;
    const current = drag;
    if (!current) {
      end();
      return;
    }
    current.center = dragCenter(
      current,
      axis === 'x' ? event.clientX - originX : event.clientY - originY,
    );
    const nearest =
      enabled(button) && withinTrack(event) ? nearestEnabled(current, enabled) : undefined;
    suppressClick = true;
    finish();
    options.onRelease(nearest, button);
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
      !track.contains(event.relatedTarget as Node | null) &&
      !withinTrack(event)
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

  const onNativeDrag = (event: DragEvent) => {
    if (target?.contains(event.target as Node)) event.preventDefault();
  };

  track.addEventListener('pointerdown', onPointerDown);
  track.addEventListener('lostpointercapture', onLostPointerCapture);
  if (options.onPress) track.addEventListener('pointerout', onPointerOut);
  track.addEventListener('click', onClick, true);
  if (options.pressSelector) track.addEventListener('dragstart', onNativeDrag);

  return () => {
    track.removeEventListener('pointerdown', onPointerDown);
    track.removeEventListener('lostpointercapture', onLostPointerCapture);
    track.removeEventListener('pointerout', onPointerOut);
    track.removeEventListener('click', onClick, true);
    track.removeEventListener('dragstart', onNativeDrag);
    finish();
  };
}
