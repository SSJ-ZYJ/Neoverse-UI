import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { build, type Plugin } from 'vite';

// A sandboxed srcdoc has no origin. Bundle its dependencies together rather than
// granting it same-origin access to the live site or fetching modules from a CDN.
async function bundle(alias: Record<string, string>) {
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    plugins: [vue()],
    resolve: { alias },
    // The sandbox ships production React even when the outer Vite server is in dev mode.
    oxc: { jsx: { development: false } },
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      write: false,
      lib: {
        entry: fileURLToPath(new URL('../src/features/editor/sandbox.ts', import.meta.url)),
        formats: ['iife'],
        name: 'PlaygroundRuntime',
      },
    },
  });
  const output = Array.isArray(result) ? result[0] : result;
  if (!output || !('output' in output)) throw new Error('Missing editor runtime output');
  const script = output.output.find((part) => part.type === 'chunk' && part.isEntry);
  if (!script || script.type !== 'chunk') throw new Error('Missing editor runtime entry');
  return `export default ${JSON.stringify(script.code)}`;
}

export function editorRuntime(): Plugin {
  const id = 'virtual:editor-runtime';
  let alias: Record<string, string>;
  return {
    name: 'playground-editor-runtime',
    configResolved(config) {
      alias = Object.fromEntries(
        config.resolve.alias
          .filter(({ find }) => typeof find === 'string' && find.startsWith('@neoverse-ui/'))
          .map(({ find, replacement }) => [find, replacement]),
      );
    },
    resolveId(source) {
      if (source === id) return `\0${id}`;
    },
    load(source) {
      if (source !== `\0${id}`) return;
      this.addWatchFile(
        fileURLToPath(new URL('../src/features/editor/sandbox.ts', import.meta.url)),
      );
      return bundle(alias);
    },
  };
}
