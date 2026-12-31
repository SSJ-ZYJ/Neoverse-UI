import { expect, type Locator, type Page } from '@playwright/test';

export async function expectCorners(target: Locator, shape: string, count = 1, capsule = false) {
  await expect(target).toHaveCount(count);
  const corners = await target.evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      return {
        shape: style.getPropertyValue('corner-shape'),
        radius: Number.parseFloat(style.borderTopLeftRadius),
        height: Number.parseFloat(style.height),
      };
    }),
  );
  for (const corner of corners) {
    const actual = corner.shape.replace('superellipse(1)', 'round');
    expect(actual, target.toString()).toBe(shape);
    expect(corner.radius, target.toString()).toBeGreaterThan(0);
    if (capsule) expect(corner.radius, target.toString()).toBeGreaterThanOrEqual(corner.height / 2);
  }
}

export async function setRound(scope: Locator, enabled: boolean) {
  await scope.evaluate((element: HTMLElement, round) => {
    element.style.setProperty(
      '--neoverse-corner-shape',
      round ? 'var(--neoverse-corner-round)' : '',
    );
  }, enabled);
}

export async function cornerSupport(page: Page) {
  return page.evaluate(() => {
    const shape = 'superellipse(1.58496)';
    const continuous = CSS.supports('corner-shape', shape);
    const round = CSS.supports('corner-shape', 'round') ? 'round' : '';
    return { continuous, round, shape: continuous ? shape : round };
  });
}

/** Track submitted rims in canvas coordinates, including between scroll and the next paint. */
export async function observeGlassRims(page: Page) {
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const { getUniformLocation, uniform4f, clear, drawArrays } = gl;
    const locations = new WeakSet<WebGLUniformLocation>();
    const rims: DOMRect[] = [];
    const projections = new WeakMap<HTMLCanvasElement, DOMRect[]>();
    let pending: DOMRect | undefined;
    Reflect.set(window, 'glassRims', projections);

    // Each scroll plane receives a cropped copy before the next WebGL clear.
    const context = CanvasRenderingContext2D.prototype;
    context.drawImage = new Proxy(context.drawImage, {
      apply(draw, target: CanvasRenderingContext2D, args: Parameters<typeof context.drawImage>) {
        Reflect.apply(draw, target, args);
        const [source, x, y] = args;
        if (
          !(source instanceof HTMLCanvasElement) ||
          !source.hasAttribute('data-neoverse-glass-renderer-canvas') ||
          !target.canvas.hasAttribute('data-neoverse-glass-projection')
        )
          return;
        const scale = source.width / source.getBoundingClientRect().width;
        projections.set(
          target.canvas,
          rims.map(
            (rim) => new DOMRect(rim.x - x / scale, rim.y - y / scale, rim.width, rim.height),
          ),
        );
      },
    });
    gl.getUniformLocation = function (program, name) {
      const location = getUniformLocation.call(this, program, name);
      if (location && name === 'u_rect') locations.add(location);
      return location;
    };
    gl.clear = function (mask) {
      rims.length = 0;
      pending = undefined;
      clear.call(this, mask);
    };
    gl.uniform4f = function (location, x, y, width, height) {
      if (location && locations.has(location)) pending = new DOMRect(x, y, width, height);
      uniform4f.call(this, location, x, y, width, height);
    };
    gl.drawArrays = function (mode, first, count) {
      drawArrays.call(this, mode, first, count);
      if (pending) rims.push(pending);
      pending = undefined;
    };
  });
  return (surface: Element, scrollBy = 0) => {
    if (scrollBy) {
      const before = window.scrollY;
      window.scrollBy({ top: scrollBy, behavior: 'instant' });
      if (window.scrollY === before) return false;
    }
    const target = surface.getBoundingClientRect();
    const projections: WeakMap<HTMLCanvasElement, DOMRect[]> = Reflect.get(window, 'glassRims');
    const planes = document.querySelectorAll<HTMLCanvasElement>(
      'canvas[data-neoverse-glass-projection]',
    );
    for (const plane of planes) {
      const rims = projections.get(plane);
      if (!rims || !plane.checkVisibility()) continue;
      const origin = plane.getBoundingClientRect();
      if (
        rims.some(
          (rim) =>
            Math.abs(rim.left + origin.left - target.left) < 1 &&
            Math.abs(rim.top + origin.top - target.top) < 1 &&
            Math.abs(rim.width - target.width) < 1 &&
            Math.abs(rim.height - target.height) < 1,
        )
      )
        return true;
    }
    return false;
  };
}

type GlassProbe = Window & { glassCovered?: boolean | null };

/** Observe foreground masks at draw time, excluding ancestor clips */
export async function observeGlassMasks(page: Page, surfaceSelector?: string) {
  await page.addInitScript((selector) => {
    const gl = WebGL2RenderingContext.prototype;
    const { clear, getUniformLocation, uniform1f, uniform4f, uniform4fv, drawArrays } = gl;
    const uniforms = new WeakMap<WebGLUniformLocation, string>();
    const state = window as GlassProbe;
    let target: DOMRect | undefined;
    let matching = false;
    let foreground = 0;
    let masks: Float32Array | undefined;
    gl.getUniformLocation = function (program, name) {
      const location = getUniformLocation.call(this, program, name);
      if (location) uniforms.set(location, name);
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
      }
      uniform4f.call(this, location, x, y, width, height);
    };
    gl.uniform1f = function (location, value) {
      if (location && uniforms.get(location) === 'u_occluder_count') foreground = value;
      uniform1f.call(this, location, value);
    };
    gl.uniform4fv = function (location, values, ...rest) {
      if (location && uniforms.get(location) === 'u_occluders' && values instanceof Float32Array)
        masks = values;
      uniform4fv.call(this, location, values, ...rest);
    };
    gl.drawArrays = function (mode, first, count) {
      drawArrays.call(this, mode, first, count);
      if (selector && !matching) return;
      state.glassCovered ??= false;
      if (!masks || state.glassCovered) return;
      for (let i = 0; i < foreground * 4; i += 4) {
        const x = masks[i] ?? Infinity;
        const y = masks[i + 1] ?? Infinity;
        const width = masks[i + 2] ?? 0;
        const height = masks[i + 3] ?? 0;
        if (
          x <= (target?.left ?? 0) &&
          y <= (target?.top ?? 0) &&
          x + width >= (target?.right ?? innerWidth) &&
          y + height >= (target?.bottom ?? innerHeight)
        ) {
          state.glassCovered = true;
          break;
        }
      }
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
