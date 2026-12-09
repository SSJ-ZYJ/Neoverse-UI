import { expect, test } from 'bun:test';
import { layoutBreakpoints, layoutQueryBreakpointsRem } from '@neoverse-ui/tokens';

test('layout style media rules stay aligned with the shared viewport tokens', async () => {
  const css = await Bun.file(new URL('./components/layout/layout.css', import.meta.url)).text();
  const media = [...css.matchAll(/@media \(min-width: (\d+)rem\)/g)].map(
    (match) => Number(match[1]) * 16,
  );
  expect(media).toEqual(Object.values(layoutBreakpoints));
  const containers = [...css.matchAll(/@container nv-layout \(min-inline-size: (\d+)rem\)/g)].map(
    (match) => Number(match[1]),
  );
  expect(containers).toEqual(Object.values(layoutQueryBreakpointsRem));
  for (const step of ['base', ...Object.keys(layoutBreakpoints)]) {
    expect(css).toContain(`--nv-layout-tracks-${step}`);
    expect(css).toContain(`--nv-layout-gap-${step}`);
    expect(css).toContain(`--nv-layout-direction-${step}`);
  }
});

test('the app shell uses the shared lg and xl viewport thresholds', async () => {
  const css = await Bun.file(new URL('./components/layout/app-shell.css', import.meta.url)).text();
  const media = [...css.matchAll(/@media \(min-width: (\d+)rem\)/g)].map(
    (match) => Number(match[1]) * 16,
  );
  expect(media).toEqual([layoutBreakpoints.lg, layoutBreakpoints.xl]);
});
