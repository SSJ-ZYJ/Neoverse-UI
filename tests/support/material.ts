import { expect, type Locator } from '@playwright/test';

/** A fallback that brightens the full plate or intercepts clicks is not a rim. */
export async function expectGlassRim(plate: Locator, pseudo: '::before' | '::after' = '::after') {
  const edge = await plate.evaluate((element, layer) => {
    const style = getComputedStyle(element, layer);
    return {
      content: style.content,
      display: style.display,
      opacity: Number(style.opacity),
      width: Number.parseFloat(style.paddingTop),
      clip: style.maskClip,
      composition: style.maskComposite,
      backdrop: style.backdropFilter,
      filter: style.filter,
      events: style.pointerEvents,
    };
  }, pseudo);
  expect(edge.content).not.toBe('none');
  expect(edge.display).toBe('block');
  expect(edge.opacity).toBeGreaterThan(0);
  expect(edge.width).toBeGreaterThan(0);
  expect(edge.width).toBeLessThanOrEqual(1.25);
  expect(edge.clip).toContain('content-box');
  expect(edge.composition).toMatch(/^subtract\b/);
  expect(edge.backdrop).toContain('brightness(');
  expect(edge.filter).toBe('none');
  expect(edge.events).toBe('none');
}
