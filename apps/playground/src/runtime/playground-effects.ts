import { attachLayoutSizeMotion } from '@neoverse-ui/motion';
import { mountPlaygroundGlass } from './glass-runtime';

// Controls opt into size motion from their own component markup with
// `data-neoverse-size-motion`; the shell only owns the exclusions it must keep
// stable (multiline catalogue rows and the width-motion specimen).
// Sidebar navigation also inherits the sidebar's native width transition.
// Animating each compact item independently fights that transition.
const controls = `[data-neoverse-size-motion]:not(
  [data-motion-width-stage] *,
  [data-motion-page-stage] *,
  .playground-specimen-section,
  .playground-explorer__link,
  .playground-explorer__section-toggle,
  .ui-sidebar__nav > .ui-navigation-item,
  .ui-multiselect__field,
  .ui-multiselect__input
)`;

// Keep the modal-only blur workaround out of a root :has() descendant rule.
// Text replacement during a drag must not invalidate every shell style.
function mountDialogBackdropState(root: HTMLElement): () => void {
  const doc = root.ownerDocument;
  const html = doc.documentElement;
  if (html.dataset.playgroundView !== 'shell') return () => undefined;
  const selector = '.ui-dialog__backdrop';
  const sync = () => {
    html.toggleAttribute(
      'data-playground-dialog-open',
      doc.querySelector(`${selector}[data-open="true"]`) !== null,
    );
  };
  const hasBackdrop = (node: Node) =>
    node instanceof Element && (node.matches(selector) || node.querySelector(selector) !== null);
  const observer = new MutationObserver((records) => {
    if (
      records.some((record) =>
        record.type === 'attributes'
          ? record.target instanceof Element && record.target.matches(selector)
          : [...record.addedNodes, ...record.removedNodes].some(hasBackdrop),
      )
    )
      sync();
  });
  observer.observe(doc.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-open'],
  });
  sync();
  return () => {
    observer.disconnect();
    html.removeAttribute('data-playground-dialog-open');
  };
}

export function mountPlaygroundEffects(root: HTMLElement): () => void {
  const detachSizeMotion = attachLayoutSizeMotion(root, {
    targets: controls,
    singleLineLabels: '[data-neoverse-size-motion-label]',
    attributes: [
      'class',
      'data-size',
      'data-scale',
      'data-density',
      'data-compact',
      'data-variant',
      'data-surface',
      'data-empty-state-variant',
      'data-orientation',
      'hidden',
    ],
  });
  const detachDialogState = mountDialogBackdropState(root);
  mountPlaygroundGlass();
  return () => {
    detachSizeMotion();
    detachDialogState();
  };
}
