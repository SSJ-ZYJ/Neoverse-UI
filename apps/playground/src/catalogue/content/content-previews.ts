import { h, type VNode } from 'vue';
import { lazyComponent, withPreload } from '../../app/lazy-component';
import type { Locale } from '../../content/playground-content';

const CalloutExample = lazyComponent(() => import('./CalloutExample.vue'));
const CodeBlockExample = lazyComponent(() => import('./CodeBlockExample.vue'));
const DividerExample = lazyComponent(() => import('./DividerExample.vue'));

export const codeBlock = withPreload(
  (locale: Locale): VNode => h(CodeBlockExample, { locale }),
  CodeBlockExample,
);

export const callout = withPreload(
  (locale: Locale): VNode => h(CalloutExample, { locale }),
  CalloutExample,
);

export const divider = withPreload(
  (locale: Locale): VNode => h(DividerExample, { locale }),
  DividerExample,
);
