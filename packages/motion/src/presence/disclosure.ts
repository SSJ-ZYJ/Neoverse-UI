import { motionDurations, motionEasings, motionRoles } from '../foundation/motion-tokens.js';
import { prefersReducedMotion } from '../foundation/reduced-motion.js';

/**
 * Height animation for one disclosure region whose content stays mounted.
 *
 * The helper owns the collapsed DOM state as well as the animation: while
 * closing it marks the region inert and aria-hidden immediately, animates the
 * rendered height to zero, then applies `hidden`. Opening removes those guards
 * before measuring the natural height. Interrupted runs continue from the
 * height currently on screen, and inline height/overflow styles are restored
 * when the run settles. Under reduced motion, or without the Web Animations
 * API, the target state is applied immediately.
 */

export interface DisclosureMotionOptions {
  /** `false` applies the target state without animating (initial mount). */
  readonly animate?: boolean;
  /** CSS time for this run; defaults to the `state` role duration. */
  readonly duration?: string;
  /** Easing for this run; defaults to the `state` role easing. */
  readonly easing?: string;
}

export interface DisclosureAnimation {
  /** Settles when the run finishes, is replaced, or is canceled. */
  readonly finished: Promise<void>;
  /** Stop now at the current rendered height; the region stays visible. */
  cancel(): void;
}

interface ActiveDisclosure {
  readonly animation: Animation;
  readonly expanded: boolean;
  readonly handle: DisclosureAnimation;
}

interface InlineSnapshot {
  readonly height: string;
  readonly heightPriority: string;
  readonly overflow: string;
  readonly overflowPriority: string;
}

const active = new WeakMap<HTMLElement, ActiveDisclosure>();
const inlineStates = new WeakMap<HTMLElement, InlineSnapshot>();
const managedCounts = new WeakMap<Element, number>();
const activeDisclosures = new Set<Element>();

/** Internal coordination hook so layout-size observers ignore disclosure-owned attribute mutations. */
export function isDisclosureManaged(element: Element): boolean {
  return (managedCounts.get(element) ?? 0) > 0;
}

/** True when a disclosure animation is currently active or settling inside `container`. */
export function hasActiveDisclosure(container: Element): boolean {
  if (activeDisclosures.size === 0) return false;
  for (const region of activeDisclosures) {
    if (container.contains(region)) return true;
  }
  return false;
}

function holdDisclosureManaged(element: Element): () => void {
  managedCounts.set(element, (managedCounts.get(element) ?? 0) + 1);
  activeDisclosures.add(element);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    queueMicrotask(() => {
      const next = (managedCounts.get(element) ?? 1) - 1;
      if (next <= 0) {
        managedCounts.delete(element);
        activeDisclosures.delete(element);
      } else {
        managedCounts.set(element, next);
      }
    });
  };
}

function settle(element: HTMLElement, expanded: boolean): void {
  const snapshot = inlineStates.get(element);
  if (snapshot !== undefined) {
    inlineStates.delete(element);
    if (snapshot.height === '') element.style.removeProperty('height');
    else element.style.setProperty('height', snapshot.height, snapshot.heightPriority);
    if (snapshot.overflow === '') element.style.removeProperty('overflow');
    else element.style.setProperty('overflow', snapshot.overflow, snapshot.overflowPriority);
  }
  if (expanded) {
    element.hidden = false;
    element.removeAttribute('inert');
    element.removeAttribute('aria-hidden');
    return;
  }
  element.hidden = true;
  element.setAttribute('inert', '');
  element.setAttribute('aria-hidden', 'true');
}

function rememberInline(element: HTMLElement): void {
  if (inlineStates.has(element)) return;
  inlineStates.set(element, {
    height: element.style.getPropertyValue('height'),
    heightPriority: element.style.getPropertyPriority('height'),
    overflow: element.style.getPropertyValue('overflow'),
    overflowPriority: element.style.getPropertyPriority('overflow'),
  });
}

function readTime(value: string): number {
  const trimmed = value.trim();
  const amount = Number.parseFloat(trimmed);
  if (!Number.isFinite(amount) || amount < 0) return 0;
  if (trimmed.endsWith('ms')) return amount;
  if (trimmed.endsWith('s')) return amount * 1000;
  return 0;
}

function resolveTiming(
  element: HTMLElement,
  options: DisclosureMotionOptions,
): { duration: number; easing: string } {
  const style =
    (options.duration === undefined || options.easing === undefined) &&
    typeof getComputedStyle === 'function'
      ? getComputedStyle(element)
      : undefined;
  const durationValue =
    options.duration ??
    style?.getPropertyValue(motionRoles.state.duration) ??
    motionDurations.standard;
  const easingValue =
    options.easing ?? style?.getPropertyValue(motionRoles.state.easing) ?? motionEasings.standard;
  return { duration: readTime(durationValue), easing: easingValue.trim() };
}

function visibleHeight(element: HTMLElement): number {
  // CSS height uses local layout pixels, even inside a scaled specimen.
  return element.offsetHeight;
}

const idle: DisclosureAnimation = {
  finished: Promise.resolve(),
  cancel: () => undefined,
};

/**
 * Animate a mounted disclosure region to its open or closed height.
 *
 * The caller only supplies the region and target state; the helper handles
 * `hidden`, `inert`, `aria-hidden`, natural-height measurement, interruption,
 * and inline style restoration. Call it again with the opposite target while a
 * run is live to continue from the frame currently on screen.
 */
export function animateDisclosure(
  element: HTMLElement,
  expanded: boolean,
  options: DisclosureMotionOptions = {},
): DisclosureAnimation {
  const releaseManaged = holdDisclosureManaged(element);
  let handedOff = false;
  try {
    const previous = active.get(element);
    // Immediate updates do not need a style lookup or rendered-height read.
    if (
      options.animate === false ||
      typeof element.animate !== 'function' ||
      prefersReducedMotion()
    ) {
      if (previous) {
        active.delete(element);
        previous.animation.cancel();
      }
      settle(element, expanded);
      return idle;
    }
    if (previous?.expanded === expanded) return previous.handle;
    const from = previous === undefined ? undefined : visibleHeight(element);
    if (previous !== undefined) {
      active.delete(element);
      previous.animation.cancel();
    }
    const wasHidden = element.hidden;

    if (expanded) {
      element.hidden = false;
      element.removeAttribute('inert');
      element.removeAttribute('aria-hidden');
    } else if (wasHidden) {
      settle(element, false);
      return idle;
    }

    const { duration, easing } = resolveTiming(element, options);
    if (duration <= 0) {
      settle(element, expanded);
      return idle;
    }

    if (expanded) {
      const start = from ?? (wasHidden ? 0 : visibleHeight(element));
      rememberInline(element);
      // Read the natural content before writing any start height.
      // Release a retained height from a canceled run first.
      const snapshot = inlineStates.get(element);
      if (snapshot !== undefined && element.style.getPropertyValue('height') !== snapshot.height) {
        if (snapshot.height === '') element.style.removeProperty('height');
        else element.style.setProperty('height', snapshot.height, snapshot.heightPriority);
      }
      element.style.setProperty('overflow', 'hidden');
      const target = element.scrollHeight;
      if (target <= 0 || Math.abs(target - start) < 0.5) {
        settle(element, true);
        return idle;
      }
      const animation = element.animate([{ height: `${start}px` }, { height: `${target}px` }], {
        duration,
        ...(easing === '' ? {} : { easing }),
        fill: 'both',
      });
      handedOff = true;
      return track(element, animation, true, releaseManaged);
    }

    const current = from ?? visibleHeight(element);
    rememberInline(element);
    element.style.setProperty('overflow', 'hidden');
    element.setAttribute('inert', '');
    element.setAttribute('aria-hidden', 'true');
    if (current <= 0) {
      settle(element, false);
      return idle;
    }
    const animation = element.animate([{ height: `${current}px` }, { height: '0px' }], {
      duration,
      ...(easing === '' ? {} : { easing }),
      fill: 'both',
    });
    handedOff = true;
    return track(element, animation, false, releaseManaged);
  } finally {
    if (!handedOff) releaseManaged();
  }
}

function track(
  element: HTMLElement,
  animation: Animation,
  expanded: boolean,
  releaseManaged: () => void,
): DisclosureAnimation {
  const finished = animation.finished.then(
    () => {
      if (active.get(element) === record) {
        active.delete(element);
        settle(element, expanded);
        // Release the fill; the settled inline styles already match the final frame.
        animation.cancel();
      }
      releaseManaged();
    },
    () => {
      releaseManaged();
    },
  );
  const handle: DisclosureAnimation = {
    finished,
    cancel() {
      if (active.get(element) !== record) return;
      const current = visibleHeight(element);
      active.delete(element);
      // Pin the visible frame before releasing the animation fill.
      element.style.setProperty('height', `${current}px`);
      animation.cancel();
      releaseManaged();
    },
  };
  const record: ActiveDisclosure = { animation, expanded, handle };
  active.set(element, record);
  return handle;
}
