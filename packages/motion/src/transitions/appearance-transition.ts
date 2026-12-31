import { cssTimeToMilliseconds } from '../foundation/css-time.js';
import { createAppearanceCutout } from './appearance-cutout.js';
import { captureLocaleLayout, stopLocaleLayout } from './locale-layout.js';
import type { PageTransitionOrigin } from './page-transition-fallback.js';

/** Select the document transition used for an appearance change */
export type AppearanceTransitionKind = 'theme-reveal' | 'theme-fade' | 'locale' | 'material-fade';

/** Configure an appearance change without owning theme or locale state */
export interface AppearanceTransitionOptions {
  readonly kind: AppearanceTransitionKind;
  /** Reveal from a trigger's center or a viewport point in CSS pixels (`clientX`, `clientY`) */
  readonly origin?: PageTransitionOrigin | undefined;
  /** Default to the trigger element's document, or the current document for a point */
  readonly document?: Document;
  /** Force name suppression, or opt out when neither state has named descendants. */
  readonly hasNamedElements?: boolean;
  /** Identify the displayed and requested palettes to reverse a theme transition in place. */
  readonly theme?: {
    readonly current: () => string;
    readonly next: string;
  };
}

type Update = () => void | Promise<void>;

interface AppearanceRequest {
  readonly palette?: string | undefined;
  readonly origin?: Element | undefined;
  readonly update: Update;
  committed?: Promise<void>;
}

interface AppearanceRun {
  stop(): void;
  retarget?(request: AppearanceRequest): Promise<void> | undefined;
}

function commitPaletteOnce(document: Document, update: Update): void | Promise<void> {
  const running = new Set(document.getAnimations());
  const finishPaint = () => {
    for (const animation of document.getAnimations()) {
      if (!('transitionProperty' in animation) || running.has(animation)) continue;
      const property = animation.transitionProperty;
      if (typeof property !== 'string') continue;
      if (
        property === 'color' ||
        property.endsWith('-color') ||
        property === 'box-shadow' ||
        property === 'text-shadow' ||
        property === 'fill' ||
        property === 'stroke'
      ) {
        // A second local fade replays the old tint under the snapshot and
        // forces repeated page paints even when only the thumb should move.
        animation.finish();
      }
    }
  };
  const updated = update();
  if (updated) return updated.then(finishPaint);
  finishPaint();
}

function commitRequest(request: AppearanceRequest, paletteDocument?: Document): Promise<void> {
  if (request.committed === undefined) {
    try {
      request.committed = Promise.resolve(
        paletteDocument ? commitPaletteOnce(paletteDocument, request.update) : request.update(),
      );
    } catch (error) {
      request.committed = Promise.reject(error);
    }
  }
  return request.committed;
}

const active = new WeakMap<Document, AppearanceRun>();
const ignoreCancellation = () => undefined;
const outgoingPseudo = '::view-transition-old(root)';
export const appearanceSnapshotAttribute = 'data-neoverse-theme-view-transitioning';
/**
 * Attribute set on `<html>` while a View Transition owns the page appearance.
 * Live motion inside the page is invisible until the reveal, so unrelated
 * components can commit geometry instead of animating it.
 */
export const appearanceMotionAttribute = 'data-neoverse-appearance-motion';
export const pendingThumbAttribute = 'data-neoverse-appearance-pending';
const liveAttribute = 'data-neoverse-appearance-live';
const localePendingAttribute = 'data-neoverse-locale-pending';
const tokenFadeAttribute = 'data-neoverse-theme-transitioning';
const retreatTime = '--neoverse-appearance-retreat';
const revealCenter = '--neoverse-appearance-reveal-center';
const revealRadius = '--neoverse-appearance-reveal-radius';

function revealPoint(origin: PageTransitionOrigin | undefined, view: Window) {
  if (!origin) return;
  if ('getBoundingClientRect' in origin) {
    if (!origin.isConnected) return;
    const box = origin.getBoundingClientRect();
    if (!box.width || !box.height || box.right <= 0 || box.bottom <= 0) return;
    if (box.left >= view.innerWidth || box.top >= view.innerHeight) return;
    const { visibility } = view.getComputedStyle(origin);
    if (visibility === 'hidden' || visibility === 'collapse') return;
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }
  const { x, y } = origin;
  if (x >= 0 && x <= view.innerWidth && y >= 0 && y <= view.innerHeight) return { x, y };
}

/** End the current transition without dropping its pending update */
export function stopAppearanceTransition(document: Document): void {
  active.get(document)?.stop();
  stopLocaleLayout(document);
}

/** Apply an appearance update once, and animate it when the document supports motion */
export async function animateAppearanceChange(
  update: Update,
  options: AppearanceTransitionOptions,
): Promise<void> {
  const { origin } = options;
  const trigger = origin && 'getBoundingClientRect' in origin ? origin : undefined;
  const document = options.document ?? trigger?.ownerDocument ?? globalThis.document;
  if (document === undefined) return update();

  const owner = document.defaultView;
  const reduced = owner?.matchMedia('(prefers-reduced-motion: reduce)');
  const previous = active.get(document);
  const theme =
    options.kind === 'theme-reveal' || options.kind === 'theme-fade' ? options.theme : undefined;
  let request: AppearanceRequest = { palette: theme?.next, origin: trigger, update };
  if (theme && !reduced?.matches) {
    const continued = previous?.retarget?.(request);
    if (continued) return continued;
  }
  previous?.stop();
  if (!owner || !reduced || reduced.matches) {
    stopLocaleLayout(document);
    return update();
  }
  const view = owner;

  const outgoingPalette = theme?.current();
  if (theme && outgoingPalette === theme.next) return update();

  const root = document.documentElement;
  let { kind } = options;
  let layoutFinished: Promise<void> | undefined;
  if (kind === 'locale') {
    request = {
      async update() {
        const layout = captureLocaleLayout(document, view, reduced);
        try {
          await update();
          // View Transitions must resume painting before the live layout settles.
          layoutFinished = layout?.play();
        } catch (error) {
          layout?.cancel();
          throw error;
        }
      },
    };
  }
  const originControl = theme
    ? (trigger?.closest<HTMLElement>('.ui-segmented-control') ?? undefined)
    : undefined;
  const liveControl = originControl?.hasAttribute('data-neoverse-appearance-chrome')
    ? originControl
    : undefined;
  if (typeof document.startViewTransition !== 'function') {
    if (kind === 'locale') {
      await request.update();
      return layoutFinished;
    }
    if (kind === 'material-fade') return update();

    // Without snapshots, interpolating inherited colors restyles the entire
    // page on each thumb frame. Paint the palette once for a live switch.
    let duration = 0;
    if (liveControl) liveControl.setAttribute(pendingThumbAttribute, '');
    else {
      root.setAttribute(tokenFadeAttribute, '');
      duration = cssTimeToMilliseconds(view.getComputedStyle(root).transitionDuration);
    }
    let timer: number | undefined;
    const stop = () => {
      if (active.get(document) !== run) return;
      active.delete(document);
      if (liveControl) liveControl.removeAttribute(pendingThumbAttribute);
      else root.removeAttribute(tokenFadeAttribute);
      if (timer !== undefined) view.clearTimeout(timer);
      reduced?.removeEventListener('change', stop);
    };
    const run = { stop };
    active.set(document, run);
    reduced?.addEventListener('change', stop);
    try {
      return await (liveControl ? commitPaletteOnce(document, update) : update());
    } finally {
      if (active.get(document) === run) {
        if (liveControl) view.requestAnimationFrame(stop);
        else if (duration > 1) timer = view.setTimeout(stop, duration + 32);
        else stop();
      }
    }
  }

  let revealOrigin: { readonly x: number; readonly y: number } | undefined;
  if (kind === 'theme-reveal') {
    if (
      typeof view.CSS?.registerProperty === 'function' &&
      view.CSS.supports?.('mask-image', 'radial-gradient(transparent, black)') !== false
    ) {
      revealOrigin = revealPoint(origin, view);
    }
    if (!revealOrigin) kind = 'theme-fade';
  }

  const cutout = createAppearanceCutout(document, view, root, kind, originControl, revealOrigin);
  if (liveControl) {
    // One stationary opening exposes the actual thumb for the entire run,
    // including reversals. It needs neither a cloned slider nor a second clock.
    cutout.sync(liveControl, trigger, true);
    liveControl.setAttribute(pendingThumbAttribute, '');
  }
  // Read the outgoing control palette before invalidating root styles.
  if (revealOrigin) {
    const { x, y } = revealOrigin;
    const radius = Math.hypot(Math.max(x, view.innerWidth - x), Math.max(y, view.innerHeight - y));
    root.style.setProperty(revealCenter, `${x}px ${y}px`);
    root.style.setProperty(revealRadius, `${Math.ceil(radius)}px`);
  }

  // A scope on each root child keeps even newly named descendants in the
  // root snapshot. Keep the universal reset off this invalidation path.
  const isolation =
    kind === 'locale' &&
    options.hasNamedElements === undefined &&
    view.CSS?.supports('view-transition-scope: all')
      ? 'data-neoverse-appearance-scope'
      : 'data-neoverse-appearance-isolate';
  if (options.hasNamedElements !== false) root.setAttribute(isolation, '');
  if (kind === 'locale') root.setAttribute(localePendingAttribute, '');
  root.setAttribute(appearanceMotionAttribute, kind);
  root.setAttribute(appearanceSnapshotAttribute, '');
  let captureCommit: Promise<void> | undefined;
  let playback: Animation | undefined;
  let manualPlayback = false;
  let frame = 0;
  let releaseTimer: number | undefined;
  const paletteDocument = kind === 'locale' ? undefined : document;
  const apply = (next: AppearanceRequest) => commitRequest(next, paletteDocument);
  const syncControlCutout = (next: AppearanceRequest) => {
    const reversing = next.palette === outgoingPalette;
    if (liveControl) {
      // The reveal rewinds at unit speed, so its position is the time left.
      if (reversing && kind === 'theme-reveal') {
        liveControl.style.setProperty(retreatTime, `${Number(playback?.currentTime ?? 0)}ms`);
      } else {
        liveControl.style.removeProperty(retreatTime);
      }
      liveControl.toggleAttribute('data-neoverse-appearance-returning', reversing);
      return;
    }
    const control =
      originControl ?? next.origin?.closest?.<HTMLElement>('.ui-segmented-control') ?? undefined;
    const activeCutout = Boolean(control && (reversing || next.origin !== trigger));
    const playing = !reversing && !manualPlayback;
    cutout.sync(control, next.origin, activeCutout, playback, playing);
  };
  const commit = () => {
    // A skipped capture can still invoke its update. Share one result with it.
    if (captureCommit === undefined) {
      // Capture only the outgoing page. Capturing the new root makes the
      // browser skip hit-testing its real DOM until the transition ends.
      root.setAttribute(liveAttribute, '');
      root.removeAttribute(appearanceSnapshotAttribute);
      captureCommit = apply(request);
    }
    return captureCommit;
  };
  // The browser suspends rendering until its callback resolves. Capture only
  // the old root, then hold its fade (not the live controls) for async copy.
  const startLocaleUpdate = () => {
    void commit().then(
      () => {
        if (active.get(document) === run) root.removeAttribute(localePendingAttribute);
      },
      () => transition.skipTransition(),
    );
  };
  const transition = document.startViewTransition(kind === 'locale' ? startLocaleUpdate : commit);
  const stop = () => {
    // The browser can still call its pending update after skipTransition.
    void commit().catch(ignoreCancellation);
    void apply(request).catch(ignoreCancellation);
    transition.skipTransition();
    finish();
  };
  const run: AppearanceRun = {
    stop,
    retarget(next) {
      if (!theme || (next.palette !== outgoingPalette && next.palette !== theme.next)) return;
      request = next;
      // A request arriving before capture is committed by that same capture.
      if (playback) {
        syncControlCutout(next);
        steer();
      }
      return completion;
    },
  };

  function steer(): void {
    const current = playback;
    if (!current?.effect) return;
    const animation = current;
    const next = request;
    const reversing = next.palette === outgoingPalette;
    if (releaseTimer !== undefined) {
      view.clearTimeout(releaseTimer);
      releaseTimer = undefined;
    }
    if (!reversing && !manualPlayback && theme?.current() === next.palette) {
      cutout.syncTime(Number(animation.currentTime ?? 0), true);
      return;
    }

    // Seeking the existing effect keeps its original easing without handing
    // the View Transition layer back to the compositor at a negative rate.
    // A paused effect also keeps the snapshot alive throughout the handoff.
    manualPlayback = true;
    view.cancelAnimationFrame(frame);
    const start = Number(animation.currentTime);
    const end = reversing ? 0 : Number(current.effect.getComputedTiming().endTime);
    animation.pause();
    animation.currentTime = start;
    cutout.syncTime(start, false);

    const release = () => {
      if (request !== next || active.get(document) !== run) return;
      const skip = () => {
        frame = view.requestAnimationFrame(() => transition.skipTransition());
      };
      // A reversal can reach zero in one frame. Keep the covered snapshot
      // reusable for another press instead of capturing the page again.
      if (reversing) releaseTimer = view.setTimeout(skip, 120);
      else skip();
    };
    function startPlayback(): void {
      if (request !== next || active.get(document) !== run) return;
      const started = view.performance.now();
      const tick = (now: number) => {
        const elapsed = Math.max(0, now - started);
        const time = reversing ? Math.max(end, start - elapsed) : Math.min(end, start + elapsed);
        animation.currentTime = time;
        cutout.syncTime(time, false);
        if (time === end) void apply(next).then(release, release);
        else frame = view.requestAnimationFrame(tick);
      };
      frame = view.requestAnimationFrame(tick);
    }

    // A tap during the final covered frame may have already applied the
    // outgoing palette. Put the incoming one back before revealing it again.
    if (!reversing && theme?.current() !== next.palette) {
      void apply(next).then(startPlayback, release);
    } else {
      startPlayback();
    }
  }

  function finish(): void {
    if (active.get(document) !== run) return;
    view.cancelAnimationFrame(frame);
    if (releaseTimer !== undefined) view.clearTimeout(releaseTimer);
    active.delete(document);
    cutout.clear();
    liveControl?.style.removeProperty(retreatTime);
    liveControl?.removeAttribute(pendingThumbAttribute);
    root.removeAttribute(isolation);
    root.removeAttribute(localePendingAttribute);
    root.removeAttribute(appearanceMotionAttribute);
    root.removeAttribute(liveAttribute);
    root.removeAttribute(appearanceSnapshotAttribute);
    if (kind === 'theme-reveal') {
      root.style.removeProperty(revealCenter);
      root.style.removeProperty(revealRadius);
    }
    reduced?.removeEventListener('change', stop);
  }
  const completion = transition.finished.then(() => apply(request)).finally(finish);
  active.set(document, run);
  reduced?.addEventListener('change', stop);
  if (theme) {
    void transition.ready.then(() => {
      if (active.get(document) !== run) return;
      const name = kind === 'theme-reveal' ? 'nv-theme-reveal' : 'nv-appearance-fade';
      playback = document
        .getAnimations()
        .find(
          (animation) =>
            'animationName' in animation &&
            animation.animationName === name &&
            animation.effect instanceof view.KeyframeEffect &&
            animation.effect.pseudoElement === outgoingPseudo,
        );
      if (playback) syncControlCutout(request);
      // The snapshot is ready. Waiting for another composited frame can consume
      // most of the reveal before the live thumb starts on high-DPI displays.
      liveControl?.removeAttribute(pendingThumbAttribute);
      steer();
    }, ignoreCancellation);
  } else {
    // A superseded capture rejects ready even when the DOM update succeeds.
    void transition.ready.catch(ignoreCancellation);
  }
  await completion;
  return layoutFinished;
}
