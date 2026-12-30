import loaders from 'virtual:usage-previews';
import type { Component } from 'vue';
import { lazyComponent } from '../../app/lazy-component';
import type { Locale } from '../../content/locale';
import type { Adapter } from './example-route';

// Cache definitions, never mounted instances or their local example state.
const components = new Map<string, Component>();

export function recipeComponent(id: string, locale: Locale, adapter: Adapter): Component {
  const key = `${id}.${locale}.${adapter}`;
  const cached = components.get(key);
  if (cached) return cached;
  const pair = loaders[`${id}.${locale}`];
  if (!pair) throw new Error(`Missing example: ${id}`);
  const component =
    adapter === 'vue'
      ? lazyComponent(pair.vue)
      : lazyComponent(async () => {
          const [{ reactPreview }, { default: App }] = await Promise.all([
            import('./react-preview'),
            pair.react(),
          ]);
          return { default: reactPreview(App) };
        });
  components.set(key, component);
  return component;
}
