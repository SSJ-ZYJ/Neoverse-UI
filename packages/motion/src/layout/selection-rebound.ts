import { cssTimeToMilliseconds } from '../foundation/css-time.js';
import { motionDurations, motionEasings } from '../foundation/motion-tokens.js';

/** Signed travel in viewport pixels, independent of press scale and changing label widths. */
export function selectionTravel(plate: HTMLElement, target: HTMLElement): number {
  const from = plate.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  return to.left - from.left + (to.width - from.width) / 2;
}

// Ease into the glide without changing the incoming velocity. The quadratic
// term spreads the braking over more of the flight without extending its tail.
function approach(t: number, slope: number) {
  return 1 - (1 - t) ** 6 * (1 + 6 * t + 4 * t * t - slope * t * (1 + 1.5 * t));
}

function pulse(t: number) {
  // Unit peak at two thirds. Squaring the pulse flattens the return at rest.
  return (27 / 4) * t * t * (1 - t);
}

function overshoot(distance: number, clearance: number) {
  return distance < 4 ? 0 : Math.max(0, Math.min(0.02 * distance, 1.2, clearance));
}

/** One glide and return. Initial slope is the incoming speed in journeys per duration. */
export function selectionReboundEasing(travel: number, clearance = 1.5, initialSlope = 0): string {
  const distance = Math.abs(travel);
  if (distance < 1) return motionEasings.standard;

  const lift = overshoot(distance, clearance) / distance;
  const slope = Math.max(0, Math.min(2.4, initialSlope));
  let curve = 'linear(0';
  for (let step = 1; step < 64; step++) {
    const t = step / 64;
    const position = approach(t, slope) + lift * pulse(t) ** 2;
    curve += `, ${Math.floor(position * 100000) / 100000}`;
  }
  return `${curve}, 1)`;
}

type Axis = 'x' | 'y';
const stretches = new WeakMap<HTMLElement, Animation>();
const relaxation = cssTimeToMilliseconds(motionDurations.standard);
const relaxationFraction = relaxation / cssTimeToMilliseconds(motionDurations.expressive);

export function stopSelectionStretch(plate: HTMLElement) {
  stretches.get(plate)?.cancel();
  stretches.delete(plate);
}

function scale(axis: Axis, factor: number): string {
  return axis === 'x' ? `scaleX(${factor})` : `scaleY(${factor})`;
}

/**
 * A single falling envelope per gesture. Seeking it changes only the painted
 * length, not the measured stops or the pointer's position. If input pauses,
 * the compositor continues the return without a timer or another pointermove.
 */
export function stretchSelectionDrag(plate: HTMLElement, axis: Axis, force: number, room: number) {
  if (typeof plate.animate !== 'function') return;
  const active = stretches.get(plate);
  if (room <= 0) {
    if (active) stopSelectionStretch(plate);
    return;
  }
  const time = (1 - force * room) * relaxation;
  if (active?.id === 'selection-drag') {
    // Only pull harder. Let the running envelope relax at its own rate unless
    // the edge has run out of room, even when input frequency changes abruptly.
    const current = Number(active.currentTime);
    const next = Math.max((1 - room) * relaxation, Math.min(current, time));
    if (next !== current) active.currentTime = next;
    return;
  }
  active?.cancel();
  const motion = plate.animate([{ transform: scale(axis, 1.18) }, { transform: scale(axis, 1) }], {
    id: 'selection-drag',
    duration: relaxation,
    composite: 'add',
  });
  stretches.set(plate, motion);
  motion.currentTime = time;
}

interface SelectionFlight {
  axis?: Axis;
  plate?: HTMLElement;
  clearance?: number;
  velocity?: number;
  /** Dock commits the new layout width before its marker starts moving. */
  fromSize?: number;
  /** The other plates transition to this CSS width or height while moving. */
  targetSize?: number;
}

/** Reconcile the new CSS transition after the caller writes its destination. */
function retargetStretch(
  indicator: HTMLElement,
  plate: HTMLElement,
  motion: Animation,
  origin: { position: string; dimension: 'width' | 'height'; size: string },
) {
  if (stretches.get(plate) !== motion) return;
  const transitions = indicator.getAnimations();
  const style = indicator.ownerDocument.defaultView?.getComputedStyle(indicator);
  // A compositor can sample a replaced transition at its wall-clock time
  // instead of the visible frame. Preserve both edges across an interruption.
  function resume(property: string, painted: string) {
    const transition = transitions.find(
      (entry) => 'transitionProperty' in entry && entry.transitionProperty === property,
    );
    const effect = transition?.effect as KeyframeEffect | null;
    // Compare live styles, not a serialized translate against a matrix.
    // Rewriting a correct native transition can apply its easing twice in WebKit.
    if (!effect || style?.getPropertyValue(property) === painted) return effect;
    const frames = effect.getKeyframes();
    const first = frames[0];
    if (first && first[property] !== painted) {
      first[property] = painted;
      // A transform read from a CSS transition can already include CSS zoom.
      // Reapplying that endpoint would zoom it twice on the next Dock flight.
      const last = frames.at(-1);
      if (property === 'transform' && last) last.transform = indicator.style.transform || 'none';
      effect.setKeyframes(frames);
    }
    return effect;
  }
  const position = resume(indicator === plate ? 'translate' : 'transform', origin.position);
  const size = indicator === plate && resume(origin.dimension, origin.size);
  const duration = position?.getTiming().duration;
  if (typeof duration !== 'number') return;
  // CSS shortens reversals by each property's progress, not by the slide's.
  if (size && size.getTiming().duration !== duration) size.updateTiming({ duration });
  if (duration !== motion.effect?.getTiming().duration) motion.effect?.updateTiming({ duration });
}

/** Move the marker on its CSS transition and stretch only the selection paint. */
export function setSelectionRebound(
  indicator: HTMLElement,
  travel?: number,
  {
    axis = 'x',
    plate = indicator,
    clearance = 1.5,
    velocity = 0,
    fromSize,
    targetSize,
  }: SelectionFlight = {},
): void {
  const property = '--neoverse-selection-travel-easing';
  const sizeProperty = '--neoverse-selection-size-easing';
  const view = indicator.ownerDocument.defaultView;
  const active = stretches.get(plate);
  if (!view || travel === undefined || (!travel && !active && !fromSize)) {
    stopSelectionStretch(plate);
    indicator.style.removeProperty(property);
    indicator.style.removeProperty(sizeProperty);
    return;
  }

  // The first transition owns position on all four controls. Read its actual
  // duration so custom timing and reduced motion apply to both edges.
  const style = view.getComputedStyle(indicator);
  const duration = cssTimeToMilliseconds(style.transitionDuration.split(',', 1)[0] ?? '');
  if (!(duration > 0)) {
    stopSelectionStretch(plate);
    indicator.style.removeProperty(property);
    indicator.style.removeProperty(sizeProperty);
    return;
  }
  const distance = Math.abs(travel);
  const slope = distance < 1 ? 0 : Math.max(0, Math.min(2.4, (velocity * duration) / travel));
  const dimension = axis === 'x' ? 'width' : 'height';
  const interrupted = active?.id === 'selection-glide';
  const position = interrupted ? style[indicator === plate ? 'translate' : 'transform'] : '';
  const layoutSize = indicator === plate ? style[dimension] : '';
  const previous = fromSize ?? (active ? plate.getBoundingClientRect()[dimension] : 0);
  if (active) stopSelectionStretch(plate);
  const size = plate.getBoundingClientRect()[dimension];
  if (distance < 1) indicator.style.removeProperty(property);
  else indicator.style.setProperty(property, selectionReboundEasing(travel, clearance, slope));
  indicator.style.removeProperty(sizeProperty);
  if (!size || typeof plate.animate !== 'function') return;

  const settlingInPlace = distance < 4;
  const carried = previous ? previous - size : 0;
  if (settlingInPlace && Math.abs(carried) < 0.1) return;

  // Work in painted pixels. The previous stretch counts towards this flight's
  // lead instead of contracting first and then starting another full pull.
  const layout = Number.parseFloat(layoutSize);
  const delta = targetSize && layout > 0 ? size * (targetSize / layout - 1) : 0;
  const limit = Math.min(size, size + delta);
  const pull = Math.min(0.57 * limit, 0.135 * distance);
  const reach = settlingInPlace ? 0 : Math.max(0, pull - Math.max(0, carried));
  const tuck = Math.min(0.09 * limit, 2 * overshoot(distance, clearance));
  const frames: Keyframe[] = [];
  let resize = 'linear(0';
  const shapeSlope = Math.max(1, slope);
  const relaxInPlace = settlingInPlace && !delta;
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    // A stretched drag can already have all the lead it needs. Let it unwind
    // without a second impulse, using the whole relaxation when already on target.
    let p = t;
    if (reach > 0) p = approach(t, shapeSlope);
    else if (!relaxInPlace) p = t * (2 - t);
    // Both the layout change and the leading edge start quadratically in p.
    // A narrow destination cannot pinch the plate before it starts stretching.
    const blend = p * p * (3 - 2 * p);
    if (delta && i > 0 && i < 32) resize += `, ${Math.round(blend * 100000) / 100000}`;
    const base = size + delta * blend;
    const extra = carried * (1 - blend) + reach * pulse(p) - tuck * pulse(t) ** 2;
    frames.push({ transform: scale(axis, 1 + extra / base) });
  }
  if (delta) indicator.style.setProperty(sizeProperty, `${resize}, 1)`);
  const motion = plate.animate(frames, {
    id: 'selection-glide',
    duration: relaxInPlace ? duration * relaxationFraction : duration,
  });
  stretches.set(plate, motion);
  if (!settlingInPlace && interrupted) {
    queueMicrotask(() =>
      retargetStretch(indicator, plate, motion, { position, dimension, size: layoutSize }),
    );
  }
  motion.onfinish = () => {
    if (stretches.get(plate) === motion) stretches.delete(plate);
  };
}
