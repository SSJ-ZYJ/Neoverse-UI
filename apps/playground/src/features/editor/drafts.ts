import { shallowReactive } from 'vue';
import type { Locale } from '../../content/playground-content';
import type { Adapter, exampleRoute } from '../usage/example-route';
import { componentExamples } from '../usage/examples';
import { standardUsage } from '../usage/standards';
import { usageSource } from '../usage/usage';
import type { EditableComponent } from './bindings';

export interface Draft {
  adapter: Adapter;
  filename: string;
  source: string;
  components: EditableComponent[];
  error: string;
  pending: boolean;
}

export function createDrafts(route: ReturnType<typeof exampleRoute>, locale: Locale) {
  const recipe = route.topic
    ? standardUsage(locale)[route.topic]
    : componentExamples(locale)[route.id];
  if (!recipe) throw new Error(`Missing example source: ${route.id}`);
  const files = shallowReactive<Draft[]>([]);
  return {
    files,
    open(adapter: Adapter) {
      const current = files.find((file) => file.adapter === adapter);
      if (current) return current;
      const draft = shallowReactive<Draft>({
        adapter,
        filename: adapter === 'vue' ? 'App.vue' : 'App.tsx',
        source: usageSource(recipe, adapter),
        components: [],
        error: '',
        pending: true,
      });
      files.push(draft);
      return draft;
    },
  };
}
