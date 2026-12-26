import {
  animateLayoutWidths,
  captureLayoutWidths,
  type LayoutWidthAnimation,
} from '../layout/layout-width.js';
import {
  attachScopedLayoutReflow,
  scopedLayoutStaticAttribute,
} from '../layout/scoped-layout-reflow.js';

/** Resize and move direct children together on a language change */
export const localeGroupAttribute = 'data-neoverse-locale-group';
const groupSelector = `[${localeGroupAttribute}]`;
const itemSelector = `:not([${scopedLayoutStaticAttribute}])`;
const targetSelector = `${groupSelector} > ${itemSelector}`;
const active = new WeakMap<Document, () => void>();

/** Keep the mutation observer from sizing the same group during a language swap */
export function ownsLocaleLayout(element: Element): boolean {
  return active.has(element.ownerDocument) && element.closest(targetSelector) !== null;
}

/** Release a language group's live motion even after the shorter crossfade ends */
export function stopLocaleLayout(document: Document): void {
  active.get(document)?.();
}

/** Capture inside the snapshot callback, immediately before the application's DOM commit. */
export function captureLocaleLayout(document: Document, view: Window, reduced: MediaQueryList) {
  const groups = document.querySelectorAll<HTMLElement>(groupSelector);
  if (!groups.length || reduced.matches) {
    stopLocaleLayout(document);
    return;
  }
  const reflows = Array.from(groups, (group) => {
    const reflow = attachScopedLayoutReflow(group, { itemSelector });
    reflow.capture();
    return reflow;
  });
  const samples = captureLayoutWidths(document.querySelectorAll(targetSelector));
  // Sample the in-flight positions and widths before releasing the old fills.
  stopLocaleLayout(document);
  let widths: LayoutWidthAnimation | undefined;
  const cancel = () => {
    if (active.get(document) !== cancel) return;
    active.delete(document);
    reduced.removeEventListener('change', cancel);
    view.removeEventListener('resize', cancel);
    widths?.cancel();
    for (const reflow of reflows) reflow.dispose();
  };
  active.set(document, cancel);
  reduced.addEventListener('change', cancel);
  view.addEventListener('resize', cancel);

  return {
    cancel,
    async play() {
      if (active.get(document) !== cancel) return;
      try {
        widths = animateLayoutWidths(
          samples.filter(({ element }) => element.isConnected && element.matches(targetSelector)),
        );
        // The first width frame already moves flow siblings. Translate only the
        // remaining displacement (for example, a change of order or alignment).
        const moves = reflows.flatMap((reflow) => reflow.reconcile());
        await Promise.allSettled([widths.finished, ...moves.map((move) => move.finished)]);
      } finally {
        cancel();
      }
    },
  };
}
