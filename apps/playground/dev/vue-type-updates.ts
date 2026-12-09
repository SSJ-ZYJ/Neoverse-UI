import { type EnvironmentModuleNode, normalizePath, type Plugin } from 'vite';
import * as compiler from 'vue/compiler-sfc';

export const playgroundVueCompiler = compiler;

export function playgroundVueTypeUpdates(source: string): Plugin {
  const root = normalizePath(source);
  const barrel = `${root}/types.ts`;
  const types = `${root}/types`;
  let reload: ReturnType<typeof setTimeout> | undefined;

  return {
    name: 'playground-vue-type-updates',
    apply: 'serve',
    configureServer(server) {
      // Type-only imports outside the Playground root do not enter Vite's runtime graph.
      server.watcher.add([barrel, types]);
    },
    hotUpdate: {
      order: 'pre',
      handler({ file }) {
        const environment = this.environment;
        if (
          environment.name !== 'client' ||
          (file !== barrel && !(file.startsWith(`${types}/`) && file.endsWith('.ts')))
        ) {
          return;
        }

        // Vue caches the materialized exports as well as the leaf type scope.
        compiler.invalidateTypeCache(file);
        compiler.invalidateTypeCache(barrel);
        clearTimeout(reload);
        reload = setTimeout(() => {
          // Unchanged SFC text can still hold a previously resolved props AST.
          compiler.parseCache.clear();
          const graph = environment.moduleGraph;
          const seen = new Set<EnvironmentModuleNode>();
          for (const [path, modules] of graph.fileToModulesMap) {
            if (!path.startsWith(`${root}/`) || !path.endsWith('.vue')) continue;
            for (const module of modules) graph.invalidateModule(module, seen);
          }
          // Failed SFC transforms may not have registered their type dependencies.
          environment.hot.send({ type: 'full-reload' });
        }, 75);
        return [];
      },
    },
    closeBundle() {
      clearTimeout(reload);
    },
  };
}
