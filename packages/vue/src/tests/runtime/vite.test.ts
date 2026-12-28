import type { UserConfig } from 'vite';
import { expect, it } from 'vitest';
import { neoverseUi } from '../../vite.js';

it.each([
  [true, undefined, { css: true }],
  [false, { js: true }, { js: true, css: false }],
  [true, { js: false, css: false }, { js: false, css: false }],
  [false, true, true],
  [true, false, false],
] as const)('preserves Vite precedence for legacy CSS %s and dev %j', (legacy, dev, expected) => {
  const config: UserConfig = { css: { devSourcemap: legacy } };
  if (dev !== undefined) config.dev = { sourcemap: dev };
  neoverseUi().config(config);
  expect(config.css).not.toHaveProperty('devSourcemap');
  expect(config.dev?.sourcemap).toEqual(expected);
});
