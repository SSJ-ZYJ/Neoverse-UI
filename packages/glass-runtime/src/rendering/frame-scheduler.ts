import {
  animationIsActive,
  hasActiveEdgeMotion,
  isScrollFade,
  MotionBounds,
  type MotionTrackingContext,
  motionWakeEventName,
  needsEdgeFrame,
  shouldTrackMotionEvent,
} from '../motion-tracking.js';
import { isDecorativeMotionMutation, scrollFadeTarget } from './mutation-filter.js';
import { occluderSelector } from './occlusion.js';
import { glassSelector } from './style-resolution.js';
import { createStyleGetter, type GlassSurfaceTracker } from './surface-observer.js';

export const glassMotionEvents = [
  'pointerdown',
  'pointerup',
  'pointercancel',
  'keydown',
  'keyup',
  'focusin',
  'focusout',
  'transitionrun',
  'transitionstart',
  'transitionend',
  'transitioncancel',
  'animationstart',
  'animationend',
  'animationcancel',
  motionWakeEventName,
] as const;

// Cap viewport-resize bursts at roughly 60 fps while keeping scroll,
// active motion and element resizes locked to vsync. Using 15 ms avoids 60 Hz
// frame-timestamp jitter dropping to 30 fps.
const minFrameIntervalMs = 15;

type MotionTargets = Map<Element, 'event' | 'observed'>;

export interface FrameSchedulerHost {
  getDocument(): Document | undefined;
  getWindow(): Window | undefined;
  isMounted(): boolean;
  isActive(): boolean;
  isSuspended(): boolean;
  isContextLost(): boolean;
  /** A prior hit may have moved off an edge before the first animation sample. */
  wasCover(element: Element): boolean;
  syncScrollMask(target: Element, view: Window): boolean;
  activateIfNeeded(): boolean;
  render(force: boolean): void;
  refresh(force?: boolean): void;
}

/** Owns coalesced animation-frame scheduling, passive throttling, activation probes and motion tracking. */
export class GlassFrameScheduler {
  private animationFrame: number | undefined;
  private activationProbeQueued = false;
  private uncappedRefresh = false;
  private refreshRequested = false;
  private watching: MotionTargets | undefined;
  private wasMoving = false;
  private lastFrameTime = 0;
  private readonly animatedElements = new Set<Element>();
  private readonly fadingPorts = new Set<Element>();

  public constructor(
    private readonly host: FrameSchedulerHost,
    private readonly tracker: GlassSurfaceTracker,
  ) {}

  public resetClock(): void {
    this.lastFrameTime = 0;
  }

  public cancel(): void {
    if (this.animationFrame === undefined) return;
    this.host.getWindow()?.cancelAnimationFrame(this.animationFrame);
    this.animationFrame = undefined;
  }

  public clearMotionState(): void {
    this.refreshRequested = false;
    this.uncappedRefresh = false;
    this.wasMoving = false;
    this.watching = undefined;
    this.animatedElements.clear();
    this.fadingPorts.clear();
  }

  public pause(): void {
    this.cancel();
    this.clearMotionState();
  }

  private canSchedule(): boolean {
    return (
      this.host.isMounted() &&
      !this.host.isSuspended() &&
      !this.host.isContextLost() &&
      !this.host.getDocument()?.hidden
    );
  }

  // Keep projection masks in sync even with reduced motion (no transition event).
  public trackDecorations(records: MutationRecord[]): boolean {
    let decorative = true;
    for (const record of records) {
      const port = scrollFadeTarget(record);
      if (port) {
        if (this.host.isActive() && this.canSchedule()) this.fadingPorts.add(port);
      } else if (decorative && !isDecorativeMotionMutation(record)) decorative = false;
    }
    if (this.fadingPorts.size) this.requestFrame();
    return decorative;
  }

  private syncFades(view: Window): void {
    for (const port of this.fadingPorts) {
      if (
        !port.isConnected ||
        !this.host.syncScrollMask(port, view) ||
        !port
          .getAnimations?.()
          .some(
            (animation) =>
              'transitionProperty' in animation &&
              typeof animation.transitionProperty === 'string' &&
              isScrollFade(port, animation.transitionProperty) &&
              animationIsActive(animation),
          )
      )
        this.fadingPorts.delete(port);
    }
    if (this.fadingPorts.size) this.requestFrame();
  }

  public trackMotionEvent(event: Event): void {
    if (!this.canSchedule()) return;
    const target = event.target as Element | null;
    const active = this.host.isActive();
    if (target?.nodeType === 1 && isScrollFade(target, (event as TransitionEvent).propertyName)) {
      if (active) {
        this.fadingPorts.add(target);
        this.requestFrame();
      }
      return;
    }
    const cssMotion = event.type.startsWith('transition') || event.type.startsWith('animation');
    const wake = event.type === motionWakeEventName;
    if (!active && !wake && !cssMotion) return;
    const ending = cssMotion && (event.type.endsWith('end') || event.type.endsWith('cancel'));
    if (
      typeof target?.matches !== 'function' ||
      !shouldTrackMotionEvent(event, target, glassSelector, occluderSelector)
    ) {
      return;
    }
    if (!active) {
      if (!target.matches(glassSelector) && !target.querySelector(glassSelector)) return;
      if (ending) {
        this.queueActivationProbe();
        return;
      }
      // A fade-in may still be fully transparent in the start event.
      this.animatedElements.add(target);
      this.requestFrame();
      return;
    }
    // A short effect may finish before it appears in a sampled animation list.
    if ((wake || ending) && !this.watching?.has(target)) {
      this.watching ??= new Map();
      this.watching.set(target, 'event');
    }
    this.animatedElements.add(target);
    this.scheduleRefresh(true);
  }

  public queueActivationProbe(): void {
    if (this.host.isActive() || this.activationProbeQueued || !this.canSchedule()) return;
    this.activationProbeQueued = true;
    const view = this.host.getWindow();
    const enqueue = view?.queueMicrotask ?? globalThis.queueMicrotask;
    const run = (): void => {
      this.activationProbeQueued = false;
      if (this.canSchedule() && this.host.activateIfNeeded()) {
        this.scheduleRefresh(true);
      }
    };
    if (typeof enqueue === 'function') enqueue(run);
    else view?.setTimeout(run, 0);
  }

  private hasPendingActivation(): boolean {
    const pending = (animation: Animation): boolean => {
      const effect = animation.effect as KeyframeEffect | null;
      if (!effect?.target?.isConnected || !this.animatedElements.has(effect.target)) return false;
      if (!animationIsActive(animation)) return false;
      const timing = effect.getComputedTiming?.();
      return (
        timing?.iterations !== Number.POSITIVE_INFINITY &&
        timing?.endTime !== Number.POSITIVE_INFINITY
      );
    };
    for (const element of this.animatedElements) {
      if (element.isConnected && element.getAnimations?.().some(pending)) return true;
    }
    return this.host.getDocument()?.getAnimations?.().some(pending) ?? false;
  }

  private sampleMotion(scope: 'document' | 'live' | 'frame'): boolean {
    const doc = this.host.getDocument();
    const view = this.host.getWindow();
    if (!doc || !view) return false;
    const documentOnly = scope === 'document' || !this.animatedElements.size;
    const animations = documentOnly ? doc.getAnimations?.() : undefined;
    if (documentOnly && !animations?.length && !this.watching) return false;
    const getStyle = createStyleGetter(view);
    const topLayerCache = new Map<Element, boolean>();
    const topLayer = this.tracker.getTopLayer(doc);
    let bounds: MotionBounds | undefined;
    let watching: MotionTargets | undefined;
    const reach = (target: Element, previous = false): boolean => {
      bounds ??= new MotionBounds(this.tracker.observedGlassElements);
      return bounds.reachesGlass(target, previous ? this.host.wasCover : undefined);
    };
    const context: MotionTrackingContext = {
      glassSelector,
      occluderSelector,
      getStyle,
      isInTopLayer: (element) => topLayer.isInTopLayer(element, getStyle, topLayerCache),
      observeVisualMotion: (target, transforms) => {
        if (transforms) {
          watching ??= new Map();
          watching.set(target, 'observed');
        }
        const first = this.watching?.get(target) !== 'observed';
        return reach(target, transforms && first && !this.wasMoving);
      },
    };
    const moving = documentOnly
      ? (animations?.some((animation) => needsEdgeFrame(animation, context)) ?? false)
      : hasActiveEdgeMotion(doc, this.animatedElements, context);
    if (scope !== 'frame') {
      if (!moving && watching && this.host.isActive() && this.canSchedule()) this.requestFrame();
      return moving;
    }
    // A transform can land on a rim only at its endpoint. WAAPI need not send
    // a DOM event, and the finished effect may already be absent from the list.
    if (!moving && !this.wasMoving && this.watching) {
      for (const [target, source] of this.watching) {
        if (watching?.has(target) || !target.isConnected || context.isInTopLayer(target)) continue;
        if (reach(target, source === 'event')) {
          this.wasMoving = true;
          break;
        }
      }
    }
    this.watching = watching;
    return moving;
  }

  public hasLiveDocumentEdgeMotion(): boolean {
    return this.sampleMotion('document');
  }

  public hasLiveEdgeMotion(): boolean {
    return this.sampleMotion('live');
  }

  public scheduleRefresh(uncapped = false): void {
    if (!this.host.isActive() || !this.canSchedule()) return;
    this.refreshRequested = true;
    if (uncapped) this.uncappedRefresh = true;
    this.requestFrame();
  }

  private requestFrame(): void {
    if (this.animationFrame !== undefined) return;
    const view = this.host.getWindow();
    if (view?.requestAnimationFrame === undefined) {
      this.uncappedRefresh = false;
      this.host.refresh();
      return;
    }
    this.animationFrame = -1;
    let completedSynchronously = false;
    const frame = view.requestAnimationFrame((timestamp: number) => {
      completedSynchronously = true;
      this.animationFrame = undefined;
      if (!this.canSchedule()) return;
      if (!this.host.isActive()) {
        if (!this.host.activateIfNeeded()) {
          if (this.hasPendingActivation()) this.requestFrame();
          else this.animatedElements.clear();
          return;
        }
        this.refreshRequested = true;
      }
      if (this.fadingPorts.size) {
        this.syncFades(view);
        if (!this.refreshRequested && !this.watching && !this.wasMoving) return;
      }
      const requested = this.refreshRequested;
      this.refreshRequested = false;
      const immediate = this.uncappedRefresh;
      this.uncappedRefresh = false;
      const movingEdges = this.sampleMotion('frame');
      if (!requested && !movingEdges && !this.wasMoving) {
        if (this.watching) this.requestFrame();
        return;
      }
      const elapsed =
        timestamp > 0 && this.lastFrameTime > 0
          ? timestamp - this.lastFrameTime
          : Number.POSITIVE_INFINITY;
      if (!immediate && !movingEdges && !this.wasMoving && elapsed < minFrameIntervalMs) {
        this.scheduleRefresh(false);
        return;
      }
      if (timestamp > 0) this.lastFrameTime = timestamp;
      const forceRender = movingEdges || this.wasMoving;
      this.wasMoving = movingEdges;
      this.host.render(forceRender);
      if (this.host.isActive() && (movingEdges || this.watching)) this.requestFrame();
    });
    if (!completedSynchronously) this.animationFrame = frame;
  }
}
