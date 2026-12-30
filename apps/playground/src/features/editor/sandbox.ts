import { installFocusModality } from '@neoverse-ui/overlay-runtime';
import * as ReactComponents from '@neoverse-ui/react';
import * as VueComponents from '@neoverse-ui/vue';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import * as ReactDOM from 'react-dom';
import * as ReactClient from 'react-dom/client';
import * as Vue from 'vue';
import { mountPlaygroundEffects } from '../../runtime/playground-effects';
import type { Adapter } from '../usage/example-route';

interface RenderMessage {
  type: 'render';
  adapter: Adapter;
  js: string;
  css: string;
  values: Record<string, Record<string, string | number | boolean>>;
  revision: number;
}

type Preview =
  | { adapter: 'vue'; js: string; root: Vue.App }
  | { adapter: 'react'; js: string; root: ReactClient.Root; component: React.ComponentType };

const modules: Record<string, unknown> = {
  '@neoverse-ui/vue': VueComponents,
  '@neoverse-ui/react': ReactComponents,
  vue: Vue,
  react: React,
  'react/jsx-runtime': jsxRuntime,
  'react-dom': ReactDOM,
  'react-dom/client': ReactClient,
};

function loadModule(name: string) {
  // The frame document already includes the shared stylesheet.
  if (name === '@neoverse-ui/vue/index.css' || name === '@neoverse-ui/react/index.css') return;
  if (!Object.hasOwn(modules, name)) throw new Error(`Cannot import '${name}' in the preview.`);
  return modules[name];
}

function evaluate(js: string) {
  const output: { default?: unknown } = {};
  const execute = new Function('require', 'exports', js);
  execute(loadModule, output);
  const component = output.default;
  if (!component || (typeof component !== 'function' && typeof component !== 'object')) {
    throw new Error('Expected a default component export.');
  }
  return component;
}

function start() {
  const host = document.getElementById('app');
  if (!host) throw new Error('Missing preview mount point #app.');
  installFocusModality(document);
  mountPlaygroundEffects(host);
  const style = document.createElement('style');
  document.head.append(style);
  const values = Vue.shallowRef<RenderMessage['values']>({});
  Object.assign(globalThis, { __labProps: (key: string) => values.value[key] });

  let preview: Preview | undefined;
  let revision = 0;
  let failed = false;

  function report(error: unknown) {
    failed = true;
    const message = error instanceof Error ? error.message : String(error);
    parent.postMessage({ type: 'error', revision, message }, '*');
  }

  function dispose() {
    const previous = preview;
    preview = undefined;
    previous?.root.unmount();
  }

  window.addEventListener('message', async (event: MessageEvent<RenderMessage>) => {
    if (event.source !== parent || event.data?.type !== 'render') return;
    const { adapter, js, css } = event.data;
    revision = event.data.revision;
    const replace = failed || preview?.adapter !== adapter || preview.js !== js;
    failed = false;
    try {
      if (replace) dispose();
      if (style.textContent !== css) style.textContent = css;
      values.value = event.data.values;
      if (!preview) {
        const component = evaluate(js);
        if (adapter === 'vue') {
          const root = Vue.createApp(component as Vue.Component);
          root.config.errorHandler = report;
          preview = { adapter, js, root };
          root.mount(host);
        } else {
          const root = ReactClient.createRoot(host, { onUncaughtError: report });
          preview = { adapter, js, root, component: component as React.ComponentType };
        }
      }

      if (preview.adapter === 'vue') {
        // The template tracks the shallow ref through __labProps during render.
        await Vue.nextTick();
      } else {
        const { root, component } = preview;
        ReactDOM.flushSync(() => root.render(React.createElement(component)));
      }
      if (!failed) parent.postMessage({ type: 'rendered', revision }, '*');
    } catch (error) {
      report(error);
    }
  });
  window.addEventListener('error', (event) => report(event.error ?? event.message));
  window.addEventListener('unhandledrejection', (event) => report(event.reason));
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) dispose();
  });
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#/view/"]');
    if (!link || event.defaultPrevented) return;
    event.preventDefault();
    parent.postMessage({ type: 'reference', hash: link.hash }, '*');
  });
  parent.postMessage({ type: 'ready' }, '*');
}

// Never install the evaluator in the host or a same-origin frame.
if (window.parent !== window && window.origin === 'null') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}
