/**
 * Two-phase keyed layout reconciliation across DOM replacement.
 *
 * When a pre-paint startup shell or skeleton subtree is replaced by mounted
 * live content, persistent-element observers cannot follow the handoff because
 * the DOM nodes themselves are replaced. Marking corresponding landmarks with
 * `data-neoverse-layout-handoff="<key>"` lets consumers capture the outgoing
 * rects before replacement and smoothly reconcile unavoidable geometry deltas
 * (such as a longer description, wrapped heading, or extra metadata rows)
 * afterward on the `spatial` role.
 *
 * Variable-height boxes marked with `data-neoverse-layout-handoff-resize`
 * animate their block size first so flow siblings ride along naturally; any
 * remaining position offsets are FLIP-glided with additive transforms without
 * adding opacity layers that would break Aurora Glass backdrop sampling.
 */

import { motionRoles } from '../foundation/motion-tokens.js';
import { prefersReducedMotion } from '../foundation/reduced-motion.js';
import { resolveMotionDuration, resolveMotionEasing } from './motion-track.js';

/** Attribute naming corresponding landmarks across a DOM replacement handoff. */
export const layoutHandoffAttribute = 'data-neoverse-layout-handoff';

/** Marker attribute opting a landmark into smooth block-size interpolation during handoff. */
export const layoutHandoffResizeAttribute = 'data-neoverse-layout-handoff-resize';

/** Measured viewport box for one visible layout landmark. */
export interface LayoutHandoffRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface LayoutHandoffOptions {
  /** Landmark key attribute name. Defaults to `data-neoverse-layout-handoff`. */
  readonly attribute?: string;
  /** Resize opt-in attribute name. Defaults to `data-neoverse-layout-handoff-resize`. */
  readonly resizeAttribute?: string;
  /** Deltas within this many CSS pixels count as unchanged. Defaults to `1`. */
  readonly tolerance?: number;
}

/** Handle for an active layout-handoff animation set. */
export interface LayoutHandoffHandle {
  /** The WAAPI animations started for this handoff; empty when nothing moved. */
  readonly animations: readonly Animation[];
  /** Settles once every animation finishes or is canceled. */
  readonly finished: Promise<void>;
  /** Cancel every active handoff animation immediately and release fills. */
  cancel(): void;
}

const defaultTolerance = 1;
const activeHandoffs = new WeakMap<HTMLElement, LayoutHandoffHandle>();

/** Stop the managed handoff for this root on navigation or unmount */
export function cancelLayoutHandoff(root: HTMLElement | null | undefined): void {
  if (!root) return;
  const handoff = activeHandoffs.get(root);
  if (!handoff) return;
  activeHandoffs.delete(root);
  handoff.cancel();
}

/** Replace any managed handoff on this root and release it automatically on settle */
export function attachLayoutHandoff(
  root: HTMLElement,
  previous: ReadonlyMap<string, LayoutHandoffRect>,
  options?: LayoutHandoffOptions,
): LayoutHandoffHandle {
  cancelLayoutHandoff(root);
  const handoff = reconcileLayoutHandoff(root, previous, options);
  if (handoff.animations.length > 0) {
    activeHandoffs.set(root, handoff);
    void handoff.finished.then(() => {
      if (activeHandoffs.get(root) === handoff) activeHandoffs.delete(root);
    });
  }
  return handoff;
}

function idleHandle(): LayoutHandoffHandle {
  return { animations: [], finished: Promise.resolve(), cancel: () => undefined };
}

function isMeasuredElement(element: Element): element is HTMLElement {
  return (
    element instanceof HTMLElement &&
    typeof element.getClientRects === 'function' &&
    element.getClientRects().length > 0
  );
}

/**
 * Capture visible landmark rects before a skeleton or pre-paint shell is
 * replaced by live content. Hidden or zero-sized nodes are skipped.
 */
export function captureLayoutHandoff(
  root: ParentNode,
  options: Pick<LayoutHandoffOptions, 'attribute'> = {},
): Map<string, LayoutHandoffRect> {
  const attribute = options.attribute ?? layoutHandoffAttribute;
  const snapshots = new Map<string, LayoutHandoffRect>();
  for (const element of root.querySelectorAll(`[${attribute}]`)) {
    if (!isMeasuredElement(element)) continue;
    const key = element.getAttribute(attribute);
    if (!key || snapshots.has(key)) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    snapshots.set(key, {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    });
  }
  return snapshots;
}

/**
 * Reconcile mounted landmarks against a snapshot captured before DOM
 * replacement. Runs on the `spatial` role, respects `prefers-reduced-motion`,
 * cancels cleanly on viewport resize, and releases every fill on settle.
 */
export function reconcileLayoutHandoff(
  root: HTMLElement,
  previous: ReadonlyMap<string, LayoutHandoffRect>,
  options: LayoutHandoffOptions = {},
): LayoutHandoffHandle {
  if (previous.size === 0 || prefersReducedMotion()) return idleHandle();
  const view = root.ownerDocument.defaultView;
  if (!view || typeof view.Element?.prototype?.animate !== 'function') return idleHandle();
  const reduced = view.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (reduced?.matches) return idleHandle();

  const duration = resolveMotionDuration(motionRoles.spatial.duration, root);
  if (!Number.isFinite(duration) || duration <= 1) return idleHandle();
  const easing = resolveMotionEasing(motionRoles.spatial.easing, root);
  const attribute = options.attribute ?? layoutHandoffAttribute;
  const resizeAttribute = options.resizeAttribute ?? layoutHandoffResizeAttribute;
  const tolerance = options.tolerance ?? defaultTolerance;
  const heightTiming: KeyframeAnimationOptions = { duration, easing, fill: 'both' };

  const matched: Array<{
    readonly element: HTMLElement;
    readonly prev: LayoutHandoffRect;
    readonly resize: boolean;
  }> = [];
  for (const element of root.querySelectorAll(`[${attribute}]`)) {
    if (!isMeasuredElement(element)) continue;
    const key = element.getAttribute(attribute);
    if (!key) continue;
    const prev = previous.get(key);
    if (!prev) continue;
    matched.push({
      element,
      prev,
      resize: element.hasAttribute(resizeAttribute),
    });
  }
  if (matched.length === 0) return idleHandle();

  const animations: Animation[] = [];
  const track = (animation: Animation): void => {
    animations.push(animation);
    void animation.finished.then(
      () => {
        animation.cancel();
      },
      () => undefined,
    );
  };

  // Phase 1: measure and animate variable-height containers before reading
  // sibling positions so flow-displaced siblings ride along without double FLIP.
  const pendingHeights: Array<{
    readonly element: HTMLElement;
    readonly from: number;
    readonly to: number;
  }> = [];
  for (const entry of matched) {
    if (!entry.resize) continue;
    const next = entry.element.getBoundingClientRect();
    if (next.height <= 0 || Math.abs(entry.prev.height - next.height) <= tolerance) continue;
    pendingHeights.push({ element: entry.element, from: entry.prev.height, to: next.height });
  }
  for (const { element, from, to } of pendingHeights) {
    track(
      element.animate(
        [
          { height: `${from}px`, overflow: 'clip' },
          { height: `${to}px`, overflow: 'clip' },
        ],
        heightTiming,
      ),
    );
  }

  // Phase 2: FLIP-glide any residual position delta after Phase 1 frames apply.
  const pendingMoves: Array<{
    readonly element: HTMLElement;
    readonly dx: number;
    readonly dy: number;
  }> = [];
  for (const entry of matched) {
    const next = entry.element.getBoundingClientRect();
    if (next.width <= 0 || next.height <= 0) continue;
    const dx = entry.prev.left - next.left;
    const dy = entry.prev.top - next.top;
    if (Math.abs(dx) <= tolerance && Math.abs(dy) <= tolerance) continue;
    pendingMoves.push({ element: entry.element, dx, dy });
  }
  for (const { element, dx, dy } of pendingMoves) {
    track(
      element.animate([{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: 'none' }], {
        duration,
        easing,
        fill: 'none',
        composite: 'add',
      }),
    );
  }

  if (animations.length === 0) return idleHandle();

  if (typeof view.Event === 'function' && typeof root.dispatchEvent === 'function') {
    root.dispatchEvent(new view.Event('neoverse-motion-start', { bubbles: true }));
  }

  const active = [...animations];
  const cancel = () => {
    for (const animation of active) animation.cancel();
    view.removeEventListener('resize', cancel);
    reduced?.removeEventListener('change', cancel);
  };
  view.addEventListener('resize', cancel, { once: true });
  reduced?.addEventListener('change', cancel, { once: true });
  const finished = Promise.allSettled(active.map((animation) => animation.finished)).then(() => {
    view.removeEventListener('resize', cancel);
    reduced?.removeEventListener('change', cancel);
  });

  return { animations: active, finished, cancel };
}
