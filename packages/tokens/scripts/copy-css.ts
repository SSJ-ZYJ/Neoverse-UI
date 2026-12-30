import { mkdir } from 'node:fs/promises';

const packageDirectory = new URL('../', import.meta.url);
const sourceDirectory = new URL('src/', packageDirectory);
const sourceFiles = [
  'foundation/fonts.css',
  'foundation/primitives.css',
  'materials/glass.css',
  'materials/solid.css',
  'materials/frosted.css',
  'foundation/motion.css',
  'foundation/typography.css',
  'foundation/geometry.css',
  'foundation/layout.css',
  'components/layout/split-pane.css',
  'components/actions/shared-control.css',
  'components/actions/button.css',
  'components/actions/action.css',
  'components/navigation/navigation-item.css',
  'components/navigation/breadcrumb.css',
  'components/surfaces/control-surface.css',
  'components/feedback/status-indicator.css',
  'components/navigation/segmented-control.css',
  'components/navigation/tabs.css',
  'components/display/avatar.css',
  'components/display/profile-card.css',
  'components/navigation/pagination.css',
  'components/feedback/badge.css',
  'components/feedback/notice.css',
  'components/display/empty-state.css',
  'components/overlays/tooltip.css',
  'components/feedback/skeleton.css',
  'components/surfaces/scrollbar.css',
  'components/surfaces/scroll-area.css',
  'components/display/data/table.css',
  'components/display/data/data-table.css',
  'components/display/data/detail-list.css',
  'components/display/data/distribution.css',
  'components/display/content/disclosure.css',
  'components/display/content/prose.css',
  'components/display/content/code-block.css',
  'components/navigation/toc.css',
  'components/navigation/tree.css',
  'components/navigation/sidebar.css',
  'components/overlays/command.css',
  'components/overlays/hover-card.css',
  'components/overlays/image-preview.css',
  'components/display/progress.css',
  'components/display/spinner.css',
  'components/display/tag.css',
  'components/display/carousel.css',
  'components/terminal/terminal.css',
  'components/forms/combobox.css',
  'components/forms/date-picker.css',
  'components/forms/time-picker.css',
  'components/forms/file-upload.css',
  'components/forms/form-control.css',
  'components/forms/multiselect.css',
  'components/forms/slider.css',
  'components/forms/otp-input.css',
  'components/forms/input-group.css',
  'components/forms/search-box.css',
  'components/overlays/overlay.css',
  'components/overlays/drawer.css',
  'components/overlays/context-menu.css',
  'semantic/semantic.css',
  'semantic/effects.css',
  'semantic/material-effects.css',
  'semantic/effect-fallbacks.css',
  'semantic/surface-effects.css',
  'semantic/prose-effects.css',
  'semantic/control-effects.css',
  'semantic/scrollbar-effects.css',
] as const;
const lightSource = new URL('themes/light.css', sourceDirectory);
const darkSources = ['themes/dark.css', 'themes/dark-glass.css'];
const outputDirectory = new URL('dist/', packageDirectory);
const output = new URL('tokens.css', outputDirectory);

const extractCanonicalBody = (source: string, marker: string, label: string): string => {
  const markerIndex = source.indexOf(marker);
  const openingBrace = source.indexOf('{', markerIndex);

  if (markerIndex < 0 || openingBrace < 0) {
    throw new Error(`${label} theme source is missing the canonical declaration body.`);
  }

  let depth = 0;
  for (let index = openingBrace; index < source.length; index += 1) {
    if (source[index] === '{') {
      depth += 1;
    } else if (source[index] === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(openingBrace + 1, index).trim();
      }
    }
  }

  throw new Error(`${label} theme source has an unclosed canonical declaration body.`);
};

const indent = (source: string, spaces: number): string => {
  const prefix = ' '.repeat(spaces);
  return source
    .split('\n')
    .map((line) => (line.length === 0 ? line : `${prefix}${line}`))
    .join('\n');
};

export const renderLightTheme = (source: string): string => {
  const body = extractCanonicalBody(source, '@neoverse-light-tokens', 'Light');

  return `@layer neoverse.tokens {
  :root:not([data-theme]),
  :root[data-theme='light'] {
${indent(body, 4)}
  }

  @media (prefers-color-scheme: light) {
    :root[data-theme='system'] {
${indent(body, 6)}
    }
  }
}`;
};

export const renderDarkTheme = (source: string): string => {
  const body = extractCanonicalBody(source, '@neoverse-dark-tokens', 'Dark');

  return `@layer neoverse.tokens {
  @media (prefers-color-scheme: dark) {
    :root[data-theme='system'],
    :root:not([data-theme]) {
${indent(body, 6)}
    }
  }

  :root[data-theme='dark'] {
${indent(body, 4)}
  }
}`;
};

const sourceParts: string[] = [];
for (const fileName of sourceFiles) {
  sourceParts.push(await Bun.file(new URL(fileName, sourceDirectory)).text());
}
sourceParts.push(renderLightTheme(await Bun.file(lightSource).text()));
const darkBodies = await Promise.all(
  darkSources.map(async (name) =>
    extractCanonicalBody(
      await Bun.file(new URL(name, sourceDirectory)).text(),
      '@neoverse-dark-tokens',
      name,
    ),
  ),
);
sourceParts.push(renderDarkTheme(`@neoverse-dark-tokens {\n  ${darkBodies.join('\n\n  ')}\n}`));
const source = sourceParts.join('\n\n');

await mkdir(outputDirectory, { recursive: true });
await Bun.write(output, `${source}\n`);
