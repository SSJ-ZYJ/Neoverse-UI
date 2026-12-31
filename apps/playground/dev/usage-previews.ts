import { fileURLToPath } from 'node:url';
import { normalizePath, type Plugin } from 'vite';
import { adapterPackageNames } from '../src/content/playground-content.ts';
import { componentExamples } from '../src/features/usage/examples.ts';
import { standardUsage } from '../src/features/usage/standards.ts';
import { usageSource } from '../src/features/usage/usage.ts';
import { languageCodes } from '../src/runtime/preference-segments.ts';

/** Compile one shared preview. The editor runs either source file in its own sandbox. */
export function usagePreviews(): Plugin {
  const entry = 'virtual:usage-previews';
  const directory = normalizePath(
    fileURLToPath(new URL('../src/features/usage/', import.meta.url)),
  );
  const files = new Map<string, string>();
  const loaders: string[] = [];
  for (const locale of languageCodes) {
    const recipes = { ...componentExamples(locale), ...standardUsage(locale) };
    for (const [id, example] of Object.entries(recipes)) {
      if (!example) continue;
      const key = `${id}.${locale}`;
      const path = `${directory}${key}.recipe.vue`;
      const stylesheet = `import '${adapterPackageNames.vue}/index.css';\n`;
      files.set(path, usageSource(example, 'vue').replace(stylesheet, ''));
      loaders.push(`'${key}': () => import(${JSON.stringify(path)})`);
    }
  }
  return {
    name: 'playground-usage-previews',
    enforce: 'pre',
    resolveId(id) {
      if (id === entry) return `\0${entry}`;
      if (files.has(id)) return id;
    },
    load(id) {
      if (id === `\0${entry}`) return `export default {${loaders.join(',\n')}};`;
      return files.get(id);
    },
  };
}
