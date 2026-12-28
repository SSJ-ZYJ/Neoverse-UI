import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import postcss, { type AtRule } from 'postcss';
import { compile, Polyfills } from 'tailwindcss';
import { materialRecipes, materialScopeCss } from './material-recipes.js';

const packageDirectory = new URL('../', import.meta.url);
const sourceDirectory = new URL('src/', packageDirectory);
const source = new URL('theme.css', sourceDirectory);
const componentsSource = new URL('components.css', sourceDirectory);
const outputDirectory = new URL('dist/', packageDirectory);
const output = new URL('theme.css', outputDirectory);
const componentsOutput = new URL('components.css', outputDirectory);
const proseSource = new URL('components/prose/prose.css', sourceDirectory);
const proseLinksSource = new URL('components/prose/links.css', sourceDirectory);
const calloutSource = new URL('components/prose/callout.css', sourceDirectory);
const codeBlockSource = new URL('components/prose/code-block.css', sourceDirectory);
const dividerSource = new URL('components/prose/divider.css', sourceDirectory);
const tableSource = new URL('components/display/table.css', sourceDirectory);
const disclosureSource = new URL('components/display/disclosure.css', sourceDirectory);
const proseOutput = new URL('prose.css', outputDirectory);
await mkdir(outputDirectory, { recursive: true });
let themeCss = await Bun.file(source).text();
// Inline private sources at their import position; only components.css ships separately.
for (const [statement, fileName] of themeCss.matchAll(/^@import '\.\/([^']+\.css)';$/gm)) {
  if (fileName === undefined || fileName === 'components.css') continue;
  const css = await Bun.file(new URL(fileName, sourceDirectory)).text();
  themeCss = themeCss.replace(statement, () => css.trimEnd());
}

const componentFacade = await Bun.file(componentsSource).text();
const componentImports = [...componentFacade.matchAll(/^@import ['"]([^'"]+)['"];?$/gm)];

if (!componentImports.some(([, specifier]) => specifier?.startsWith('./'))) {
  throw new Error('Tailwind component facade does not import any component stylesheets.');
}

const componentCss = (
  await Promise.all(
    componentImports.map(([statement, specifier]) =>
      specifier?.startsWith('./')
        ? Bun.file(new URL(specifier, sourceDirectory)).text()
        : statement,
    ),
  )
).join('\n\n');

const theme = materialRecipes(themeCss);
const components = `${materialRecipes(componentCss)}\n\n${materialScopeCss}\n`;

// Only the lab needs a local equivalent of the browser preference. Keep the
// rules in their original layers, scopes, feature queries and cascade order.
const preview = postcss.parse(theme.replace("@import './components.css';", () => components));
const reduced = '(prefers-reduced-transparency: reduce)';
const container = { name: 'container', params: 'nv-reduced (min-width: 0px)' };
preview.walkAtRules('media', (rule) => {
  if (!rule.params.includes('prefers-reduced-transparency')) return;
  if (rule.params.split(',').some((condition) => condition.trim() === reduced)) {
    const local = rule.cloneAfter(container);
    // The lab simulates opacity, not system-only fallback strokes.
    local.walkDecls('border-color', (decl) => {
      decl.remove();
    });
  } else if (
    rule.params.includes('(prefers-reduced-transparency: no-preference)') ||
    rule.params === `not ${reduced}` ||
    rule.params.includes(`(not ${reduced})`)
  ) {
    // A negated condition is parenthesized when combined with another feature.
    // Keep the media query intact and exclude only the local reduced preview.
    rule.walkRules((style) => {
      style.selectors = style.selectors.map((selector) =>
        selector.replace(/(?=::|$)/, ':where(:not(.playground-reduced-transparency-preview *))'),
      );
    });
  } else {
    throw new Error(`Unsupported transparency query: ${rule.params}`);
  }
});

// Tailwind emits one feature query per color mix. Repeating the material
// owner selector for every token makes a palette or language change expensive.
// Compile the Lab's Motion import first so Tailwind still owns every fallback.
const motionImport = "'@neoverse-ui/motion/css'";
const motion = await compile(`@import ${motionImport}; @tailwind utilities;`, {
  base: import.meta.dir,
  polyfills: Polyfills.ColorMix,
  async loadStylesheet(id, base) {
    const path = Bun.resolveSync(id, base);
    return { path, base: dirname(path), content: await Bun.file(path).text() };
  },
});
const foundation = postcss.parse(motion.build([]));
const fallbacks = postcss.atRule({ name: 'layer', params: 'neoverse.tokens' });
foundation.walkAtRules('layer', (layer) => {
  if (layer.params !== 'neoverse.tokens') return;
  layer.walkAtRules('media', (rule) => {
    if (rule.params.includes(reduced)) fallbacks.append(rule.clone(container));
  });
  layer.walkRules((rule) => {
    // Only move overrides past independent, unique custom properties.
    // Leave mixed rules and any intentional redeclarations in source order.
    const names = new Set<string>();
    const overrides: AtRule[] = [];
    for (const node of rule.nodes) {
      if (node.type === 'decl' && node.prop.startsWith('--') && !names.has(node.prop)) {
        names.add(node.prop);
      } else if (
        node.type === 'atrule' &&
        node.name === 'supports' &&
        node.params === '(color: color-mix(in lab, red, red))' &&
        node.nodes?.every((entry) => entry.type === 'decl' && names.has(entry.prop))
      ) {
        overrides.push(node);
      } else return;
    }
    const first = overrides[0];
    if (!first || overrides.length === 1) return;
    for (const block of overrides) {
      if (block === first) continue;
      block.each((entry) => {
        first.append(entry);
      });
      block.remove();
    }
    rule.append(first.remove());
  });
});
preview.walkAtRules('import', (rule) => {
  if (rule.params === motionImport) rule.replaceWith(foundation);
});
preview.append(fallbacks);

await Promise.all([
  Bun.write(output, theme),
  Bun.write(componentsOutput, `${components}\n`),
  Bun.write(new URL('preview-theme.css', outputDirectory), preview.toString()),
  Bun.write(
    proseOutput,
    materialRecipes(
      [
        await Bun.file(tableSource).text(),
        await Bun.file(disclosureSource).text(),
        await Bun.file(proseSource).text(),
        await Bun.file(proseLinksSource).text(),
        await Bun.file(calloutSource).text(),
        await Bun.file(codeBlockSource).text(),
        await Bun.file(dividerSource).text(),
      ].join('\n\n'),
    ),
  ),
]);
