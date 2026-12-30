import { expect, test } from 'bun:test';
import {
  parseShadowLayers,
  readBuiltTokenCss,
  readDarkTokenCss,
  readTokenCss,
  shadowReach,
} from './css-helpers.test-support.js';

const [light, dark, geometry] = await Promise.all([
  readTokenCss('themes/light.css'),
  readDarkTokenCss(),
  readTokenCss('foundation/geometry.css'),
]);

function declaration(css: string, name: string) {
  const value = css.match(new RegExp(`--neoverse-${name}:\\s*([^;]+);`))?.[1];
  if (!value) throw new Error(`Missing --neoverse-${name}`);
  return value;
}

test('keeps default keyboard focus on the primary accent in both themes', () => {
  for (const theme of [light, dark]) {
    const ring = declaration(theme, 'color-focus-ring');
    expect(ring).toContain('var(--neoverse-color-accent-primary)');
    expect(ring).not.toMatch(/accent-(?:secondary|tertiary)/);
  }
});

test('renders one dark source into matching explicit and system wrappers', async () => {
  const built = (await readBuiltTokenCss()).replace(/\s+/g, ' ');
  const system = built.match(
    /:root\[data-theme='system'\], :root:not\(\[data-theme\]\) \{([^}]+)\}/,
  );
  const explicit = built.match(/:root\[data-theme='dark'\] \{([^}]+)\}/);
  expect(system?.[1]).toContain('--neoverse-color-focus-ring:');
  expect(system?.[1]).toBe(explicit?.[1]);
  expect(built).not.toMatch(/@neoverse-dark-tokens|:root\.(?:light|dark)/);
});

test('keeps both shadow layers distinct across sizes and consistent across themes', () => {
  const shadows = ['xs', 'sm', 'md', 'lg', 'xl'].map((size) => {
    const name = `shadow-${size}`;
    const layers = parseShadowLayers(declaration(geometry, name));
    expect(parseShadowLayers(declaration(dark, name)), size).toEqual(layers);
    return layers;
  });
  const base = shadowReach(shadows[0]?.[0]);
  for (const index of [0, 1]) {
    const small = shadowReach(shadows[1]?.[index]);
    expect(small).toBeGreaterThan(base);
    expect(shadowReach(shadows[2]?.[index])).toBeGreaterThan(small);
  }
});

test('preserves all four inset edges and the bottom highlight in both themes', async () => {
  const material = await readTokenCss('materials/glass.css');
  for (const [shadows, highlights] of [
    [geometry, material],
    [dark, dark],
  ] as const) {
    const inset = declaration(shadows, 'shadow-inset');
    const edge = declaration(highlights, 'material-edge-highlight-subtle');
    const bottom = declaration(highlights, 'material-edge-highlight-subtle-bottom');

    const layers = inset
      .replace('var(--neoverse-material-edge-highlight-subtle)', edge)
      .replace('var(--neoverse-material-edge-highlight-subtle-bottom)', bottom);
    expect(parseShadowLayers(layers)).toEqual([
      [true, 0, 1, 2, 0],
      [true, 0, -1, 2, 0],
      [true, 1, 0, 2, 0],
      [true, -1, 0, 2, 0],
      [true, 0, -1, 2, 0],
    ]);
  }
});

test('dark theme overrides each light property exactly once to prevent system-dark leaks', () => {
  const properties = (css: string) =>
    Array.from(css.matchAll(/^\s*(--neoverse-[\w-]+):/gm), (match) => match[1]);
  const names = properties(dark);
  const overridden = new Set(names);
  expect(overridden.size).toBe(names.length);
  expect(properties(light).filter((name) => !overridden.has(name))).toEqual([]);
});
