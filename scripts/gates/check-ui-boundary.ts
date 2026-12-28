#!/usr/bin/env bun
import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const rules: readonly [string, RegExp, string][] = [
  [
    'duplicate-skeleton-material',
    /--neoverse-skeleton-[\w-]+|@keyframes\s+[\w-]*skeleton[\w-]*/gi,
    'Use UiSkeleton; the application owns placeholder geometry only.',
  ],
  ['removed-glass-wrapper', /\bUiGlassSurface\b/g, 'Use UiCard or UiSurface.'],
  [
    'material-class-leak',
    /(?<![\w-])material-(?:glass|role)-[\w-]+\b/g,
    'Use a public surface preset or getSurfaceClass.',
  ],
  ['material-token-leak', /--neoverse-material-[\w-]+/g, 'Use public semantic tokens.'],
  ['glass-runtime-attribute-leak', /data-neoverse-glass-[\w-]+/g, 'Use semantic surface props.'],
  ['removed-glass-card-surface', /\bsurface\s*=\s*["']glass-card["']/g, 'Use glass-elevated.'],
  [
    'removed-typography-token',
    /--neoverse-typography-(?:display|heading|subtitle|body|label)-(?:size|line-height|weight|letter-spacing)\b/g,
    'Use a named typography scale such as body-md.',
  ],
  [
    'removed-motion-api',
    /\b(?:motionTransitions|MotionTransition)\b|--neoverse-motion-micro-[\w-]+/g,
    'Use motionRoles, MotionRole or feedback, state and spatial tokens.',
  ],
  [
    'bottom-dock-component-internal-override',
    /\.bottom-dock(?:__[\w-]+)?[^,{}]*\.ui-(?:dock|control-surface|button|navigation-item|segmented-control)(?:__[\w-]+)?\b/g,
    'Set placement on the outer container; use UiDock for control geometry.',
  ],
  ['raw-backdrop-filter', /\b(?:-webkit-)?backdrop-filter\s*:/g, 'Use a shared material surface.'],
  [
    'button-internal-token-override',
    /--neoverse-control-button-[\w-]+\s*:/g,
    'Use public button sizes, variants and surfaces.',
  ],
];

/** Report consumer dependencies on removed APIs or private implementation details */
export function uiBoundaryIssues(file: string, source: string): string[] {
  const issues: string[] = [];
  for (const [id, pattern, message] of rules) {
    let line = 1;
    let cursor = 0;
    for (const match of source.matchAll(pattern)) {
      // Sampling is a public surface switch, not private renderer state.
      if (id === 'glass-runtime-attribute-leak' && match[0] === 'data-neoverse-glass-sampling')
        continue;
      for (; cursor < match.index; cursor++) if (source[cursor] === '\n') line++;
      issues.push(`${file}:${line} [${id}] ${message} Found: ${JSON.stringify(match[0])}`);
    }
  }
  return issues;
}

/** Require positive intrinsic sizing and selector support, not just the grid fallback */
export function disclosureQuery(params: string): boolean {
  return (
    /\bselector\(\s*::details-content\s*\)/.test(params) &&
    /\(\s*interpolate-size\s*:\s*allow-keywords\s*\)/.test(params) &&
    /\band\b/.test(params) &&
    !/\b(?:not|or)\b/.test(params)
  );
}

type PostcssOptions = {
  plugins: Record<string, unknown>;
  order: string[] | ((names: string[]) => string[]);
};

async function checkConsumerCss(root: string, path: string) {
  const load = (name: string) => import(pathToFileURL(Bun.resolveSync(name, root)).href);
  const manifest = await Bun.file(join(root, 'package.json')).json();
  const nuxt =
    manifest.dependencies?.nuxt || manifest.devDependencies?.nuxt
      ? await (await load('nuxt/kit')).loadNuxt({ cwd: root, dev: false, ready: false })
      : undefined;
  try {
    const plugins = [];
    if (nuxt) {
      const { plugins: settings, order }: PostcssOptions = nuxt.options.postcss;
      const names = typeof order === 'function' ? order(Object.keys(settings)) : order;
      for (const name of names) {
        if (!settings[name]) continue;
        const plugin = await load(name);
        plugins.push((plugin.default ?? plugin)(settings[name]));
      }
    } else {
      plugins.push((await load('autoprefixer')).default());
    }
    const postcss = (await load('postcss')).default;
    const source = await Bun.file(path).text();
    const result = await postcss(plugins).process(source, { from: path });
    let found = false;
    result.root.walkAtRules('supports', (rule: { params: string }) => {
      if (disclosureQuery(rule.params)) found = true;
    });
    if (!found) throw new Error(`${path}:1 Production CSS lost the Disclosure feature query.`);
  } finally {
    await nuxt?.close();
  }
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: {
      consumer: { type: 'string', default: '.' },
      source: { type: 'string' },
      css: { type: 'string' },
      'source-only': { type: 'boolean' },
    },
  });
  const root = resolve(values.consumer);
  const directory = resolve(root, values.source ?? (existsSync(join(root, 'app')) ? 'app' : 'src'));
  const sources = new Bun.Glob('**/*.{css,vue,ts,tsx,js,jsx,scss,svelte,astro,html}');
  let count = 0;
  for await (const file of sources.scan({ cwd: directory, onlyFiles: true })) {
    if (file.split(/[\\/]/).includes('node_modules')) continue;
    const path = join(directory, file);
    const issues = uiBoundaryIssues(
      relative(root, path).replaceAll('\\', '/'),
      await Bun.file(path).text(),
    );
    count++;
    for (const issue of issues) console.error(issue);
    if (issues.length) process.exitCode = 1;
  }
  if (!count) throw new Error(`No consumer sources in ${directory}`);
  if (!values['source-only']) {
    const path = values.css
      ? resolve(root, values.css)
      : Bun.resolveSync('@neoverse-ui/tailwind/index.css', root);
    await checkConsumerCss(root, path);
  }
  if (!process.exitCode) {
    console.log(
      `UI boundary passed: ${count} source files${values['source-only'] ? '' : ' and production CSS'}.`,
    );
  }
}
