import { mkdir } from 'node:fs/promises';
import { materialRecipes } from './material-recipes.js';

const packageDirectory = new URL('../', import.meta.url);
const sourceDirectory = new URL('src/', packageDirectory);
const source = new URL('theme.css', sourceDirectory);
const componentsSource = new URL('components.css', sourceDirectory);
const outputDirectory = new URL('dist/', packageDirectory);
const output = new URL('theme.css', outputDirectory);
const componentsOutput = new URL('components.css', outputDirectory);
const proseSource = new URL('components/prose/prose.css', sourceDirectory);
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

await Promise.all([
  Bun.write(output, materialRecipes(themeCss)),
  Bun.write(componentsOutput, `${materialRecipes(componentCss)}\n`),
  Bun.write(
    proseOutput,
    materialRecipes(
      [
        await Bun.file(tableSource).text(),
        await Bun.file(disclosureSource).text(),
        await Bun.file(proseSource).text(),
        await Bun.file(calloutSource).text(),
        await Bun.file(codeBlockSource).text(),
        await Bun.file(dividerSource).text(),
      ].join('\n\n'),
    ),
  ),
]);
