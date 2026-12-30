import { expect, test } from 'bun:test';
import { cssVariables } from '../index.js';
import {
  readBuiltTokenCss,
  readDarkTokenCss,
  readTokenCss as source,
} from './css-helpers.test-support.js';

const glassSurfaces = () =>
  Bun.file(new URL('../../../tailwind/src/materials/glass-surfaces.css', import.meta.url)).text();

const collectValues = (record: unknown): string[] => {
  if (typeof record === 'string') return [record];
  if (record !== null && typeof record === 'object') {
    return Object.values(record).flatMap((entry) => collectValues(entry));
  }
  return [];
};

test('publishes three monotonic tiers with exactly one background alpha', async () => {
  const material = (await source('materials/glass.css')).replace(/\s+/g, ' ');
  for (const [tier, size, blur] of [
    ['subtle', 'sm', 12],
    ['elevated', 'md', 18],
    ['immersive', 'lg', 24],
  ] as const) {
    expect(material).toContain(`--neoverse-material-blur-${size}: ${blur}px;`);
    expect(material).toContain(
      `--neoverse-material-glass-${tier}-tint: var(--neoverse-material-glass-base-tint);`,
    );
    expect(material).toContain(
      `var(--neoverse-material-glass-${tier}-tint) var(--neoverse-material-glass-${tier}-transparency), transparent`,
    );
  }
});

test('light keeps the restored 0.2.0 edge inputs with a softer surface alpha', async () => {
  const light = await source('themes/light.css');
  const dark = await readDarkTokenCss();
  expect(light).toContain('--neoverse-material-edge-refraction-gain: 1;');
  expect(dark).toContain('--neoverse-material-edge-refraction-gain: 1;');
  for (const [tier, compactOpacity, surfaceOpacity, carrier] of [
    ['subtle', 0.16, 0.36, 22],
    ['elevated', 0.22, 0.38, 24],
    ['immersive', 0.14, 0.4, 18],
  ] as const) {
    expect(light).toContain(
      `--neoverse-material-edge-refraction-opacity-${tier}: ${compactOpacity};`,
    );
    expect(light).toContain(`--neoverse-surface-glass-${tier}-edge-opacity: ${surfaceOpacity};`);
    expect(light).toContain(`--neoverse-material-edge-refraction-chroma-${tier}: 1;`);
    expect(light.replace(/\s+/g, ' ')).toContain(
      `--neoverse-material-edge-refraction-carrier-${tier}: color-mix( in srgb, var(--neoverse-color-border-default) ${carrier}%, transparent );`,
    );
  }
});

test('theme tints and command decoration follow shared material roles', async () => {
  for (const theme of ['light', 'dark']) {
    const css = await source(`themes/${theme}.css`);
    expect(css).toMatch(/--neoverse-material-glass-base-tint:\s*rgb\(\d+ \d+ \d+\);/);
    expect(css).not.toMatch(/--neoverse-control-button-(?:filter|filled-fill)\s*:/);
    if (theme === 'dark') {
      expect(css).toMatch(
        /--neoverse-control-button-filled-background:\s*var\(--neoverse-effect-command-rest-field-dark\);/,
      );
      expect(css).toMatch(
        /--neoverse-control-primary-background:\s*var\(--neoverse-effect-primary-rest-field-dark\);/,
      );
    }
  }
});

test('dependent recipes compose at local material owners for consumer overrides', async () => {
  const effects = await source('semantic/material-effects.css');
  expect(effects).toContain(':where(');
  expect(effects).toContain('.ui-input');
  expect(effects).toContain('.ui-skeleton');
  for (const role of [
    '.material-role-control',
    '.material-role-panel',
    '.material-role-group',
    '.material-role-field',
    '.material-role-overlay',
    '.material-role-compact-overlay',
    '.material-role-table',
  ]) {
    expect(effects).toContain(role);
  }
  for (const tier of ['subtle', 'elevated', 'immersive']) {
    expect(effects).toContain(`var(--neoverse-material-glass-${tier}-blur)`);
    expect(effects).toContain(`var(--neoverse-material-glass-${tier}-transparency)`);
  }

  const css = await glassSurfaces();
  expect(css).toContain("[data-neoverse-glass-renderer='webgl'] :is(:popover-open, :modal) *");
});

test('semantic effects share one disabled and loading vocabulary', async () => {
  const components = [
    'actions/button',
    'navigation/segmented-control',
    'forms/form-control',
    'overlays/overlay',
  ];
  for (const name of components) {
    const css = await source(`components/${name}.css`);
    expect(css).toContain('var(--neoverse-effect-disabled-content-opacity)');
  }
  const status = await source('components/feedback/status-indicator.css');
  expect(status).toContain('var(--neoverse-effect-pulse-mid-opacity)');
});

test('reduced transparency disables backdrop sampling', async () => {
  const css = await glassSurfaces();
  const reduced = css.slice(css.indexOf('@media (prefers-reduced-transparency: reduce)'));

  expect(reduced).toContain('-webkit-backdrop-filter: none;');
  expect(reduced).toContain('backdrop-filter: none;');
});

test('publishes mapped variables and resolves material and control effect references', async () => {
  const built = await readBuiltTokenCss();
  const definedTokens = new Set(
    Array.from(built.matchAll(/^\s*(--neoverse-[\w-]+)\s*:/gm), (match) => match[1]),
  );
  const missing = collectValues(cssVariables).filter((name) => !definedTokens.has(name));
  expect(missing, 'Public variables missing from tokens.css').toEqual([]);

  for (const file of [
    'materials/solid.css',
    'materials/frosted.css',
    'semantic/control-effects.css',
  ]) {
    const css = await source(file);
    const references = [...css.matchAll(/var\((--neoverse-[\w-]+)\)/g)].map((match) => match[1]);
    const unresolved = [...new Set(references.filter((name) => !definedTokens.has(name)))];
    expect(unresolved, `Unresolved token references in ${file}`).toEqual([]);
  }
});

test('keeps Glass optics out of Solid and Frosted token maps', () => {
  for (const family of [cssVariables.material.solid, cssVariables.material.frosted]) {
    for (const token of collectValues(family)) {
      expect(token).not.toMatch(/refraction|bloom|seam-glow|inner-glow|edge-filter|glass-tier/);
    }
  }
});

test('keeps Frosted opaque fallbacks free of transparency in both themes', async () => {
  for (const theme of ['light', 'dark']) {
    const css = await source(`themes/${theme}.css`);
    for (const token of [
      '--neoverse-material-frosted-base',
      '--neoverse-material-frosted-base-elevated',
      '--neoverse-material-frosted-base-recessed',
      '--neoverse-material-frosted-base-inset',
      '--neoverse-material-frosted-primary-fallback',
      '--neoverse-material-frosted-selection-fallback',
    ]) {
      const value = css.match(new RegExp(`${token}:\\s*([^;]+);`))?.[1]?.trim();
      expect(value, `${theme} must define ${token}`).toBeDefined();
      expect(value, `${theme} ${token} must be opaque`).not.toMatch(
        /transparent|\/|rgba|surface-raised/,
      );
    }
  }
});
