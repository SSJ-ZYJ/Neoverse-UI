import { type ComponentType, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { defineComponent, h, onBeforeUnmount, onMounted, ref } from 'vue';

/** Keep the React root alive with its Vue host, including while the other file is active. */
export function reactPreview(App: ComponentType) {
  return defineComponent({
    name: 'ReactPreview',
    setup() {
      const host = ref<HTMLDivElement>();
      let root: Root | undefined;
      onMounted(() => {
        if (!host.value) return;
        root = createRoot(host.value);
        root.render(createElement(App));
      });
      onBeforeUnmount(() => root?.unmount());
      return () => h('div', { ref: host, class: 'react-preview' });
    },
  });
}
