import { glassSelector } from './style-resolution.js';

/** Mark only the scrolling card, independently of opaque route capture */
export const longTableScrollingAttribute = 'data-neoverse-glass-scrolling';

const inheritedTable = 'table.ui-table[data-neoverse-glass-nesting="inherit"]';
const chrome = 'header, [role="banner"], dialog, [popover], .ui-overlay-panel';

function pinned(card: Element, view: Window): boolean {
  for (let node: Element | null = card; node; node = node.parentElement) {
    const { position } = view.getComputedStyle(node);
    if (position === 'fixed' || position === 'sticky') return true;
  }
  return false;
}

/** Release long table backdrops while the document moves, without touching their tint */
export class LongTableSampling {
  private active = new Set<Element>();
  private pending = new Set<Element>();

  public update(doc: Document): void {
    const view = doc.defaultView;
    const tables = doc.querySelectorAll(inheritedTable);
    if (!view || !tables.length) {
      this.clear();
      return;
    }
    const height = view.innerHeight;
    for (const table of tables) {
      const card = table.parentElement?.closest(glassSelector);
      if (!card?.classList.contains('ui-card') || this.pending.has(card) || table.closest(chrome)) {
        continue;
      }
      // A stacked row and a desktop row have very different costs. A bounded
      // scrollport also need not make its card taller than the viewport.
      if (
        table.getBoundingClientRect().height <= height ||
        card.getBoundingClientRect().height <= height ||
        view.getComputedStyle(table).getPropertyValue('--neoverse-glass-tier').trim() !== 'subtle'
      ) {
        continue;
      }
      if (
        !view.getComputedStyle(card).getPropertyValue('--neoverse-glass-tier').trim() ||
        pinned(card, view)
      )
        continue;
      this.pending.add(card);
    }

    // Finish the geometry reads before invalidating paint, including on page changes.
    for (const card of this.active) {
      if (!this.pending.has(card)) card.removeAttribute(longTableScrollingAttribute);
    }
    for (const card of this.pending) {
      if (!this.active.has(card)) card.setAttribute(longTableScrollingAttribute, '');
    }
    const previous = this.active;
    this.active = this.pending;
    this.pending = previous;
    previous.clear();
  }

  public clear(): void {
    for (const card of this.active) card.removeAttribute(longTableScrollingAttribute);
    this.active.clear();
  }
}
