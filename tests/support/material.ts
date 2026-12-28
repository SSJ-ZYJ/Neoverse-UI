import { expect, type Locator, type Page } from '@playwright/test';

type GlassProbe = Window & { glassCovered?: boolean | null };

/** Observe the first mask on the viewport or on one specific page rim. */
export async function observeGlassMasks(page: Page, surfaceSelector?: string) {
  await page.addInitScript((selector) => {
    const gl = WebGL2RenderingContext.prototype;
    const { clear, getUniformLocation, uniform4f, uniform4fv } = gl;
    const uniforms = new WeakMap<WebGLUniformLocation, string>();
    const state = window as GlassProbe;
    let target: DOMRect | undefined;
    let matching = false;
    gl.getUniformLocation = function (program, name) {
      const location = getUniformLocation.call(this, program, name);
      if (location && (name === 'u_rect' || name === 'u_occluders')) uniforms.set(location, name);
      return location;
    };
    gl.clear = function (mask) {
      target = selector ? document.querySelector(selector)?.getBoundingClientRect() : undefined;
      // A missing draw is not evidence that a page rim was restored.
      state.glassCovered = selector ? null : false;
      matching = false;
      clear.call(this, mask);
    };
    gl.uniform4f = function (location, x, y, width, height) {
      if (target && location && uniforms.get(location) === 'u_rect') {
        matching =
          Math.abs(x - target.x) < 1 &&
          Math.abs(y - target.y) < 1 &&
          Math.abs(width - target.width) < 1 &&
          Math.abs(height - target.height) < 1;
        if (matching) state.glassCovered = false;
      }
      uniform4f.call(this, location, x, y, width, height);
    };
    gl.uniform4fv = function (location, values, ...rest) {
      if (location && uniforms.get(location) === 'u_occluders' && values instanceof Float32Array) {
        const [x = Infinity, y = Infinity, width = 0, height = 0] = values;
        if (matching && target) {
          state.glassCovered =
            x <= target.left &&
            y <= target.top &&
            x + width >= target.right &&
            y + height >= target.bottom;
        } else if (
          !selector &&
          Math.abs(x) < 1 &&
          Math.abs(y) < 1 &&
          Math.abs(width - innerWidth) < 1 &&
          Math.abs(height - innerHeight) < 1
        ) {
          state.glassCovered = true;
        }
      }
      uniform4fv.call(this, location, values, ...rest);
    };
  }, surfaceSelector);
  return () => page.evaluate(() => (window as GlassProbe).glassCovered);
}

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
