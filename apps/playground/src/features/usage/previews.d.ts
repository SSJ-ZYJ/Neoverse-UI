declare module 'virtual:usage-previews' {
  import type { Component } from 'vue';

  const loaders: Readonly<Record<string, () => Promise<{ default: Component }>>>;
  export default loaders;
}

declare module 'virtual:component-api' {
  const api: Readonly<Record<string, import('../../../dev/component-api').ComponentReference>>;
  export default api;
}
