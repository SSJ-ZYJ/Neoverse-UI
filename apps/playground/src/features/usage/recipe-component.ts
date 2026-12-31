import loaders from 'virtual:usage-previews';
import type { Component } from 'vue';
import { lazyComponent } from '../../app/lazy-component';
import type { Locale } from '../../content/locale';

// Cache definitions, never mounted instances or their local example state.
const components = new Map<string, Component>();

export function recipeComponent(id: string, locale: Locale): Component {
  const key = `${id}.${locale}`;
  const cached = components.get(key);
  if (cached) return cached;
  const load = loaders[key];
  if (!load) throw new Error(`Missing example: ${id}`);
  const component = lazyComponent(load);
  components.set(key, component);
  return component;
}
