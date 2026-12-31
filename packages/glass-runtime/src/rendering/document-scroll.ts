import type { StyleGetter } from '../surface-geometry.js';
import { LongTableSampling } from './long-table-sampling.js';
import { isDocumentScroll } from './mutation-filter.js';
import type { OcclusionCandidate } from './occlusion.js';
import type { GlassSurfaceTracker } from './surface-observer.js';
import { querySurfaceCandidates } from './suspension.js';

interface Entry {
  element: HTMLElement;
  order: number;
}

// A normal-flow rectangle moves one CSS pixel for each document scroll pixel.
// Use that invariant for discovery only. Draw and occlude from fresh client rects,
// including sticky/fixed descendants, not from translated or rounded estimates.
class DocumentBands {
  private readonly pages = new Map<number, Entry[]>();
  private readonly live: Entry[] = [];
  private readonly height: number;

  constructor(candidates: OcclusionCandidate[], view: Window, getStyle: StyleGetter) {
    this.height = Math.max(1, view.document.documentElement.clientHeight || view.innerHeight);
    const y = view.scrollY;
    const flow = new Map<Element, boolean>();
    const followsPage = (element: Element): boolean => {
      const cached = flow.get(element);
      if (cached !== undefined) return cached;
      const { position } = getStyle(element);
      const follows =
        position !== 'fixed' &&
        position !== 'sticky' &&
        (!element.parentElement || followsPage(element.parentElement));
      flow.set(element, follows);
      return follows;
    };
    for (const [order, { element, rect }] of candidates.entries()) {
      const start = Math.floor((rect.top + y) / this.height);
      const end = Math.floor((rect.bottom + y) / this.height);
      const entry = { element, order };
      // A page-length background should not cost one entry per screen.
      if (end - start > 2 || !followsPage(element)) {
        this.live.push(entry);
        continue;
      }
      for (let index = start; index <= end; index++) {
        const page = this.pages.get(index);
        if (page) page.push(entry);
        else this.pages.set(index, [entry]);
      }
    }
  }

  measure(y: number): OcclusionCandidate[] {
    const start = Math.floor(y / this.height);
    const near = new Set(this.live);
    for (let page = start; page <= start + 1; page++) {
      const entries = this.pages.get(page);
      if (entries) for (const entry of entries) near.add(entry);
    }
    return [...near]
      .sort((a, b) => a.order - b.order)
      .map(({ element }) => ({ element, rect: element.getBoundingClientRect() }));
  }
}

/** A burst never owns suspension. Its only completion action is a scheduled
 * measurement against the settled document, subject to the normal frame gates. */
export class DocumentScroll {
  private readonly sampling = new LongTableSampling();
  private bands: DocumentBands | undefined;
  private cancelIdle: (() => void) | undefined;

  constructor(private readonly settle: () => void) {}

  track(event: Event, doc: Document): void {
    const view = doc.defaultView;
    const target = event.target;
    if (!view || (event.currentTarget === view && target === doc)) return;
    if (!isDocumentScroll(target, doc)) {
      // A nested port moves descendants independently of the document bands.
      this.bands = undefined;
      return;
    }
    if (!this.cancelIdle) this.sampling.update(doc);
    else this.cancelIdle();
    // Instant scrollTo() can emit scrollend on *every* tick of a script.
    const timer = view.setTimeout(() => {
      if (this.cancelIdle !== cancel) return;
      this.stop();
      this.settle();
    }, 120);
    const cancel = () => view.clearTimeout(timer);
    this.cancelIdle = cancel;
  }

  invalidate(doc?: Document): void {
    this.bands = undefined;
    if (this.cancelIdle && doc) this.sampling.update(doc);
  }

  stop(): void {
    this.cancelIdle?.();
    this.cancelIdle = undefined;
    this.bands = undefined;
    this.sampling.clear();
  }

  collect(
    view: Window,
    tracker: GlassSurfaceTracker,
    getStyle: StyleGetter,
    excluded: readonly Element[],
    force: boolean,
  ) {
    const doc = view.document;
    const scrolling = this.cancelIdle && !force && !excluded.length;
    const windowed = !!scrolling && !!this.bands;
    const candidates =
      scrolling && this.bands
        ? this.bands.measure(view.scrollY)
        : querySurfaceCandidates(doc, excluded);
    if (!windowed)
      this.bands = scrolling ? new DocumentBands(candidates, view, getStyle) : undefined;
    // Keep every existing ResizeObserver subscription during a partial visit.
    const elements = tracker.collectElements(
      doc,
      candidates,
      getStyle,
      !windowed && !excluded.length,
    );
    return { candidates, elements, windowed };
  }
}
