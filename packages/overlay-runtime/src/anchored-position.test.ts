import { expect, test } from 'bun:test';
import { resolveAnchoredPosition } from './index';

const panel = {
  viewport: { width: 1200, height: 800 },
  trigger: { top: 300, right: 500, bottom: 340, left: 400, width: 100, height: 40 },
  overlayWidth: 200,
  overlayHeight: 120,
  gap: 8,
};

test('aligns each side of the overlay to the requested trigger edge', () => {
  for (const [placement, left, top, opensAbove] of [
    ['auto', 400, 348, false],
    ['bottom-end', 300, 348, false],
    ['top-start', 400, 172, true],
    ['top', 350, 172, true],
    ['bottom', 350, 348, false],
    ['right-start', 508, 300, false],
    ['left-end', 192, 220, false],
  ] as const) {
    expect(resolveAnchoredPosition({ ...panel, placement }), placement).toEqual({
      left,
      top,
      opensAbove,
    });
  }
});

test('only automatic placement flips above a trigger near the bottom edge', () => {
  const nearBottom = { ...panel, trigger: { ...panel.trigger, top: 700, bottom: 740 } };
  expect(resolveAnchoredPosition(nearBottom)).toEqual({ left: 400, top: 572, opensAbove: true });
  expect(resolveAnchoredPosition({ ...nearBottom, placement: 'bottom-start' })).toEqual({
    left: 400,
    top: 672,
    opensAbove: false,
  });
});

test('an oversized overlay stays inside the top and left viewport gaps', () => {
  expect(
    resolveAnchoredPosition({ ...panel, overlayWidth: 1400, overlayHeight: 900, gap: 12 }),
  ).toEqual({ left: 12, top: 12, opensAbove: false });
});
