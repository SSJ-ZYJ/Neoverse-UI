import { expect, type Page, type TestInfo } from '@playwright/test';
import {
  installOpticsProbe,
  liveColors,
  measureOptics,
  type OpticsMetrics,
  type OpticsTheme,
  type OpticsTier,
  waitForOpticalRender,
} from './glass-optics';

/** Reverse a sharp color boundary beneath one mounted, stationary Glass surface */
export async function measureLiveBackdrop(
  page: Page,
  testInfo: TestInfo,
  theme: OpticsTheme,
  tier: OpticsTier,
  change: 'DOM scrolling' | 'canvas repaint',
) {
  const graphics = await installOpticsProbe(page, theme, tier, 'neutral');
  const swap = await page.locator('[data-neoverse-optics-backdrop]').evaluateHandle(
    (backdrop, { change, colors }) => {
      const probe = document.querySelector('[data-neoverse-optics-probe]');
      if (!probe) throw new Error('The optical probe is missing');
      const { left, width } = probe.getBoundingClientRect();
      const split = left + width / 2;
      const cool = colors['live-cool'];
      const warm = colors['live-warm'];
      if (change === 'DOM scrolling') {
        backdrop.style.overflowY = 'auto';
        backdrop.style.scrollbarWidth = 'none';
        const height = backdrop.clientHeight;
        for (const [first, second] of [
          [warm, cool],
          [cool, warm],
        ] as const) {
          const row = document.createElement('div');
          const column = document.createElement('div');
          Object.assign(row.style, { height: `${height}px`, background: second });
          Object.assign(column.style, { width: `${split}px`, height: '100%', background: first });
          row.append(column);
          backdrop.append(row);
        }
        return () => backdrop.scrollTo({ top: height, behavior: 'instant' });
      }

      const canvas = document.createElement('canvas');
      canvas.width = backdrop.clientWidth;
      canvas.height = backdrop.clientHeight;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Cannot draw the live 2D backdrop');
      const paint = (first: string, second: string) => {
        context.fillStyle = first;
        context.fillRect(0, 0, split, canvas.height);
        context.fillStyle = second;
        context.fillRect(split, 0, canvas.width - split, canvas.height);
      };
      paint(warm, cool);
      backdrop.append(canvas);
      // No attribute change, remount, resize or renderer refresh on the second paint.
      return () => paint(cool, warm);
    },
    { change, colors: liveColors },
  );
  try {
    await waitForOpticalRender(page);
    const before = await measureOptics(page, testInfo, theme, tier, 'live-cool', graphics);
    // Settle the capture helper's visibility restoration before changing only the backdrop.
    await waitForOpticalRender(page);
    await swap.evaluate((update) => update());
    await waitForOpticalRender(page);
    const after = await measureOptics(page, testInfo, theme, tier, 'live-warm', graphics);
    return [before, after] as const;
  } finally {
    await swap.dispose();
  }
}

/** Compare the right rim's signed lit-minus-unlit RGB signals on cool and warm paint */
export function expectBackdropColor(theme: OpticsTheme, signatures: [number, number, number][]) {
  const [cool, warm] = signatures;
  if (!cool || !warm) throw new Error('Both diagnostic backdrops are required');
  expect(
    Math.max(...cool.map((channel, index) => Math.abs(channel - (warm[index] ?? 0)))),
  ).toBeGreaterThanOrEqual(1);
  if (theme === 'light') {
    // Lighting the backdrop should lift its dominant channel, not add a pale wash.
    expect(cool[2]).toBeGreaterThan(cool[0]);
    expect(warm[0]).toBeGreaterThan(warm[2]);
  }
}

/** Distinguish spatial blur from a uniform tint, opaque fill or frozen backdrop */
export function expectLiveResponse(
  theme: OpticsTheme,
  pair: readonly { metrics: OpticsMetrics }[],
) {
  for (const { metrics } of pair) {
    const { backdrop, bodyStep, sides } = metrics;
    for (const [name, side] of Object.entries(sides)) {
      expect(side.p10, `${backdrop} ${name} visibility`).toBeGreaterThanOrEqual(2);
      expect(side.widthP90, `${backdrop} ${name} width`).toBeLessThanOrEqual(6);
      expect(side.maximumGap, `${backdrop} ${name} gap`).toBeLessThanOrEqual(6);
    }
    if (!bodyStep) throw new Error('The live color boundary was not measured');
    const direction = backdrop === 'live-cool' ? -1 : 1;
    // Divide by exposed contrast at each distance to cancel the source signal.
    // A tint scales the whole step; blur spreads it out toward both plateaus.
    const transmission = ({ exposed, covered }: typeof bodyStep.near) => {
      expect(direction * exposed, `${backdrop} exposed color order`).toBeGreaterThan(0);
      expect(direction * covered, `${backdrop} transmitted color order`).toBeGreaterThanOrEqual(0);
      return covered / exposed;
    };
    const near = transmission(bodyStep.near);
    const middle = transmission(bodyStep.middle);
    const far = transmission(bodyStep.far);
    expect(near, `${backdrop} center closer to a blend than a sharp edge`).toBeLessThan(far - near);
    expect(near, `${backdrop} center softening`).toBeLessThan(middle);
    expect(middle, `${backdrop} spread beyond the center`).toBeLessThan(far);
  }
  expectBackdropColor(
    theme,
    pair.map(({ metrics }) => metrics.sides.right.color),
  );
}
