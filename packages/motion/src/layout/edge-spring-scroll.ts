/** Tune horizontal dragging, exponential coasting and critically damped edge returns */
export interface EdgeSpringScrollOptions {
  /** Distance in CSS pixels before locking the gesture axis (6) */
  readonly dragThreshold?: number;
  /** Initial fraction of excess drag shown at the edge (0.28); zero disables stretch */
  readonly edgeResistance?: number;
  /** Upper bound for edge travel in CSS pixels (52); zero disables stretch */
  readonly edgeMax?: number;
  /** Fraction of velocity retained per 16 ms (0.92); zero disables coasting */
  readonly inertiaFriction?: number;
  /** Angular frequency in inverse milliseconds (0.012) */
  readonly springFrequency?: number;
  /** Interrupt automatic alignment on a primary press in a scrollable region */
  readonly onPress?: () => void;
  /** Dismiss hover feedback once horizontal dragging wins */
  readonly onDragStart?: () => void;
}

interface Drag {
  pointerId: number;
  startX: number;
  startY: number;
  origin: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  horizontal: boolean;
}

const minimumSpeed = 0.02;
const velocityWindow = 45;

/**
 * Drag a native horizontal scroller and return a function that releases the gesture and motion.
 * Put `content` inside a stationary `width: max-content; min-width: 100%; overflow: clip` box
 * inside `scroller`. The box owns the scroll extent; only `content` lends its `translate`.
 * Use `scroll-behavior: auto` and `user-select: none` on the scroller.
 */
export function attachEdgeSpringScroll(
  scroller: HTMLElement,
  content: HTMLElement,
  {
    dragThreshold = 6,
    edgeResistance = 0.28,
    edgeMax = 52,
    inertiaFriction = 0.92,
    springFrequency = 0.012,
    onPress,
    onDragStart,
  }: EdgeSpringScrollOptions = {},
): () => void {
  const owner = scroller.ownerDocument.defaultView;
  if (!owner) return () => undefined;
  const view = owner;
  if (content.parentElement === scroller || content === scroller || !scroller.contains(content)) {
    throw new TypeError('Place the moving content inside a clipped extent inside the scroller.');
  }
  if (
    ![dragThreshold, edgeResistance, edgeMax, inertiaFriction, springFrequency].every(
      Number.isFinite,
    ) ||
    dragThreshold < 0 ||
    edgeResistance < 0 ||
    edgeMax < 0 ||
    inertiaFriction < 0 ||
    inertiaFriction >= 1 ||
    springFrequency <= 0
  ) {
    throw new RangeError('Use nonnegative distances, friction in [0, 1) and a positive frequency.');
  }

  const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
  const decay = -Math.log(inertiaFriction) / 16;
  const touchAction = scroller.style.touchAction;
  const translate = content.style.translate;
  scroller.style.touchAction = 'pan-y pinch-zoom';
  let frame: number | undefined;
  let drag: Drag | undefined;
  let offset = 0;
  let suppressClick = false;
  let rtl = false;

  function place(distance: number) {
    if (offset === distance) return;
    offset = distance;
    content.style.translate = distance ? `${distance}px` : translate;
  }

  function stop() {
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    frame = undefined;
    place(0);
  }

  function spring(start: number, initial: number, velocity: number, now: number) {
    // The linear term must point outwards or the solution can cross zero.
    // Bounding it also keeps the entire trajectory inside the elastic range.
    const sign = Math.sign(initial || velocity);
    const term =
      sign *
      Math.min(
        springFrequency * edgeMax,
        Math.max(0, sign * velocity + springFrequency * Math.abs(initial)),
      );
    const step = (time: number) => {
      const elapsed = Math.max(0, time - start);
      const attenuation = Math.exp(-springFrequency * elapsed);
      const position = (initial + term * elapsed) * attenuation;
      const speed = term * attenuation - springFrequency * position;
      if (Math.abs(position) < 0.2 && Math.abs(speed) < minimumSpeed) {
        frame = undefined;
        place(0);
        return;
      }
      place(position);
      frame = view.requestAnimationFrame(step);
    };
    step(now);
  }

  function coast(start: number, velocity: number) {
    if (!inertiaFriction || Math.abs(velocity) <= minimumSpeed) return;
    const origin = scroller.scrollLeft;
    const duration = Math.log(Math.abs(velocity) / minimumSpeed) / decay;
    const step = (time: number) => {
      const elapsed = Math.min(duration, Math.max(0, time - start));
      // Integrate from release, not the browser's rounded scrollLeft at the last frame.
      const position = origin - (velocity / decay) * Math.expm1(-decay * elapsed);
      const extent = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      const boundary = velocity < 0 ? (rtl ? -extent : 0) : rtl ? 0 : extent;
      if ((position - boundary) * velocity >= 0) {
        scroller.scrollLeft = boundary;
        frame = undefined;
        if (!edgeResistance || !edgeMax) return;
        // Start at the exact impact, including any part of the return missed by a late frame.
        const distance = boundary - origin;
        const impact = start - Math.log1p((-distance * decay) / velocity) / decay;
        spring(impact, 0, -(velocity - distance * decay) * edgeResistance, time);
        return;
      }
      scroller.scrollLeft = position;
      frame = elapsed < duration ? view.requestAnimationFrame(step) : undefined;
    };
    frame = view.requestAnimationFrame(step);
  }

  function release() {
    if (!drag) return;
    view.removeEventListener('pointermove', move, true);
    view.removeEventListener('pointerup', finish, true);
    view.removeEventListener('pointercancel', finish, true);
    view.removeEventListener('blur', cancel);
    const { pointerId } = drag;
    drag = undefined;
    if (scroller.hasPointerCapture(pointerId)) scroller.releasePointerCapture(pointerId);
  }

  function cancel() {
    release();
    stop();
  }

  function press(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    suppressClick = false;
    if (scroller.scrollWidth <= scroller.clientWidth) return;
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    frame = undefined;
    rtl = view.getComputedStyle(scroller).direction === 'rtl';
    // Invert the resistance curve to resume a return without jumping under the pointer.
    const excess = offset ? offset / edgeResistance / (1 - Math.abs(offset) / edgeMax) : 0;
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: scroller.scrollLeft - excess,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      horizontal: false,
    };
    view.addEventListener('pointermove', move, { capture: true, passive: false });
    view.addEventListener('pointerup', finish, true);
    view.addEventListener('pointercancel', finish, true);
    view.addEventListener('blur', cancel);
    onPress?.();
  }

  function move(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const delta = event.clientX - drag.startX;
    const started = !drag.horizontal;
    if (started) {
      const vertical = Math.abs(event.clientY - drag.startY);
      if (Math.max(Math.abs(delta), vertical) < dragThreshold) return;
      if (vertical > Math.abs(delta)) {
        cancel();
        return;
      }
      drag.horizontal = true;
      scroller.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    const elapsed = Math.max(1, event.timeStamp - drag.lastTime);
    const speed = (drag.lastX - event.clientX) / elapsed;
    drag.velocity += (speed - drag.velocity) * -Math.expm1(-elapsed / velocityWindow);
    drag.lastTime = event.timeStamp;
    drag.lastX = event.clientX;
    const range = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    const raw = drag.origin - delta;
    const clamped = rtl ? Math.max(-range, Math.min(0, raw)) : Math.max(0, Math.min(range, raw));
    scroller.scrollLeft = clamped;
    const pull = (clamped - raw) * edgeResistance;
    place(reduced.matches || !edgeMax ? 0 : pull / (1 + Math.abs(pull) / edgeMax));
    if (started) onDragStart?.();
  }

  function finish(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (event.type === 'lostpointercapture' && event.target !== scroller) return;
    const { horizontal, velocity, lastTime } = drag;
    release();
    suppressClick = horizontal;
    if (reduced.matches) return;
    const speed =
      event.type === 'pointerup'
        ? velocity * Math.exp(-Math.max(0, event.timeStamp - lastTime) / velocityWindow)
        : 0;
    if (offset) {
      // Differentiate the resistance curve so release preserves the visible velocity.
      const edgeSpeed = -speed * edgeResistance * (1 - Math.abs(offset) / edgeMax) ** 2;
      spring(event.timeStamp, offset, edgeSpeed, event.timeStamp);
    } else {
      coast(event.timeStamp, speed);
    }
  }

  function click(event: MouseEvent) {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }

  function preventNativeDrag(event: DragEvent) {
    if (drag) event.preventDefault();
  }

  scroller.addEventListener('pointerdown', press);
  scroller.addEventListener('lostpointercapture', finish);
  scroller.addEventListener('dragstart', preventNativeDrag);
  scroller.addEventListener('click', click, true);
  scroller.addEventListener('wheel', cancel, { passive: true });
  scroller.addEventListener('keydown', cancel);
  reduced.addEventListener('change', stop);
  return () => {
    cancel();
    scroller.style.touchAction = touchAction;
    scroller.removeEventListener('pointerdown', press);
    scroller.removeEventListener('lostpointercapture', finish);
    scroller.removeEventListener('dragstart', preventNativeDrag);
    scroller.removeEventListener('click', click, true);
    scroller.removeEventListener('wheel', cancel);
    scroller.removeEventListener('keydown', cancel);
    reduced.removeEventListener('change', stop);
  };
}
