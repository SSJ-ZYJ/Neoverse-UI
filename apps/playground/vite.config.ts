import { existsSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';
import { defineConfig, normalizePath, type Plugin } from 'vite';
import { playgroundCssPath, seedPlaygroundCss } from '../../scripts/dev/playground-css.ts';
import { componentApi } from './dev/component-api.ts';
import { editorRuntime } from './dev/editor-runtime.ts';
import { usagePreviews } from './dev/usage-previews.ts';
import { playgroundVueCompiler, playgroundVueTypeUpdates } from './dev/vue-type-updates.ts';
import type * as PlaygroundDocument from './src/app/playground-document';

const playgroundDocuments = (): Plugin => ({
  name: 'playground-documents',
  async configureServer(server) {
    if (!existsSync(playgroundCssPath)) await seedPlaygroundCss();
    const assets = {
      stylesheet: `/@fs/${normalizePath(playgroundCssPath)}`,
      workspaceStylesheet: '/src/styles/workspace.css',
      playground: '/src/main.ts',
      'react-fixture': '/src/react-fixture.tsx',
    };

    server.middlewares.use(async (request, response, next) => {
      const url = new URL(request.url ?? '/', 'http://localhost');
      if (url.pathname === '/__playground-health') {
        response.setHeader('cache-control', 'no-store');
        response.setHeader('content-type', 'application/json; charset=utf-8');
        response.end(JSON.stringify({ service: 'neoverse-ui-playground', status: 'ok' }));
        return;
      }
      if (!['/', '/playground', '/playground/', '/frame', '/react-fixture'].includes(url.pathname))
        return next();
      try {
        // Resolve catalogue SFC imports through Vite, not the Node config loader.
        const { resolvePlaygroundDocument } = (await server.ssrLoadModule(
          '/src/app/playground-document.ts',
        )) as typeof PlaygroundDocument;
        const page = resolvePlaygroundDocument(url, assets);
        if (!page) return next();
        if ('error' in page) {
          response.statusCode = 400;
          response.setHeader('content-type', 'text/plain; charset=utf-8');
          response.end(page.error);
          return;
        }
        const html = await server.transformIndexHtml(url.pathname, page.html, request.url);
        response.setHeader('cache-control', 'no-cache');
        response.setHeader('content-type', 'text/html; charset=utf-8');
        response.end(html);
      } catch (error) {
        next(error);
      }
    });
  },
});

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/assets/' : '/',
  appType: 'custom',
  plugins: [
    usagePreviews(),
    componentApi(),
    editorRuntime(),
    // Keep the native landmark even though Vue's HTML tag registry omits it.
    vue({
      ...(command === 'serve' && { compiler: playgroundVueCompiler }),
      template: { compilerOptions: { isCustomElement: (tag) => tag === 'search' } },
    }),
    command === 'serve' &&
      playgroundVueTypeUpdates(fileURLToPath(new URL('../../packages/vue/src', import.meta.url))),
    command === 'serve' && react(),
    command === 'serve' && playgroundDocuments(),
  ],
  server: {
    port: Number(process.env.PORT ?? 3000),
  },
  resolve: {
    // Serve workspace sources directly so component edits reach Vite's module graph.
    alias: {
      '@neoverse-ui/glass-runtime': fileURLToPath(
        new URL('../../packages/glass-runtime/src/index.ts', import.meta.url),
      ),
      '@neoverse-ui/motion': fileURLToPath(
        new URL('../../packages/motion/src/index.ts', import.meta.url),
      ),
      '@neoverse-ui/overlay-runtime': fileURLToPath(
        new URL('../../packages/overlay-runtime/src/index.ts', import.meta.url),
      ),
      '@neoverse-ui/react': fileURLToPath(
        new URL('../../packages/react/src/index.tsx', import.meta.url),
      ),
      '@neoverse-ui/tokens': fileURLToPath(
        new URL('../../packages/tokens/src/index.ts', import.meta.url),
      ),
      '@neoverse-ui/vue': fileURLToPath(
        new URL('../../packages/vue/src/index.ts', import.meta.url),
      ),
    },
  },
  build: {
    outDir: fileURLToPath(new URL('./dist/assets', import.meta.url)),
    rolldownOptions: {
      input: {
        playground: fileURLToPath(new URL('./src/main.ts', import.meta.url)),
        'react-fixture': fileURLToPath(new URL('./src/react-fixture.tsx', import.meta.url)),
        workspace: fileURLToPath(new URL('./src/styles/workspace.css', import.meta.url)),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        // Bun serves these two stylesheets by name. The static exporter fingerprints them
        // alongside the JS entries; Vite must version assets referenced inside JS and CSS.
        assetFileNames: ({ names }) =>
          names.includes('workspace.css') || names.includes('playground.css')
            ? '[name][extname]'
            : '[name]-[hash][extname]',
        // Modules, heavy previews, and React runtime dependencies load dynamically.
        // Keep shared framework runtimes in cacheable chunks across routes.
        codeSplitting: {
          groups: [
            {
              name: 'vue-runtime',
              test: /node_modules[\\/]@vue[\\/](runtime-|shared|reactivity)/,
            },
            {
              name: 'react-runtime',
              test: /node_modules[\\/](?:react|react-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
}));
