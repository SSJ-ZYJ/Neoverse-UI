import { expect, test } from 'bun:test';
import { cssVariables } from '../index.js';
import { readTokenCss } from './css-helpers.test-support.js';

test('keeps semantic typography families overrideable by role', async () => {
  const typographyCss = await readTokenCss('foundation/typography.css');

  for (const role of ['display', 'title', 'body', 'label', 'caption']) {
    expect(typographyCss).toContain(
      `--neoverse-typography-${role}-font-family: var(--neoverse-font-family-sans);`,
    );
  }
  expect(typographyCss).toContain(
    '--neoverse-typography-code-font-family: var(--neoverse-font-family-code);',
  );
});

test('derives nested control corners from the outer radius, boundary and inset', async () => {
  const geometryCss = await readTokenCss('foundation/geometry.css');
  expect(geometryCss).toContain('--neoverse-control-inset: var(--neoverse-space-1);');
  expect(geometryCss).toMatch(
    /var\(--neoverse-border-width-thin\)\s*\+\s*var\(--neoverse-control-inset\)/,
  );
  expect(geometryCss).toContain(
    '--neoverse-control-corner-radius: var(--neoverse-radius-control);',
  );
  expect(geometryCss).toMatch(
    /--neoverse-radius-control-inner:\s*max\(\s*0px,\s*calc\(var\(--neoverse-control-corner-radius\) - var\(--neoverse-radius-control-inner-offset\)\)\s*\);/,
  );
  expect(geometryCss).toContain('--neoverse-radius-control-compact: var(--neoverse-radius-sm);');
});

test('keeps each surface and Glass tier interchangeable within its family', () => {
  const { surface, glass } = cssVariables.material;
  const keys = (role: object) => new Set(Object.keys(role));

  expect(keys(surface.subtle)).toEqual(keys(surface.solid));
  expect(keys(surface.elevated)).toEqual(keys(surface.solid));
  expect(keys(glass.elevated)).toEqual(keys(glass.subtle));
  expect(keys(glass.immersive)).toEqual(keys(glass.subtle));
});

test('keeps the particle lifetime beyond the delayed incoming entrance', async () => {
  const motionCss = await readTokenCss('foundation/motion.css');
  const readMilliseconds = (token: string): number => {
    const raw = motionCss.match(new RegExp(`${token}:\\s*([\\d.]+)(ms|s)`));
    if (raw?.[1] === undefined || raw[2] === undefined) {
      throw new Error(`Missing Motion timing token: ${token}`);
    }
    const value = Number.parseFloat(raw[1]);
    return raw[2] === 's' ? value * 1000 : value;
  };

  const { duration, enterDelay, enterDuration } = cssVariables.motion.particle;
  const particle = readMilliseconds(duration);
  const incomingDelay = readMilliseconds(enterDelay);
  const incomingDuration = readMilliseconds(enterDuration);

  expect(particle - incomingDelay - incomingDuration).toBeGreaterThanOrEqual(200);
});

test('derives page and reading widths from the container scale', async () => {
  const css = await readTokenCss('foundation/layout.css');
  const { page, reading, container, contentMaxWidth, presentationRootSize } = cssVariables.layout;

  expect(css).toContain(`${presentationRootSize}: clamp(`);
  expect(css).toContain(`${page.maxWidth}: var(${container['2xl']});`);
  expect(css).toContain(`${contentMaxWidth}: var(${container.xl});`);
  expect(css).toContain(`${reading.width}: var(${container.md});`);
  expect(css).toContain(`${reading.wideWidth}: var(${container.lg});`);
});
