import type { MotionDistance } from '../foundation/motion-tokens.js';
import { prefersReducedMotion } from '../foundation/reduced-motion.js';
import { resolveMotionDuration } from '../layout/motion-track.js';
import { type PresenceVariant, presenceDataAttribute } from './presence.js';
import {
  createRevealObserver,
  finishRevealTransitions,
  motionStaticAttribute,
  scrollRevealAttribute,
  scrollRevealDistanceAttribute,
  scrollRevealFadeAttribute,
} from './scroll-reveal.js';

export type MotionStaggerTrigger = 'mount' | 'visible';

export interface MotionStaggerOptions {
  /** Shared presence preset applied to each child. Defaults to `'rise'`. */
  readonly variant?: PresenceVariant | undefined;
  /** Per-item delay increment in milliseconds. Defaults to `40`. */
  readonly step?: number | undefined;
  /** Maximum index that increases delay so long lists settle promptly. Defaults to `12`. */
  readonly max?: number | undefined;
  /** Base delay offset in milliseconds before the first item. Defaults to `0`. */
  readonly delay?: number | undefined;
  /** Whether items animate opacity from 0 to 1. Defaults to `true`. */
  readonly fade?: boolean | undefined;
  /** Optional travel distance token (`'near' | 'mid' | 'far'`). */
  readonly distance?: MotionDistance | undefined;
  /** Play immediately on mount (`'mount'`) or when the group enters view (`'visible'`). */
  readonly trigger?: MotionStaggerTrigger | undefined;
  /** For `trigger: 'visible'`, play once (`true`) or replay on re-entry (`false`). Defaults to `true`. */
  readonly once?: boolean | undefined;
  /** IntersectionObserver threshold for `trigger: 'visible'`. Defaults to `0.15`. */
  readonly threshold?: number | undefined;
  /** IntersectionObserver rootMargin for `trigger: 'visible'`. Defaults to `'0px'`. */
  readonly rootMargin?: string | undefined;
  /** Explicit scroll root for `trigger: 'visible'`. */
  readonly root?: Element | Document | null | undefined;
  /** Disable stagger choreography and leave items immediately visible. */
  readonly disabled?: boolean | undefined;
  /** Optional selector matching direct children to stagger. */
  readonly itemSelector?: string | undefined;
}

export interface MotionStaggerHandle {
  /** Sync newly added or reordered children without re-hiding already visible items. */
  refresh(): void;
  /** Replay the full stagger wave from the beginning. */
  replay(): void;
  /** Disconnect observers, cancel timers, and clean up item attributes. */
  dispose(): void;
}

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

const idleHandle: MotionStaggerHandle = {
  refresh: () => undefined,
  replay: () => undefined,
  dispose: () => undefined,
};

function clampNonNegative(value: number | undefined, fallback: number): number {
  if (value === undefined || !Number.isFinite(value) || value < 0) return fallback;
  return Math.round(value);
}

/**
 * Coordinate sequential entrance delays across a container's children using the
 * shared presence engine and CSS reveal contract.
 */
export function applyMotionStagger(
  container: HTMLElement,
  options: MotionStaggerOptions = {},
): MotionStaggerHandle {
  const win = container.ownerDocument?.defaultView;
  if (!win || options.disabled) return idleHandle;

  const variant = options.variant ?? 'rise';
  const step = clampNonNegative(options.step, 40);
  const max = clampNonNegative(options.max, 12);
  const baseDelay = clampNonNegative(options.delay, 0);
  const fade = options.fade ?? true;
  const trigger = options.trigger ?? 'mount';
  const once = options.once ?? true;

  let disposed = false;
  let revealed = false;
  let frameId: number | undefined;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  let observer: IntersectionObserver | undefined;
  const managed = new Set<HTMLElement>();

  const collectItems = (): HTMLElement[] => {
    const items: HTMLElement[] = [];
    for (const child of container.children) {
      if (!(child instanceof win.HTMLElement)) continue;
      if (child.hasAttribute(motionStaticAttribute)) continue;
      if (options.itemSelector && !child.matches(options.itemSelector)) continue;
      items.push(child);
    }
    return items;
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

  const configureItem = (item: HTMLElement, index: number): number => {
    managed.add(item);
    item.setAttribute(presenceDataAttribute, variant);
    if (!fade) item.setAttribute(scrollRevealFadeAttribute, 'false');
    else item.removeAttribute(scrollRevealFadeAttribute);
    if (options.distance) item.setAttribute(scrollRevealDistanceAttribute, options.distance);
    else item.removeAttribute(scrollRevealDistanceAttribute);
    const delay = baseDelay + Math.min(index, max) * step;
    if (delay > 0) item.style.setProperty('--neoverse-motion-enter-delay', `${delay}ms`);
    else item.style.removeProperty('--neoverse-motion-enter-delay');
    return delay;
  };

  const settleAll = (items = collectItems()): void => {
    clearScheduled();
    revealed = true;
    for (const item of items) {
      item.setAttribute(scrollRevealAttribute, 'visible');
    }
  };

  const enterWave = (items = collectItems()): void => {
    if (disposed) return;
    if (once) observer?.disconnect();
    clearScheduled();
    if (prefersReducedMotion()) {
      settleAll(items);
      return;
    }
    let maxDelay = 0;
    items.forEach((item, index) => {
      const delay = configureItem(item, index);
      if (delay > maxDelay) maxDelay = delay;
      item.setAttribute(scrollRevealAttribute, 'entering');
    });
    revealed = true;
    const duration =
      resolveMotionDuration('--neoverse-motion-enter-duration', container) ||
      resolveMotionDuration(
        '--neoverse-motion-enter-duration',
        container.ownerDocument.documentElement,
      );
    // The first item inherits the container's delay unless it has a positive base delay.
    if (baseDelay === 0 && items.length > 0) {
      const inherited = resolveMotionDuration('--neoverse-motion-enter-delay', container);
      maxDelay = Math.max(maxDelay, inherited);
    }
    const total = duration + maxDelay;
    if (total <= 1) {
      settleAll(items);
      return;
    }
    settleTimer = setTimeout(() => {
      if (!disposed) settleAll(items);
    }, total + 80);
  };

  const primePending = (items = collectItems()): void => {
    if (prefersReducedMotion() || container.contains(container.ownerDocument.activeElement)) {
      if (once) observer?.disconnect();
      items.forEach(configureItem);
      settleAll(items);
      return;
    }
    clearScheduled();
    revealed = false;
    items.forEach((item, index) => {
      configureItem(item, index);
      item.setAttribute(scrollRevealAttribute, 'pending');
    });
  };

  const scheduleEnter = (items?: HTMLElement[]): void => {
    if (disposed || revealed || frameId !== undefined) return;
    if (win.requestAnimationFrame) {
      frameId = win.requestAnimationFrame(() => {
        frameId = undefined;
        enterWave(items);
      });
    } else {
      enterWave(items);
    }
  };

  const onFocusIn = (): void => {
    if (disposed || (revealed && settleTimer === undefined)) return;
    if (once) observer?.disconnect();
    const items = collectItems();
    if (revealed) items.forEach(finishRevealTransitions);
    settleAll(items);
  };

  const reducedMedia = win.matchMedia?.(reducedMotionQuery);
  const onReducedChange = (): void => {
    if (disposed || !reducedMedia?.matches) return;
    settleAll();
    observer?.disconnect();
  };

  container.addEventListener('focusin', onFocusIn);
  reducedMedia?.addEventListener?.('change', onReducedChange);

  const initialItems = collectItems();
  if (prefersReducedMotion()) {
    for (const [index, item] of initialItems.entries()) configureItem(item, index);
    settleAll(initialItems);
  } else if (trigger === 'visible') {
    observer = createRevealObserver(container, options, (position) => {
      if (disposed || reducedMedia?.matches) return;
      if (position === 'ready') scheduleEnter();
      else if (!revealed) clearScheduled();
      else if (!once && position === 'outside') primePending();
    });
    if (observer) {
      observer.observe(container);
      primePending(initialItems);
    } else {
      for (const [index, item] of initialItems.entries()) configureItem(item, index);
      settleAll(initialItems);
    }
  } else {
    primePending(initialItems);
    scheduleEnter(initialItems);
  }

  return {
    refresh() {
      if (disposed) return;
      const items = collectItems();
      items.forEach((item, index) => {
        const wasManaged = managed.has(item);
        configureItem(item, index);
        if (!wasManaged) {
          if (revealed || prefersReducedMotion()) {
            item.setAttribute(scrollRevealAttribute, 'visible');
          } else {
            item.setAttribute(scrollRevealAttribute, 'pending');
          }
        }
      });
    },
    replay() {
      if (disposed) return;
      const items = collectItems();
      primePending(items);
      scheduleEnter(items);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      clearScheduled();
      observer?.disconnect();
      observer = undefined;
      container.removeEventListener('focusin', onFocusIn);
      reducedMedia?.removeEventListener?.('change', onReducedChange);
      for (const item of managed) {
        item.removeAttribute(scrollRevealAttribute);
        item.removeAttribute(scrollRevealFadeAttribute);
        item.removeAttribute(scrollRevealDistanceAttribute);
        item.style.removeProperty('--neoverse-motion-enter-delay');
      }
      managed.clear();
    },
  };
}
