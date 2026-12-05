import { expect, spyOn, test } from 'bun:test';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { createServer, normalizePath, type ViteDevServer } from 'vite';
import { playgroundVueCompiler, playgroundVueTypeUpdates } from './vue-type-updates';

const existingProps = 'export interface ExistingProps { value?: string }';

const component = (type: string) => `<script setup lang="ts">
import type { ${type} } from './types'
defineProps<${type}>()
</script>
<template><div>Type update fixture</div></template>`;

async function waitFor(check: () => boolean) {
  const deadline = Date.now() + 4_000;
  while (!check()) {
    if (Date.now() >= deadline) throw new Error('Expected a Playground update');
    await Bun.sleep(20);
  }
}

function eventType(event: unknown) {
  return event && typeof event === 'object' && 'type' in event ? event.type : undefined;
}

test('compiles new barrel props and recovers from missing types without restarting Vite', async () => {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'neoverse-vue-hmr-'));
  const app = join(root, 'playground');
  const source = join(root, 'vue');
  const types = join(source, 'types');
  const barrel = join(source, 'types.ts');
  const leaf = join(types, 'stack.ts');
  const stack = join(source, 'Stack.vue');
  const url = (name: string) => `/@fs/${normalizePath(join(source, name))}`;
  let server: ViteDevServer | undefined;
  try {
    await mkdir(app);
    await mkdir(types, { recursive: true });
    await writeFile(barrel, existingProps);
    await writeFile(join(source, 'Existing.vue'), component('ExistingProps'));
    await writeFile(
      join(app, 'vue.ts'),
      'export const defineComponent = (value: unknown) => value;',
    );

    server = await createServer({
      configFile: false,
      root: app,
      cacheDir: join(root, '.cache'),
      plugins: [vue({ compiler: playgroundVueCompiler }), playgroundVueTypeUpdates(source)],
      resolve: { alias: { vue: join(app, 'vue.ts') } },
      optimizeDeps: { noDiscovery: true, include: [] },
      server: { host: '127.0.0.1', port: 0, fs: { allow: [root] } },
      logLevel: 'silent',
    });
    await server.listen();
    const client = server.environments.client;
    const send = spyOn(client.hot, 'send');
    const reloads = () =>
      send.mock.calls.filter(([event]) => eventType(event) === 'full-reload').length;

    expect((await client.transformRequest(url('Existing.vue')))?.code).toContain('value');
    await writeFile(stack, component('StackProps'));
    await expect(client.transformRequest(url('Stack.vue'))).rejects.toThrow('Unresolvable type');

    await writeFile(leaf, 'export interface StackProps { gap?: number }');
    await writeFile(barrel, `${existingProps}\nexport * from './types/stack'`);
    await waitFor(() => reloads() === 1);
    expect((await client.transformRequest(url('Stack.vue')))?.code).toContain('gap:');

    await writeFile(leaf, 'export interface StackProps { direction?: string }');
    await waitFor(() => reloads() === 2);
    const updated = (await client.transformRequest(url('Stack.vue')))?.code;
    expect(updated).toContain('direction:');
    expect(updated).not.toContain('gap:');

    await rm(leaf);
    await waitFor(() => reloads() === 3);
    await expect(client.transformRequest(url('Stack.vue'))).rejects.toThrow('Failed to resolve');
    await writeFile(leaf, 'export interface StackProps { restored?: boolean }');
    await waitFor(() => reloads() === 4);
    expect((await client.transformRequest(url('Stack.vue')))?.code).toContain('restored:');

    await writeFile(
      stack,
      component('StackProps').replace('Type update fixture', 'Edited template'),
    );
    await waitFor(() => send.mock.calls.some(([event]) => eventType(event) === 'update'));
    expect(reloads()).toBe(4);
  } finally {
    await server?.close();
    await rm(root, { recursive: true, force: true });
  }
}, 25_000);
