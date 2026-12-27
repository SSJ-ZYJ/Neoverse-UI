import { attachLayoutSizeMotion } from '@neoverse-ui/motion';
import { mountPlaygroundGlass } from './glass-runtime';

// Leave multiline Explorer rows and independently animated stages to their owners.
const excluded = [
  '.playground-explorer__link',
  '.playground-explorer__section-toggle',
  '[data-motion-theme-actions]',
  '[data-motion-width-stage]',
  '[data-motion-page-stage]',
  '[data-layout-preset-panel]',
].join(', ');

export function mountPlaygroundEffects(root: HTMLElement): () => void {
  const detachSizeMotion = attachLayoutSizeMotion(root, { exclude: excluded });
  mountPlaygroundGlass();
  return detachSizeMotion;
}
