import { bindElementScrollbars } from './element-scrollbars.js';

/** Prose may arrive as raw Markdown HTML or change independently of the adapter. */
export function bindProseScrollbars(root: HTMLElement): () => void {
  const bindings = new Map<HTMLElement, { parent: HTMLElement; dispose: () => void }>();

  function sync() {
    const stale = new Set(bindings.keys());
    for (const block of root.querySelectorAll<HTMLElement>('pre, table:not(.ui-table)')) {
      if (block.closest('.ui-prose') !== root || block.closest('.ui-code-block')) continue;
      const fence =
        block.matches('pre[data-language]') &&
        !block.closest('.neoverse-code-block, figure[data-code-block]');
      const target = fence ? block.querySelector<HTMLElement>(':scope > code') : block;
      if (!target?.parentElement) continue;
      stale.delete(target);
      const previous = bindings.get(target);
      if (previous?.parent === target.parentElement) continue;
      previous?.dispose();
      bindings.set(target, {
        parent: target.parentElement,
        dispose: bindElementScrollbars(target, target.tagName === 'PRE' ? 'both' : 'horizontal'),
      });
    }
    for (const target of stale) {
      bindings.get(target)?.dispose();
      bindings.delete(target);
    }
  }

  sync();
  const observer = new window.MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') return sync();
      for (const nodes of [record.addedNodes, record.removedNodes]) {
        for (const node of nodes) {
          if (node.nodeType !== 1) continue;
          const element = node as Element;
          if (
            (record.target.nodeName === 'PRE' && element.matches('code')) ||
            element.matches('pre, table') ||
            element.querySelector('pre, table')
          ) {
            return sync();
          }
        }
      }
    }
  });
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributeFilter: ['data-language', 'data-code-block'],
  });
  return () => {
    observer.disconnect();
    for (const binding of bindings.values()) binding.dispose();
    bindings.clear();
  };
}
