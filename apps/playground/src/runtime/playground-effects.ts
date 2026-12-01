import { attachLayoutSizeMotion } from '@neoverse-ui/motion';
import { mountPlaygroundGlass } from './glass-runtime';

// Multiline catalogue rows reflow as part of the locale snapshot so that
// a newly added line never has to fit inside the old row height.
const controls = `:is(
  button, input:not([type='hidden']), select, textarea, [role='tab'], [role='switch'],
  .ui-action, .ui-segmented-control, .ui-navigation-item, .ui-control-surface, .ui-dock,
  .ui-input, .ui-textarea, .ui-select, .ui-field, .ui-checkbox, .ui-radio-group,
  .ui-tabs, .ui-disclosure, .ui-avatar, .ui-badge, .ui-status-indicator,
  .playground-overview-hero__sample
):not(
  [data-motion-width-stage] *,
  .playground-explorer__link,
  .playground-explorer__section-toggle,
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
    singleLineLabels: [
      '.ui-button__content',
      '.ui-action__content',
      '.ui-navigation-item__label:not(.sr-only)',
      '.ui-badge__label',
      '.ui-status-indicator__label',
      '.ui-select__value',
    ].join(', '),
    attributes: [
      'class',
      'data-size',
      'data-scale',
      'data-density',
      'data-compact',
      'data-variant',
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
