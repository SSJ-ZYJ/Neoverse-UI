import type { MotionDistance } from '../foundation/motion-tokens.js';
import { prefersReducedMotion } from '../foundation/reduced-motion.js';
import { resolveMotionDuration } from '../layout/motion-track.js';
import { type PresenceVariant, presenceDataAttribute } from './presence.js';

export const scrollRevealAttribute = 'data-neoverse-reveal';
export const scrollRevealFadeAttribute = 'data-neoverse-reveal-fade';
export const scrollRevealDistanceAttribute = 'data-neoverse-reveal-distance';
export const scrollRootAttribute = 'data-neoverse-scroll-root';
export const motionStaticAttribute = 'data-neoverse-motion-static';

export type ScrollRevealState = 'pending' | 'entering' | 'visible';

export interface ScrollRevealOptions {
  /** Shared presence preset controlling the reveal trajectory. Defaults to `'rise'`. */
  readonly variant?: PresenceVariant | undefined;
  /** Whether opacity animates from 0 to 1. Set `false` for transform-only reveals. Defaults to `true`. */
  readonly fade?: boolean | undefined;
  /** Optional travel distance token (`'near' | 'mid' | 'far'`). */
  readonly distance?: MotionDistance | undefined;
  /** IntersectionObserver threshold in `[0, 1]`. Defaults to `0.15`. */
  readonly threshold?: number | undefined;
  /** IntersectionObserver root margin. Defaults to `'0px'`. */
  readonly rootMargin?: string | undefined;
  /** Explicit scroll container; defaults to nearest `[data-neoverse-scroll-root]` or viewport. */
  readonly root?: Element | Document | null | undefined;
  /** Play only on first intersection (`true`) or replay on each re-entry (`false`). Defaults to `true`. */
  readonly once?: boolean | undefined;
  /** Additional enter delay in milliseconds. Defaults to `0`. */
  readonly delay?: number | undefined;
  /** Disable reveal choreography and keep content immediately visible. Defaults to `false`. */
  readonly disabled?: boolean | undefined;
  /** Optional state observer called whenever the reveal transitions between states. */
  readonly onStateChange?: ((state: ScrollRevealState) => void) | undefined;
}

export interface ScrollRevealHandle {
  /** Reveal immediately without waiting for intersection. */
  reveal(): void;
  /** Return to the pending state when enabled and motion is allowed. */
  reset(): void;
  /** Disconnect observers, cancel timers, and restore element state. */
  dispose(): void;
}

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

const idleHandle: ScrollRevealHandle = {
  reveal: () => undefined,
  reset: () => undefined,
  dispose: () => undefined,
};

function clampThreshold(threshold: number | undefined): number {
  if (threshold === undefined || !Number.isFinite(threshold)) return 0.15;
  return Math.min(1, Math.max(0, threshold));
}

function clampDelay(delay: number | undefined): number {
  if (delay === undefined || !Number.isFinite(delay) || delay <= 0) return 0;
  return Math.round(delay);
}

export function resolveScrollRoot(
  element: Element,
  explicit?: Element | Document | null,
): Element | Document | null {
  if (explicit !== undefined) return explicit;
  return element.closest?.(`[${scrollRootAttribute}]`) ?? null;
}

/**
 * Progressive-enhancement scroll reveal built on the shared presence presets.
 *
 * Elements stay visible in SSR and without JavaScript. On the client, this
 * helper observes intersection against the viewport or nearest scroll root,
 * reveals immediately if a descendant receives keyboard focus or reduced motion
 * is active, and clears transitional styles on settle so Aurora Glass surfaces
 * keep uninterrupted backdrop sampling.
 */
export function attachScrollReveal(
  element: HTMLElement,
  options: ScrollRevealOptions = {},
): ScrollRevealHandle {
  const win = element.ownerDocument?.defaultView;
  if (!win || options.disabled || element.hasAttribute(motionStaticAttribute)) {
    element.setAttribute(scrollRevealAttribute, 'visible');
    options.onStateChange?.('visible');
    return idleHandle;
  }

  const variant = options.variant ?? 'rise';
  const fade = options.fade ?? true;
  const once = options.once ?? true;
  const threshold = clampThreshold(options.threshold);
  const rootMargin = options.rootMargin ?? '0px';
  const delay = clampDelay(options.delay);
  const previousDelay = element.style.getPropertyValue('--neoverse-motion-enter-delay');
  const previousDelayPriority = element.style.getPropertyPriority('--neoverse-motion-enter-delay');

  element.setAttribute(presenceDataAttribute, variant);
  if (!fade) element.setAttribute(scrollRevealFadeAttribute, 'false');
  else element.removeAttribute(scrollRevealFadeAttribute);
  if (options.distance) element.setAttribute(scrollRevealDistanceAttribute, options.distance);
  else element.removeAttribute(scrollRevealDistanceAttribute);
  if (delay > 0) element.style.setProperty('--neoverse-motion-enter-delay', `${delay}ms`);

  let state: ScrollRevealState = 'visible';
  let disposed = false;
  let frameId: number | undefined;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  let observer: IntersectionObserver | undefined;

  const setState = (next: ScrollRevealState): void => {
    if (state === next && element.getAttribute(scrollRevealAttribute) === next) return;
    state = next;
    element.setAttribute(scrollRevealAttribute, next);
    options.onStateChange?.(next);
  };

  const clearScheduled = (): void => {
    if (frameId !== undefined) {
      win.cancelAnimationFrame?.(frameId);
      frameId = undefined;
    }
    if (settleTimer !== undefined) {
      clearTimeout(settleTimer);
      settleTimer = undefined;
    }
  };

  const settleVisible = (): void => {
    clearScheduled();
    setState('visible');
  };

  const onTransitionEnd = (event: TransitionEvent): void => {
    if (disposed || state !== 'entering' || event.target !== element) return;
    settleVisible();
  };

  const startEnter = (): void => {
    if (disposed) return;
    clearScheduled();
    if (prefersReducedMotion()) {
      settleVisible();
      return;
    }
    if (state === 'visible') return;
    setState('entering');
    const duration =
      resolveMotionDuration('--neoverse-motion-enter-duration', element) ||
      resolveMotionDuration(
        '--neoverse-motion-enter-duration',
        element.ownerDocument.documentElement,
      );
    const total = Math.max(duration, 0) + delay;
    if (total <= 1) {
      settleVisible();
      return;
    }
    settleTimer = setTimeout(() => {
      if (!disposed && state === 'entering') settleVisible();
    }, total + 60);
  };

  const setPending = (): void => {
    if (disposed) return;
    clearScheduled();
    if (prefersReducedMotion()) {
      settleVisible();
      return;
    }
    setState('pending');
  };

  const onFocusIn = (): void => {
    if (disposed || state !== 'pending') return;
    startEnter();
    if (once) observer?.disconnect();
  };

  const reducedMedia = win.matchMedia?.(reducedMotionQuery);
  const onReducedChange = (): void => {
    if (disposed || !reducedMedia?.matches) return;
    settleVisible();
    observer?.disconnect();
  };

  element.addEventListener('transitionend', onTransitionEnd);
  element.addEventListener('focusin', onFocusIn);
  reducedMedia?.addEventListener?.('change', onReducedChange);

  const ObserverCtor = win.IntersectionObserver ?? globalThis.IntersectionObserver;
  if (prefersReducedMotion() || typeof ObserverCtor !== 'function') {
    settleVisible();
  } else {
    setPending();
    const root = resolveScrollRoot(element, options.root);
    observer = new ObserverCtor(
      (entries) => {
        if (disposed) return;
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.isIntersecting) {
          // Ensure at least one paint with pending styles before transitioning.
          if (state === 'pending') {
            frameId = win.requestAnimationFrame
              ? win.requestAnimationFrame(() => {
                  frameId = undefined;
                  startEnter();
                })
              : undefined;
            if (frameId === undefined) startEnter();
          }
          if (once) observer?.disconnect();
        } else if (!once && state !== 'pending') {
          setPending();
        }
      },
      { root, rootMargin, threshold },
    );
    observer.observe(element);
  }

  return {
    reveal() {
      if (disposed) return;
      startEnter();
      if (once) observer?.disconnect();
    },
    reset() {
      if (disposed) return;
      if (prefersReducedMotion()) {
        settleVisible();
        return;
      }
      setPending();
      if (observer) {
        observer.unobserve(element);
        observer.observe(element);
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      clearScheduled();
      observer?.disconnect();
      observer = undefined;
      element.removeEventListener('transitionend', onTransitionEnd);
      element.removeEventListener('focusin', onFocusIn);
      reducedMedia?.removeEventListener?.('change', onReducedChange);
      element.removeAttribute(scrollRevealAttribute);
      element.removeAttribute(scrollRevealFadeAttribute);
      element.removeAttribute(scrollRevealDistanceAttribute);
      if (delay > 0) {
        if (previousDelay === '') element.style.removeProperty('--neoverse-motion-enter-delay');
        else
          element.style.setProperty(
            '--neoverse-motion-enter-delay',
            previousDelay,
            previousDelayPriority,
          );
      }
    },
  };
}
