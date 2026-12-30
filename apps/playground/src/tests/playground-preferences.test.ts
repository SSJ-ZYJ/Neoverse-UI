import { afterEach, expect, test } from 'bun:test';
import { resolvePlaygroundDocument } from '../app/playground-document';
import { persistMaterialMode, resolveInitialMaterialMode } from '../runtime/material-runtime';
import { playgroundPreferencesKey } from '../runtime/playground-preferences';
import { resolveInitialThemeMode } from '../runtime/theme-runtime';

const originals = ['window', 'performance'].map(
  (key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const,
);

afterEach(() => {
  for (const [key, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

function browser(
  search: string,
  stored?: { theme?: string; material?: string },
  type = 'navigate',
) {
  const data = new Map<string, string>();
  if (stored) data.set(playgroundPreferencesKey, JSON.stringify(stored));
  const localStorage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  };
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { location: { search }, localStorage },
  });
  Object.defineProperty(globalThis, 'performance', {
    configurable: true,
    value: { getEntriesByType: (kind: string) => (kind === 'navigation' ? [{ type }] : []) },
  });
  return () => JSON.parse(localStorage.getItem(playgroundPreferencesKey) ?? 'null');
}

const preview = '?theme=dark&material=frosted';
const saved = { theme: 'light', material: 'glass' };

test('a fresh link previews both modes, but choosing a material only saves that field', () => {
  const preferences = browser(preview, saved);
  expect(resolveInitialThemeMode()).toBe('dark');
  expect(resolveInitialMaterialMode()).toBe('frosted');
  expect(preferences()).toEqual(saved);
  persistMaterialMode('solid');
  expect(preferences()).toEqual({ theme: 'light', material: 'solid' });
});

for (const [search, stored, navigation, theme, material] of [
  [preview, saved, 'reload', 'light', 'glass'],
  [preview, undefined, 'reload', 'dark', 'frosted'],
  [
    '?theme=neon&material=neon',
    { theme: 'light', material: 'unknown' },
    'navigate',
    'light',
    'glass',
  ],
  ['', { material: 'solid' }, 'navigate', 'system', 'solid'],
] as const) {
  test(`${navigation} resolves theme ${theme} and material ${material}`, () => {
    browser(search, stored, navigation);
    expect(resolveInitialThemeMode()).toBe(theme);
    expect(resolveInitialMaterialMode()).toBe(material);
  });
}

test('emits the initial material in shell, frame and React fixture HTML', () => {
  for (const [path, material] of [
    ['/?material=frosted', 'frosted'],
    ['/frame?theme=dark&material=solid', 'solid'],
    ['/react-fixture?theme=light', 'glass'],
  ]) {
    const page = resolvePlaygroundDocument(new URL(`http://localhost${path}`));
    expect(page && 'html' in page ? page.html : '').toContain(
      `data-neoverse-material="${material}"`,
    );
  }
});
