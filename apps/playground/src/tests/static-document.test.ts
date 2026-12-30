import { describe, expect, test } from 'bun:test';
import { runInNewContext } from 'node:vm';
import { resolvePlaygroundDocument } from '../app/playground-document';

function readStartup(route: string, location: string) {
  const exported = resolvePlaygroundDocument(
    new URL(route, 'https://playground.invalid'),
    undefined,
    { staticSite: true },
  );
  if (!exported || 'error' in exported) throw new Error(`Missing document for ${route}`);
  const dataset: Record<string, string | undefined> = {
    playgroundView: exported.html.match(/data-playground-view="([^"]+)"/)?.[1],
  };
  const document = {
    title: '',
    documentElement: {
      dataset,
      lang: '',
      toggleAttribute: () => false,
      removeAttribute: () => undefined,
    },
  };
  for (const [, script] of exported.html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    if (script === undefined) throw new Error('Missing startup script');
    runInNewContext(script, {
      document,
      location: new URL(location, 'https://playground.invalid'),
      matchMedia: () => ({ matches: false }),
      navigator: { language: 'en' },
      URLSearchParams,
    });
  }
  return { document, html: exported.html };
}

describe('static Playground documents', () => {
  test('the workspace reads an explicit locale, theme and material before paint', () => {
    const { document } = readStartup(
      '/playground',
      '/playground?lang=zh&theme=dark&material=solid',
    );
    expect(document.documentElement.lang).toBe('zh-CN');
    expect(document.documentElement.dataset).toMatchObject({
      theme: 'dark',
      neoverseMaterial: 'solid',
    });
  });

  test('the library site paints the requested appearance without a workspace skeleton', () => {
    const { document, html } = readStartup(
      '/',
      '/?lang=zh&theme=dark&material=frosted#/components',
    );
    expect(html).not.toContain('data-playground-startup');
    expect(document.documentElement.lang).toBe('zh-CN');
    expect(document.documentElement.dataset).toEqual({
      playgroundView: 'site',
      theme: 'dark',
      neoverseMaterial: 'frosted',
    });
  });

  test('an embedded frame reads the requested appearance without the workspace shell', () => {
    const { document, html } = readStartup(
      '/frame?theme=light',
      '/frame/?lang=zh&theme=dark&material=frosted',
    );
    expect(html).toContain('data-playground-view="frame"');
    expect(html).not.toContain('data-playground-startup');
    expect(document.documentElement.lang).toBe('zh-CN');
    expect(document.documentElement.dataset).toEqual({
      playgroundView: 'frame',
      theme: 'dark',
      neoverseMaterial: 'frosted',
    });
    expect(document.title).not.toBe('');
  });

  test('an unqualified static frame falls back to its light palette and English', () => {
    const { document } = readStartup(
      '/frame?theme=light',
      '/frame?lang=unknown&theme=system&material=invalid',
    );
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dataset).toEqual({
      playgroundView: 'frame',
      theme: 'light',
      neoverseMaterial: 'glass',
    });
  });
});
