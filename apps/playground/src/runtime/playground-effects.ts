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
  mountPlaygroundGlass();
  return detachSizeMotion;
}
