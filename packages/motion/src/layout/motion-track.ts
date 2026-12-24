/**
 * Reusable WAAPI track-travel and token-resolution helpers for Motion previews
 * and linear displacement choreography.
 *
 * Consumers pass duration, easing, or distance tokens (literal values, CSS
 * custom-property names, or `var(...)` expressions) and receive real pixel
 * travel driven by the Web Animations API, with clean cancellation and
 * `prefers-reduced-motion` support.
 */

import { cssTimeToMilliseconds } from '../foundation/css-time.js';
import { motionRoles } from '../foundation/motion-tokens.js';
import { prefersReducedMotion } from '../foundation/reduced-motion.js';

export interface MotionTrackOptions {
  /** Travel distance: `'full'` spans the track minus the element width; a number is px; a string may be a length or CSS custom property. */
  readonly distance?: 'full' | number | string;
  /** Optional bounding track used when `distance === 'full'` or to clamp explicit distances. Defaults to `element.parentElement`. */
  readonly track?: HTMLElement | null;
  /** Duration in ms, CSS time string (`'240ms'`, `'0.4s'`), or CSS custom property name / `var(...)`. */
  readonly duration?: number | string;
  /** CSS timing function or CSS custom property name / `var(...)`. */
  readonly easing?: string;
  /** Fraction of full track travel to target (e.g. `0.84` to leave overshoot room for spring curves). Defaults to `1`. */
  readonly travelRatio?: number;
  /** Skip animation under `prefers-reduced-motion: reduce` while still committing the final transform. Defaults to `true`. */
  readonly respectReducedMotion?: boolean;
  /** Optional frame hook receiving linear progress `t` in `[0, 1]` and eased progress `eased` for synchronized curve indicators. */
  readonly onFrame?: (progress: { readonly t: number; readonly eased: number }) => void;
}

export interface MotionTrackAnimation {
  readonly animation: Animation | null;
  readonly travelPx: number;
  readonly durationMs: number;
  readonly easing: string;
  readonly finished: Promise<void>;
  cancel(): void;
}

const activeTrackRuns = new WeakMap<HTMLElement, () => void>();

function computedStyleOf(element: Element | null | undefined): CSSStyleDeclaration | undefined {
  if (!element || typeof getComputedStyle !== 'function') return undefined;
  return getComputedStyle(element);
}

function unwrapVarName(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith('--')) return trimmed;
  const match = /^var\(\s*(--[^,\s)]+)(?:\s*,\s*([^)]+))?\s*\)$/.exec(trimmed);
  return match?.[1] ?? null;
}

function resolveCssValue(raw: string, host?: Element | null, depth = 0): string {
  const trimmed = raw.trim();
  if (!trimmed || depth > 8) return trimmed;

  const target = host ?? (typeof document !== 'undefined' ? document.documentElement : null);
  const style = computedStyleOf(target);
  const varName = unwrapVarName(trimmed);
  if (varName) {
    const resolved = style?.getPropertyValue(varName).trim();
    if (resolved) return resolveCssValue(resolved, target, depth + 1);
    const fallback = /^var\(\s*--[^,\s)]+\s*,\s*([^)]+)\s*\)$/.exec(trimmed)?.[1]?.trim();
    return fallback ? resolveCssValue(fallback, target, depth + 1) : '';
  }

  return trimmed;
}

/** Resolve a numeric ms value, CSS time string, or CSS custom property into milliseconds. */
export function resolveMotionDuration(
  value: number | string = motionRoles.state.duration,
  host?: Element | null,
): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }
  const resolved = resolveCssValue(value, host);
  // Unlike a CSS token, the track API also accepts unitless milliseconds.
  const amount = /s$/i.test(resolved) ? cssTimeToMilliseconds(resolved) : Number(resolved);
  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
}

/** Resolve a CSS timing function string or CSS custom property into an easing string. */
export function resolveMotionEasing(
  value: string = motionRoles.state.easing,
  host?: Element | null,
): string {
  const resolved = resolveCssValue(value, host);
  return resolved || 'linear';
}

/** Resolve a numeric px value, CSS length (`px` / `rem`), or CSS custom property into CSS pixels. */
export function resolveMotionDistance(value: number | string, host?: Element | null): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  const resolved = resolveCssValue(value, host);
  const amount = Number.parseFloat(resolved);
  if (!Number.isFinite(amount)) return 0;
  if (resolved.endsWith('rem')) {
    const rootStyle = computedStyleOf(
      typeof document !== 'undefined' ? document.documentElement : null,
    );
    const rootSize = Number.parseFloat(rootStyle?.fontSize ?? '') || 16;
    return amount * rootSize;
  }
  if (resolved.endsWith('em')) {
    const hostStyle = computedStyleOf(host);
    const hostSize = Number.parseFloat(hostStyle?.fontSize ?? '') || 16;
    return amount * hostSize;
  }
  return amount;
}

function cubicBezierAxis(t: number, p1: number, p2: number): number {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

function cubicBezierSlope(t: number, p1: number, p2: number): number {
  const u = 1 - t;
  return 3 * u * u * p1 + 6 * u * t * (p2 - p1) + 3 * t * t * (1 - p2);
}

/** Sample a CSS `cubic-bezier(x1, y1, x2, y2)` or `'linear'` curve at progress `t` in `[0, 1]`. */
export function sampleCubicBezier(easing: string, progress: number): number {
  const clamped = Math.min(1, Math.max(0, progress));
  if (clamped === 0 || clamped === 1) return clamped;

  const match =
    /cubic-bezier\(\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*\)/.exec(easing);
  if (!match) return clamped;

  const x1 = Number(match[1]);
  const y1 = Number(match[2]);
  const x2 = Number(match[3]);
  const y2 = Number(match[4]);

  let guess = clamped;
  for (let index = 0; index < 8; index += 1) {
    const error = cubicBezierAxis(guess, x1, x2) - clamped;
    if (Math.abs(error) < 1e-5) break;
    const slope = cubicBezierSlope(guess, x1, x2);
    if (Math.abs(slope) < 1e-6) break;
    guess = Math.min(1, Math.max(0, guess - error / slope));
  }

  return cubicBezierAxis(guess, y1, y2);
}

function measureTrackCapacity(element: HTMLElement, track: HTMLElement | null): number {
  if (!track) return 0;
  const trackWidth = track.clientWidth || track.getBoundingClientRect().width;
  const elementWidth = element.offsetWidth || element.getBoundingClientRect().width;
  return Math.max(0, trackWidth - elementWidth);
}

/**
 * Animate an element horizontally along a track using the Web Animations API.
 *
 * Cancels any active track run on the same element so repeated clicks or group
 * replays always start cleanly from `0px`.
 */
export function animateMotionTrack(
  element: HTMLElement,
  options: MotionTrackOptions = {},
): MotionTrackAnimation {
  activeTrackRuns.get(element)?.();

  const {
    distance = 'full',
    track = element.parentElement,
    duration = motionRoles.state.duration,
    easing = motionRoles.state.easing,
    travelRatio = 1,
    respectReducedMotion = true,
    onFrame,
  } = options;

  const durationMs = resolveMotionDuration(duration, element);
  const resolvedEasing = resolveMotionEasing(easing, element);
  const capacity = measureTrackCapacity(element, track);
  const ratio = Number.isFinite(travelRatio) ? Math.min(1, Math.max(0, travelRatio)) : 1;

  const rawTravel =
    distance === 'full' ? capacity * ratio : resolveMotionDistance(distance, element);
  const travelPx =
    distance === 'full' ? rawTravel : capacity > 0 ? Math.min(rawTravel, capacity) : rawTravel;

  const commitFinal = () => {
    element.style.transform = `translateX(${travelPx}px)`;
    onFrame?.({ t: 1, eased: 1 });
  };

  if (
    (respectReducedMotion && prefersReducedMotion()) ||
    durationMs <= 0 ||
    typeof element.animate !== 'function'
  ) {
    commitFinal();
    return {
      animation: null,
      travelPx,
      durationMs,
      easing: resolvedEasing,
      finished: Promise.resolve(),
      cancel() {
        activeTrackRuns.delete(element);
      },
    };
  }

  element.style.transform = 'translateX(0px)';
  onFrame?.({ t: 0, eased: 0 });

  const animation = element.animate(
    [{ transform: 'translateX(0px)' }, { transform: `translateX(${travelPx}px)` }],
    {
      duration: durationMs,
      easing: resolvedEasing,
      fill: 'forwards',
    },
  );

  let frameId = 0;
  let canceled = false;

  const stopFrameLoop = () => {
    if (frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  };

  const cleanup = () => {
    canceled = true;
    stopFrameLoop();
    animation.cancel();
    if (activeTrackRuns.get(element) === cleanup) {
      activeTrackRuns.delete(element);
    }
  };

  activeTrackRuns.set(element, cleanup);

  if (onFrame && typeof requestAnimationFrame === 'function') {
    const tick = () => {
      if (canceled) return;
      const current = typeof animation.currentTime === 'number' ? animation.currentTime : 0;
      const t = Math.min(1, Math.max(0, current / durationMs));
      onFrame({ t, eased: sampleCubicBezier(resolvedEasing, t) });
      if (t < 1 && animation.playState === 'running') {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
  }

  const finished = animation.finished
    .then(() => {
      stopFrameLoop();
      if (!canceled) {
        element.style.transform = `translateX(${travelPx}px)`;
        onFrame?.({ t: 1, eased: 1 });
        animation.cancel();
      }
      if (activeTrackRuns.get(element) === cleanup) {
        activeTrackRuns.delete(element);
      }
    })
    .catch(() => {
      stopFrameLoop();
      if (activeTrackRuns.get(element) === cleanup) {
        activeTrackRuns.delete(element);
      }
    });

  return {
    animation,
    travelPx,
    durationMs,
    easing: resolvedEasing,
    finished,
    cancel: cleanup,
  };
}
