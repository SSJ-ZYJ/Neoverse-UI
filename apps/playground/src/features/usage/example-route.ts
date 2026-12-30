import loaders from 'virtual:usage-previews';
import { computed, ref, shallowRef } from 'vue';
import type { adapterPackageNames } from '../../content/playground-content';
import { type StandardId, standards } from '../site/design-standards';

export type Adapter = keyof typeof adapterPackageNames;

export function readFramework(): Adapter {
  return new URLSearchParams(location.search).get('framework') === 'react' ? 'react' : 'vue';
}

export function exampleRoute(id: string, design: boolean) {
  if (Object.hasOwn(standards, id)) {
    const topic = id as StandardId;
    return { id, topic, specimen: standards[topic].specimen, reference: `#/foundations/${topic}` };
  }
  return { id, specimen: id, reference: design ? `#/foundations/view/${id}` : `#/view/${id}` };
}

/** A recipe is valid only on its own catalogue page. Never accept a return URL. */
export function workspaceExample(specimen: string | undefined) {
  const query = new URLSearchParams(location.search);
  const id = query.get('example');
  if (!id || !Object.hasOwn(loaders, `${id}.en`)) return;
  const route = exampleRoute(id, query.get('directory') === 'foundations');
  if (route.specimen !== specimen) return;
  return { ...route, code: query.get('view') === 'code' };
}

export function createWorkspaceExample(initialSpecimen: string | undefined) {
  const example = shallowRef(workspaceExample(initialSpecimen));
  const adapter = ref(readFramework());
  const reference = computed(() => {
    const source = example.value;
    if (!source) return;
    return `&framework=${adapter.value}${source.code ? '&view=code' : ''}${source.reference}`;
  });

  function switchAdapter(value: Adapter) {
    adapter.value = value;
    const url = new URL(location.href);
    url.searchParams.set('framework', value);
    history.replaceState(history.state, '', url);
  }

  function restoreExample(next: typeof example.value) {
    example.value = next;
    adapter.value = readFramework();
  }

  return { adapter, example, reference, switchAdapter, restoreExample };
}

export function clearExample(url: URL) {
  for (const key of ['framework', 'example', 'directory', 'view']) url.searchParams.delete(key);
}
