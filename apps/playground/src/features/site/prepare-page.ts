import { preloadComponent, preloadPreview } from '../../app/lazy-component';
import type { Locale } from '../../content/locale';
import type { Adapter } from '../usage/example-route';
import { examples } from '../usage/examples';
import { recipeComponent } from '../usage/recipe-component';
import { siteRoute } from './navigation';

export function preparePage(hash: string, locale: Locale, adapter: Adapter) {
  const { section, specimen, topic } = siteRoute(hash);
  if (specimen) {
    return examples[specimen.id]
      ? preloadComponent(recipeComponent(specimen.id, locale, adapter))
      : preloadPreview(specimen.preview);
  }
  if (section?.id === 'foundations') {
    return preloadComponent(recipeComponent(topic ?? 'interaction', locale, adapter));
  }
}
