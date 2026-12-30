declare module 'virtual:usage-previews' {
  import type { ComponentType } from 'react';
  import type { Component } from 'vue';

  interface PreviewPair {
    vue: () => Promise<{ default: Component }>;
    react: () => Promise<{ default: ComponentType }>;
  }
  const loaders: Readonly<Record<string, PreviewPair>>;
  export default loaders;
}
