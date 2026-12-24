import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dir, '../..');
const errors: string[] = [];
// Each recipe owns these public declarations. Where the value is part of the
// contract, also verify the alias or scale rather than just the property name.
const owners = new Map<string, Record<string, string | null>>([
  ['actions/button.css', { 'control-primary-background': null }],
  ['actions/action.css', { 'action-height-md': null }],
  ['navigation/navigation-item.css', { 'navigation-item-active-background': null }],
  ['navigation/breadcrumb.css', { 'breadcrumb-link-foreground': null }],
  ['navigation/segmented-control.css', { 'control-segmented-background-color': null }],
  ['feedback/status-indicator.css', { 'status-indicator-dot-size-sm': null }],
  ['feedback/badge.css', { 'badge-background': null }],
  ['feedback/notice.css', { 'notice-neutral-background': null }],
  ['feedback/skeleton.css', { 'skeleton-fill': null }],
  ['overlays/tooltip.css', { 'tooltip-radius': null }],
  ['overlays/drawer.css', { 'drawer-width': null, 'drawer-inset': null }],
  [
    'overlays/overlay.css',
    { 'overlay-item-hover-background': 'var(--neoverse-control-ghost-hover-background)' },
  ],
  ['surfaces/scrollbar.css', { 'scrollbar-immersive-size': null }],
  [
    'surfaces/control-surface.css',
    {
      'control-surface-padding': null,
      'control-surface-padding-inline': 'var(--neoverse-control-surface-padding)',
      'control-surface-scale-md': '1.08',
      'control-surface-scale-lg': '1.18',
      'dock-scale-md': '1.1',
      'dock-scale-lg': '1.3',
      'dock-radius': 'var(--neoverse-radius-card)',
    },
  ],
  [
    'forms/form-control.css',
    {
      'form-control-background': null,
      'input-step-hover-background': 'var(--neoverse-control-ghost-hover-background)',
      'input-step-active-background': 'var(--neoverse-control-ghost-active-background)',
      'select-option-hover-background': 'var(--neoverse-control-ghost-hover-background)',
    },
  ],
  ['display/data/table.css', { 'table-background': null }],
  ['display/content/disclosure.css', { 'disclosure-background': null }],
  ['display/content/prose.css', { 'prose-quote-background': null }],
]);

for (const directory of ['packages/tokens/src/components', 'packages/tailwind/src/components']) {
  for (const file of await readdir(resolve(root, directory), { recursive: true })) {
    if (!file.endsWith('.css')) continue;
    const recipe = file.replaceAll('\\', '/');
    const path = `${directory}/${recipe}`;
    const source = (await Bun.file(resolve(root, path)).text()).replace(/\/\*[\s\S]*?\*\//g, '');
    const required = directory.includes('/tokens/') && owners.get(recipe);
    if (required) {
      for (const [name, value] of Object.entries(required)) {
        const property = `--neoverse-${name}`;
        const declaration = source.match(new RegExp(`${property}\\s*:\\s*([^;}]+)`));
        if (!declaration) errors.push(`${path}: missing ${property}`);
        else if (value !== null && declaration[1]?.replace(/\s/g, '') !== value)
          errors.push(`${path}: ${property} must resolve to ${value}`);
      }
      owners.delete(recipe);
    }
    if (
      directory.includes('/tokens/') &&
      /(?:color-mix|rgba?|hsla?|(?:radial|linear)-gradient)\(/.test(source)
    ) {
      errors.push(`${path}: component token must alias a shared recipe`);
    }
    const forbidden = [
      /blur\(\s*\d/,
      /--[\w-]*(?:transparency|alpha|blur|saturation)\s*:\s*\d+(?:\.\d+)?(?:%|px)/,
      /(?:^|[;{}\s])(?:--[\w-]*opacity|opacity)\s*:\s*(?:0?\.\d+|[1-9]\d?%)/,
      /(?:rgb|hsl)a?\([^;]*\/\s*\d+(?:\.\d+)?%/,
      /var\(--neoverse-color-[\w-]+\)\s+\d+(?:\.\d+)?%/,
    ];
    for (const pattern of forbidden) {
      if (pattern.test(source))
        errors.push(`${path}: independent optical value (${pattern.source})`);
    }
  }
}

for (const recipe of owners.keys()) errors.push(`Missing component token recipe: ${recipe}`);

// Adapter styles must consume the same vocabulary. Geometry and 0/1 visibility
// remain valid; translucent colors and numeric blur/intensity are not.
for (const directory of ['packages/vue/src', 'packages/react/src']) {
  for (const file of await readdir(resolve(root, directory), { recursive: true })) {
    if (!/\.(?:vue|tsx?|css)$/.test(file) || /\.test\./.test(file)) continue;
    const path = `${directory}/${file}`;
    const source = await Bun.file(resolve(root, path)).text();
    if (/blur\(\s*\d|(?:rgb|hsl)a?\([^)]*\/\s*\d|opacity\s*:\s*0\.\d/.test(source)) {
      errors.push(`${path}: adapter must consume shared optical roles`);
    }
    if (
      /\bmaterial-auto\b|\bmaterial-solid-(?:control|raised|group|inset|overlay)\b/.test(source)
    ) {
      errors.push(`${path}: emit a surface role instead of legacy automatic material classes`);
    }
    if (/^packages\/(?:vue|react)\/src\/components\b/.test(path.replaceAll('\\', '/'))) {
      if (/\bmaterial-glass-(?:subtle|elevated|immersive)\b/.test(source)) {
        errors.push(`${path}: compose Glass utilities with getSurfaceClass, not literal classes`);
      }
    }
  }
}

for (const theme of ['light', 'dark']) {
  const path = `packages/tokens/src/themes/${theme}.css`;
  const source = await Bun.file(resolve(root, path)).text();
  if (
    /--neoverse-material-(?:filter|transparency)-(?:subtle|elevated|immersive)\s*:/.test(source)
  ) {
    errors.push(`${path}: themes may change tint, not tier blur/filter/alpha`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Material standards passed: component optics use shared material/effect roles.');
