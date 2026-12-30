/** Pointer tracking and snapping shared by selection controls and navigation. */
import { stretchSelectionDrag } from './selection-rebound.js';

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
  readonly startSize: number;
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

interface PointerOptions<T extends HTMLElement> {
  /** Candidate selector, relative to the track. */
  readonly optionSelector: string;
  readonly axis?: DragAxis;
  /** Navigation starts from the current item and accepts nested rows. */
  readonly pressSelector?: string;
  readonly groupSelector?: string;
  readonly canStart?: () => boolean;
  readonly clampEdges?: (button: T) => boolean;
  readonly onPress?: (button: T) => void;
  readonly onEnd?: () => void;
}

interface DragHandlers<T extends HTMLElement> {
  /** Return only the moving paint, never the track, marker anchor or option content. */
  readonly onMove: (drag: Drag<T>) => HTMLElement | undefined;
  /** The nearest enabled item is absent if the pointer is released off the track's cross-axis. */
  readonly onRelease: (nearest: T | undefined, origin: T, velocity: number) => void;
}

type PointerDragOptions<T extends HTMLElement> = PointerOptions<T> &
  (DragHandlers<T> | { readonly onMove?: never; readonly onRelease?: never });

function dragCenter(
  drag: Drag<HTMLElement>,
  delta: number,
  step: number,
  elastic: boolean,
): number {
  const center = drag.startCenter + delta / drag.scale;
  const edge = Math.max(drag.first.center, Math.min(drag.last.center, center));
  if (!elastic || center === edge) return edge;

  // Compress the pull, not the track. Reversing releases the tension immediately,
  // even after a long excursion. Never displace the next in-bounds pointer sample.
  const direction = Math.sign(center - edge);
  const pull = Math.abs(center - edge) * drag.scale;
  const slack = pull / Math.hypot(1, pull / 1.1);
  const remaining = direction * ((drag.center - edge) * drag.scale + step);
  return edge + (direction * Math.min(slack, Math.max(0, remaining))) / drag.scale;
}

function dragWidth(drag: Drag): number {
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

/** Keep the layout box stable while moving between unequal options. */
export function createDragPreview(
  paint: (plate: HTMLElement, left: number, width: number) => void,
) {
  const stretch = '--neoverse-selection-drag-scale';
  let plate: HTMLElement | undefined;
  let center = 0;
  let width = 0;

  return {
    move(element: HTMLElement, drag: Drag) {
      plate = element;
      center = drag.center;
      width = dragWidth(drag);
      paint(plate, center - drag.startSize / 2, drag.startSize);
      if (width === drag.startSize) plate.style.removeProperty(stretch);
      else plate.style.setProperty(stretch, String(width / drag.startSize));
    },
    finish() {
      if (!plate) return;
      // Hand the exact preview box to the normal size transition while drag
      // transitions are still off. No frame delay or forced layout is needed.
      if (plate.style.removeProperty(stretch)) paint(plate, center - width / 2, width);
      plate = undefined;
    },
  };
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
  let start: DragOption<T> | undefined;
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
    const option = { button, center: offset + size / 2, size };
    measured.push(option);
    if (button === pressed) start = option;
  }
  if (measured.length < 2 || !start) return;
  measured.sort((left, right) => left.center - right.center);
  const first = measured[0];
  const last = measured.at(-1);
  if (!first || !last) return;
  return {
    options: measured,
    first,
    last,
    startCenter: start.center,
    startSize: start.size,
    scale,
    center: start.center,
  };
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
  let previousDelta = 0;
  let previousTime = 0;
  let velocity = 0;
  let speed = 0;
  let animate = false;
  let elastic = false;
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
    // Non-draggable controls can rely on native :active for mouse presses.
    if (!options.onMove && event.pointerType === 'mouse') return;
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
    previousDelta = 0;
    previousTime = event.timeStamp;
    velocity = 0;
    speed = 0;
    if (options.onMove) view.addEventListener('pointermove', onPointerMove, true);
    view.addEventListener('pointerup', onPointerUp, true);
    view.addEventListener('pointercancel', onPointerCancel, true);
    view.addEventListener('blur', end);
    options.onPress?.(button);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!options.onMove || event.pointerId !== pointerId || target === undefined) return;
    const deltaX = event.clientX - originX;
    const deltaY = event.clientY - originY;
    const delta = axis === 'x' ? deltaX : deltaY;
    const first = !drag;
    if (!drag) {
      const crossDelta = axis === 'x' ? deltaY : deltaX;
      const mouse = event.pointerType === 'mouse';
      if (Math.abs(delta) < Math.max(mouse ? 2 : 5, Math.abs(crossDelta))) return;
      drag = measureDrag(track, options, target, axis);
      if (!drag) {
        end();
        return;
      }
      animate = !view.matchMedia('(prefers-reduced-motion: reduce)').matches;
      elastic = animate && axis === 'x' && !options.clampEdges?.(target);
      track.setPointerCapture(event.pointerId);
    }
    const center = dragCenter(drag, delta, delta - previousDelta, elastic);
    previousDelta = delta;
    if (!first && drag.center === center) return;

    // Direction matters for release, but reversing at speed must not collapse the plate.
    const elapsed = Math.max(0, event.timeStamp - previousTime);
    const distance = (center - drag.center) * drag.scale;
    if (distance * velocity < 0 || elapsed > 80) velocity = 0;
    velocity = (distance + velocity * 24) / (elapsed + 24);
    previousTime = event.timeStamp;
    drag.center = center;
    // The geometry is fixed for this gesture. Publish the latest sample now;
    // a deferred measure can miss the current paint or be overtaken by release.
    const plate = options.onMove(drag);
    if (plate && animate) {
      const room = Math.min(center - drag.first.center, drag.last.center - center);
      speed = (Math.abs(distance) + (elapsed > 80 ? 0 : speed * 48)) / (elapsed + 48);
      const force = Math.min(1, (speed * 100) / (drag.startSize * drag.scale));
      stretchSelectionDrag(plate, axis, force, Math.min(1, (room * 2) / drag.startSize));
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== pointerId || target === undefined) return;
    const button = target;
    const current = drag;
    if (!current || !options.onRelease) {
      end();
      return;
    }
    const delta = axis === 'x' ? event.clientX - originX : event.clientY - originY;
    current.center = dragCenter(current, delta, delta - previousDelta, elastic);
    const nearest =
      enabled(button) && withinTrack(event) ? nearestEnabled(current, enabled) : undefined;
    suppressClick = true;
    finish();
    const held = Math.max(0, event.timeStamp - previousTime);
    options.onRelease(nearest, button, nearest ? velocity * Math.max(0, 1 - held / 80) : 0);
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
  if (options.onMove) {
    track.addEventListener('click', onClick, true);
    if (options.pressSelector) track.addEventListener('dragstart', onNativeDrag);
  }

  return () => {
    track.removeEventListener('pointerdown', onPointerDown);
    track.removeEventListener('lostpointercapture', onLostPointerCapture);
    track.removeEventListener('pointerout', onPointerOut);
    track.removeEventListener('click', onClick, true);
    track.removeEventListener('dragstart', onNativeDrag);
    finish();
  };
}
