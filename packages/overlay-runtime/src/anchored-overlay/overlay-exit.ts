import { hasOpenAnchoredOverlay } from './light-dismiss.js';
import { supportsPopover } from './popover-state.js';

type SettledPhase = 'open' | 'closed';
type ExitListener = (result: SettledPhase) => void;
const exits = new WeakMap<Document, Map<HTMLElement, () => void>>();
const listeners = new WeakMap<Document, Set<ExitListener>>();

/** Report open panels first, then pending exit paint in the owning document */
export function getOverlayPhase(document: Document): SettledPhase | 'exiting' {
  // :is() keeps the dialog branch valid in engines without :popover-open.
  if (
    hasOpenAnchoredOverlay(document) ||
    document.querySelector(
      ':is(:popover-open, dialog[open]):not([data-neoverse-overlay-exit], [data-neoverse-closing])',
    )
  ) {
    return 'open';
  }
  const pending = exits.get(document);
  if (pending) {
    for (const panel of pending.keys()) if (panel.isConnected) return 'exiting';
  }
  return 'closed';
}

/**
 * Allow a selection handler's controlled close to commit, then wait for outstanding exits.
 * A retained or reopened panel resolves `open`. Aborting only releases this caller.
 */
export function waitForOverlayExit(
  document: Document,
  options?: { signal?: AbortSignal },
): Promise<SettledPhase | 'aborted'> {
  const signal = options?.signal;
  if (signal?.aborted) return Promise.resolve('aborted');
  const phase = getOverlayPhase(document);
  if (phase === 'closed') return Promise.resolve(phase);

  // The Popover fallback also runs on engines predating Promise.withResolvers.
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function finish(result: SettledPhase | 'aborted') {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      listeners.get(document)?.delete(finish);
      resolve(result);
    }
    function abort() {
      finish('aborted');
    }
    function subscribe() {
      const waiting = listeners.get(document) ?? new Set<ExitListener>();
      listeners.set(document, waiting);
      waiting.add(finish);
    }
    signal?.addEventListener('abort', abort, { once: true });
    if (phase === 'open') {
      // Vue and React emit selection before they update the controlled open state.
      timer = setTimeout(() => {
        timer = undefined;
        const current = getOverlayPhase(document);
        if (current === 'exiting') subscribe();
        else finish(current);
      }, 0);
    } else subscribe();
  });
}

export function pendingOverlayExit(overlay: HTMLElement) {
  return exits.get(overlay.ownerDocument)?.get(overlay);
}

/** Reopening releases the same registration; stale animation callbacks cannot release its successor */
export function beginOverlayExit(overlay: HTMLElement, restore?: () => void) {
  const document = overlay.ownerDocument;
  const pending = exits.get(document) ?? new Map<HTMLElement, () => void>();
  exits.set(document, pending);
  function finish() {
    if (pending.get(overlay) !== finish) return;
    pending.delete(overlay);
    restore?.();
    const waiting = listeners.get(document);
    if (!waiting?.size) return;
    // Focus restoration and a synchronous reopen may change the result in this turn.
    queueMicrotask(() => {
      if (!waiting.size) return;
      const phase = getOverlayPhase(document);
      if (phase !== 'exiting') for (const listener of waiting) listener(phase);
    });
  }
  pending.set(overlay, finish);
  return finish;
}

function afterPresence(overlay: HTMLElement, finish: () => void) {
  // A discrete display transition can outlast opacity. Ignore descendants,
  // unrelated CSS effects and continuously running application animations.
  if (!overlay.isConnected || overlay.ownerDocument.hidden) return finish();
  const animations = overlay.getAnimations?.();
  if (!animations?.length) return finish();
  const transitions: Promise<Animation>[] = [];
  for (const animation of animations) {
    if (!('transitionProperty' in animation)) continue;
    switch (animation.transitionProperty) {
      case 'opacity':
      case 'display':
      case 'overlay':
      case 'visibility':
        transitions.push(animation.finished);
    }
  }
  if (transitions.length) void Promise.allSettled(transitions).then(finish);
  else finish();
}

/** Follow the panel's actual transitions, including discrete display after a fallback fade */
export function observeOverlayExit(overlay: HTMLElement, restore?: () => void, hide?: () => void) {
  const finish = beginOverlayExit(overlay, () => {
    if (overlay.matches?.('.ui-overlay-panel')) {
      overlay.removeAttribute('data-neoverse-scrollbar-overflow-y');
    }
    restore?.();
  });
  function measure() {
    if (pendingOverlayExit(overlay) !== finish) return;
    if (!restore) return afterPresence(overlay, finish);
    afterPresence(overlay, () => {
      if (pendingOverlayExit(overlay) !== finish) return;
      hide?.();
      restore?.();
      restore = undefined;
      afterPresence(overlay, finish);
    });
  }
  // beforetoggle precedes the native style change. A browser-initiated light
  // dismiss can even run a microtask checkpoint before it removes the popover.
  queueMicrotask(() => {
    if (pendingOverlayExit(overlay) !== finish) return;
    if (!hide && supportsPopover(overlay) && overlay.matches(':popover-open')) {
      setTimeout(measure, 0);
    } else measure();
  });
}
