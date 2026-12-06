import { expect, test } from '@playwright/test';
import { disablePopoverApi, expectNoPageOverflow } from '../../support/e2e';

const glassPage = '/frame?theme=light&lang=en#materials';
const canvasSelector = '[data-neoverse-glass-renderer-canvas]';

test.describe('Aurora Glass runtime', () => {
  test('the shared renderer mounts one fixed noninteractive canvas', async ({ page }) => {
    await page.goto(glassPage, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    await expect(page.locator(canvasSelector)).toHaveCount(1);
    const properties = await page.locator(canvasSelector).evaluate((canvas) => {
      const style = getComputedStyle(canvas);
      return {
        position: style.position,
        inset: style.inset,
        pointerEvents: style.pointerEvents,
        zIndex: style.zIndex,
        hidden: canvas.getAttribute('aria-hidden'),
      };
    });
    expect(properties).toEqual({
      position: 'fixed',
      inset: '0px',
      pointerEvents: 'none',
      zIndex: '2147483646',
      hidden: 'true',
    });
  });

  test('the CSS edge and backdrop blur remain when WebGL is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        kind,
        ...arguments_
      ) {
        if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') {
          return null;
        }
        return Reflect.apply(getContext, this, [kind, ...arguments_]);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    await page.goto(glassPage, { waitUntil: 'domcontentloaded' });
    const surface = page.locator('[data-surface="glass-elevated"]').first();
    await expect(surface).toBeVisible();
    await expect(page.locator(canvasSelector)).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    const material = await surface.evaluate((element) => ({
      filter: getComputedStyle(element).backdropFilter,
      edgeDisplay: getComputedStyle(element, '::before').display,
    }));
    expect(material.filter).toContain('blur(18px)');
    expect(material.edgeDisplay).not.toBe('none');

    await page.goto('/frame?theme=light&lang=en#controls', {
      waitUntil: 'domcontentloaded',
    });
    const button = page.locator('[data-qa-stage="neutral"] [data-contract-button="primary"]');
    await expect(button).toBeVisible();
    const fallback = await button.evaluate((element) => {
      const body = getComputedStyle(element);
      const rim = getComputedStyle(element, '::after');
      return {
        bodyRadius: body.borderTopLeftRadius,
        bodyWidth: body.width,
        edgeRadius: rim.borderTopLeftRadius,
        edgeWidth: rim.width,
        edgeFilter: rim.backdropFilter,
      };
    });
    expect(fallback.edgeRadius).toBe(fallback.bodyRadius);
    expect(fallback.edgeWidth).toBe(fallback.bodyWidth);
    expect(fallback.edgeFilter).toContain('brightness(');
  });

  test('painted strokes affect opted-in dark surfaces without altering the body blur', async ({
    page,
  }) => {
    await page.goto('/frame?theme=dark&lang=en#materials', {
      waitUntil: 'domcontentloaded',
    });
    const surface = page.locator('[data-surface="glass-elevated"]').first();
    await expect(surface).toBeVisible();

    const original = await surface.evaluate((element) => {
      const style = getComputedStyle(element);
      return { shadow: style.boxShadow, filter: style.backdropFilter };
    });
    await surface.evaluate((element) =>
      element.setAttribute('data-neoverse-glass-edge-stroke', ''),
    );
    const optedIn = await surface.evaluate((element) => {
      const style = getComputedStyle(element);
      return { shadow: style.boxShadow, filter: style.backdropFilter };
    });
    expect(optedIn.shadow).not.toBe(original.shadow);
    expect(optedIn.shadow).not.toBe('none');
    expect(optedIn.filter).toBe(original.filter);
    expect(optedIn.filter).toContain('blur(18px)');
  });

  test('suspend clears or filters the edge canvas through a page translation and resume realigns it', async ({
    page,
  }) => {
    // Read back the WebGL canvas after compositing; the drawing buffer is
    // otherwise cleared before toDataURL runs. Test-only readback aid.
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        kind: string,
        ...arguments_: unknown[]
      ) {
        if (kind === 'webgl' || kind === 'webgl2') {
          return Reflect.apply(getContext, this, [
            kind,
            { ...(arguments_[0] as object), preserveDrawingBuffer: true },
          ]);
        }
        return Reflect.apply(getContext, this, [kind, ...arguments_]);
      } as typeof HTMLCanvasElement.prototype.getContext;
      const probe = Document.prototype.elementsFromPoint;
      (window as Window & { __occlusionProbes?: number }).__occlusionProbes = 0;
      Document.prototype.elementsFromPoint = function (
        this: Document,
        ...arguments_: [number, number]
      ) {
        const scope = window as Window & { __occlusionProbes?: number };
        scope.__occlusionProbes = (scope.__occlusionProbes ?? 0) + 1;
        return probe.apply(this, arguments_);
      };
    });
    await page.goto(glassPage, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    const canvas = page.locator(canvasSelector);
    const surface = page.locator('[data-surface="glass-elevated"]').first();
    await surface.scrollIntoViewIfNeeded();
    await expect(surface).toBeVisible();
    const readCanvas = () =>
      canvas.evaluate((element) => (element as HTMLCanvasElement).toDataURL());
    const probes = () =>
      page.evaluate(
        () => (window as Window & { __occlusionProbes?: number }).__occlusionProbes ?? 0,
      );
    await page.waitForFunction(() => '__neoverseGlassRenderer' in window);
    const settleFrames = () =>
      page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
          ),
      );
    // Let the scroll-triggered repaint land so the captured frame is stable.
    await settleFrames();

    const before = await readCanvas();
    expect(before.length).toBeGreaterThan(1000);
    const callRenderer = (action: 'exclude' | 'suspend' | 'resume' | 'refresh') =>
      page.evaluate((mode) => {
        const api = Reflect.get(window, '__neoverseGlassRenderer') as
          | {
              suspend(options?: { exclude?: Element | null }): void;
              resume(): void;
              refresh(force?: boolean): void;
            }
          | undefined;
        if (!api) return;
        if (mode === 'exclude')
          api.suspend({ exclude: document.querySelector('[data-surface="glass-elevated"]') });
        else if (mode === 'suspend') api.suspend();
        else if (mode === 'resume') api.resume();
        else api.refresh(true);
      }, action);

    await callRenderer('exclude');
    const excludedFrame = await readCanvas();
    expect(excludedFrame).not.toBe(before);

    await callRenderer('suspend');
    const cleared = await readCanvas();
    expect(cleared).not.toBe(before);
    expect(cleared).not.toBe(excludedFrame);
    const probesAtSuspend = await probes();
    await surface.evaluate((element) => {
      (element as HTMLElement).style.transform = 'translate(32px, 24px)';
    });
    await settleFrames();
    expect(await probes()).toBe(probesAtSuspend);
    expect(await readCanvas()).toBe(cleared);

    await callRenderer('resume');
    const after = await readCanvas();
    expect(after).not.toBe(before);
    expect(after).not.toBe(cleared);
    expect(await probes()).toBeGreaterThan(probesAtSuspend);
    await callRenderer('refresh');
    expect(await readCanvas()).toBe(after);
  });
});

test('a theme switch keeps the shared renderer canvas', { tag: '@desktop-baseline' }, async ({
  page,
}) => {
  await page.goto(glassPage, { waitUntil: 'domcontentloaded' });
  const canvas = page.locator(canvasSelector);
  await expect(canvas).toHaveCount(1);

  await page.evaluate(() => {
    const current = document.querySelector('[data-neoverse-glass-renderer-canvas]');
    (window as Window & { __glassCanvas?: Element | null }).__glassCanvas = current;
    document.documentElement.dataset.theme = 'dark';
  });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(
    page.evaluate(
      () =>
        (window as Window & { __glassCanvas?: Element | null }).__glassCanvas ===
        document.querySelector('[data-neoverse-glass-renderer-canvas]'),
    ),
  ).resolves.toBe(true);
  await expect(canvas).toHaveCount(1);
});

test('a real context loss falls back to CSS and restore builds one new canvas', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.goto(glassPage, { waitUntil: 'domcontentloaded' });
  const canvas = page.locator(canvasSelector);
  await canvas.evaluate((element) => {
    const gl = (element as HTMLCanvasElement).getContext('webgl2');
    const extension = gl?.getExtension('WEBGL_lose_context');
    if (!gl || !extension) throw new Error('The live renderer must expose WEBGL_lose_context');
    (window as Window & { __glassContext?: WebGL2RenderingContext }).__glassContext = gl;
    (window as Window & { __glassLoss?: WEBGL_lose_context }).__glassLoss = extension;
    extension.loseContext();
  });
  await expect(canvas).toHaveCSS('display', 'none');
  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-glass-renderer', 'webgl');

  await page.evaluate(() =>
    (window as Window & { __glassLoss?: WEBGL_lose_context }).__glassLoss?.restoreContext(),
  );
  await expect(page.locator(canvasSelector)).toHaveCount(1);
  await expect(canvas).toHaveCSS('display', 'block');
  await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
  expect(
    await page.evaluate(
      () =>
        (window as Window & { __glassContext?: WebGL2RenderingContext }).__glassContext !==
        document
          .querySelector<HTMLCanvasElement>('[data-neoverse-glass-renderer-canvas]')
          ?.getContext('webgl2'),
    ),
  ).toBe(true);
});

test('runtime reduced transparency releases and restores the shared canvas', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    const listeners = new Set<(event: MediaQueryListEvent) => void>();
    let reduced = false;
    const media = {
      get matches() {
        return reduced;
      },
      media: '(prefers-reduced-transparency: reduce)',
      onchange: null,
      addEventListener(type: string, listener: (event: MediaQueryListEvent) => void) {
        if (type === 'change') listeners.add(listener);
      },
      removeEventListener(type: string, listener: (event: MediaQueryListEvent) => void) {
        if (type === 'change') listeners.delete(listener);
      },
    } as unknown as MediaQueryList;
    window.matchMedia = (query) =>
      query === '(prefers-reduced-transparency: reduce)' ? media : original(query);
    (
      window as Window & { __setReducedTransparency?: (value: boolean) => void }
    ).__setReducedTransparency = (value) => {
      reduced = value;
      for (const listener of listeners) listener({ matches: value } as MediaQueryListEvent);
    };
  });
  await page.goto(glassPage, { waitUntil: 'domcontentloaded' });
  const canvas = page.locator(canvasSelector);
  await expect(canvas).toHaveCount(1);

  await page.evaluate(() =>
    (
      window as Window & { __setReducedTransparency?: (value: boolean) => void }
    ).__setReducedTransparency?.(true),
  );
  await expect(canvas).toHaveCount(0);
  await expect(page.locator('[data-surface="glass-elevated"]').first()).toBeVisible();

  await page.evaluate(() =>
    (
      window as Window & { __setReducedTransparency?: (value: boolean) => void }
    ).__setReducedTransparency?.(false),
  );
  await expect(canvas).toHaveCount(1);
});

test('both adapters mount one shared renderer under reduced motion', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const url of [
    '/frame?theme=light&lang=en#materials',
    '/react-fixture?theme=light&lang=en&contract-fixtures=1',
  ]) {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    await expect(page.locator(canvasSelector)).toHaveCount(1);
  }
});

test('forced colors keeps the glass surfaces usable without a page overflow', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(glassPage, { waitUntil: 'domcontentloaded' });
  const surface = page.locator('[data-surface="glass-elevated"]').first();
  await expect(surface).toBeVisible();
  const style = await surface.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      color: computed.color,
      forcedColorAdjust: computed.forcedColorAdjust,
    };
  });
  expect(style.color).not.toBe('rgba(0, 0, 0, 0)');
  expect(style.forcedColorAdjust).toBe('auto');
  await expectNoPageOverflow(page);
});

type AlignmentRect = [x: number, y: number, width: number, height: number];
type AlignmentTrace = {
  rects: () => AlignmentRect[];
  frames: Array<{ targets: AlignmentRect[]; edges: AlignmentRect[] }>;
};
type AlignmentWindow = Window & { __glassAlignment?: AlignmentTrace };

test('WAAPI layout size motion keeps WebGL edges aligned with resizing and shifted controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const origGetUniformLocation = WebGL2RenderingContext.prototype.getUniformLocation;
    const origClear = WebGL2RenderingContext.prototype.clear;
    const origUniform4f = WebGL2RenderingContext.prototype.uniform4f;
    const names = new WeakMap<WebGLUniformLocation, string>();
    WebGL2RenderingContext.prototype.getUniformLocation = function (program, name) {
      const location = origGetUniformLocation.call(this, program, name);
      if (location) names.set(location, name);
      return location;
    };
    const scope = window as AlignmentWindow;
    let edges: AlignmentRect[] | undefined;
    WebGL2RenderingContext.prototype.clear = function (...args) {
      const trace = scope.__glassAlignment;
      edges = trace ? [] : undefined;
      if (trace && edges) trace.frames.push({ targets: trace.rects(), edges });
      return origClear.apply(this, args);
    };
    WebGL2RenderingContext.prototype.uniform4f = function (location, a, b, c, d) {
      if (location && names.get(location) === 'u_rect' && edges) {
        edges.push([a, b, c, d]);
      }
      return origUniform4f.call(this, location, a, b, c, d);
    };
  });

  await page.goto('/?theme=light&lang=en&fps=0#foundation-motion-playground', {
    waitUntil: 'domcontentloaded',
  });
  await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
  await page.evaluate(() => document.fonts.ready);

  // Keep the controls in the viewport before tracing their changing sizes.
  const largeControl = page
    .locator('[data-motion-size-control]')
    .getByRole('radio', { name: 'Large' });
  await largeControl.scrollIntoViewIfNeeded();
  const initial = await page.evaluate(() => {
    const text = document.querySelector('[data-motion-size-sample="text"]');
    const icon = document.querySelector('[data-motion-size-sample="icon"]');
    if (!text || !icon) throw new Error('Missing motion size samples');
    const targets = [text, icon] as const;
    const rects = () =>
      targets.map((target): AlignmentRect => {
        const { x, y, width, height } = target.getBoundingClientRect();
        return [x, y, width, height];
      });
    for (const target of targets) {
      const animate = target.animate.bind(target);
      target.animate = (...args) => {
        const animation = animate(...args);
        // Let the real renderer paint intermediate geometry even on slow compositors.
        if (
          animation.effect instanceof KeyframeEffect &&
          animation.effect.getKeyframes().some((frame) => frame.width !== undefined)
        ) {
          animation.updatePlaybackRate(0.25);
        }
        return animation;
      };
    }
    (window as AlignmentWindow).__glassAlignment = { rects, frames: [] };
    const textBox = text.getBoundingClientRect();
    const iconBox = icon.getBoundingClientRect();
    return { width: iconBox.width, offset: iconBox.x - textBox.x };
  });

  await largeControl.click();
  await expect(largeControl).toBeChecked();
  const finalWidth = 44;
  await expect(page.locator('[data-motion-size-sample="icon"]')).toHaveCSS(
    'width',
    `${finalWidth}px`,
  );
  const samples = await page.evaluate(
    ({ initial, finalWidth }) => {
      const trace = (window as AlignmentWindow).__glassAlignment;
      if (!trace) throw new Error('Missing Glass alignment trace');
      delete (window as AlignmentWindow).__glassAlignment;
      return trace.frames.flatMap(({ targets, edges }) => {
        const [text, icon] = targets;
        if (!text || !icon) throw new Error('Missing captured size samples');
        if (icon[2] <= initial.width + 0.5 || icon[2] >= finalWidth - 0.5) return [];
        return [
          {
            shift: Math.abs(icon[0] - text[0] - initial.offset),
            errors: targets.map(([x, y, width, height]) =>
              Math.min(
                ...edges.map(([edgeX, edgeY, edgeWidth, edgeHeight]) =>
                  Math.max(
                    Math.abs(edgeX - x),
                    Math.abs(edgeY - y),
                    Math.abs(edgeWidth - width),
                    Math.abs(edgeHeight - height),
                  ),
                ),
              ),
            ),
          },
        ];
      });
    },
    { initial, finalWidth },
  );
  expect(Math.max(...samples.map(({ shift }) => shift))).toBeGreaterThan(0.5);
  expect(Math.max(...samples.flatMap(({ errors }) => errors))).toBeLessThanOrEqual(0.5);
});

test('rotated glass surfaces upload tilted basis vectors matching their local dimensions', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const origGetUniformLocation = WebGL2RenderingContext.prototype.getUniformLocation;
    const origClear = WebGL2RenderingContext.prototype.clear;
    const origUniform4f = WebGL2RenderingContext.prototype.uniform4f;
    const origUniform2f = WebGL2RenderingContext.prototype.uniform2f;
    const names = new WeakMap<WebGLUniformLocation, string>();
    WebGL2RenderingContext.prototype.getUniformLocation = function (program, name) {
      const location = origGetUniformLocation.call(this, program, name);
      if (location) names.set(location, name);
      return location;
    };
    const scope = window as Window & {
      __lastRotatedDraw?: { basis: number[]; size: number[] };
    };
    let currentBasis: number[] = [];
    let currentSize: number[] = [];
    WebGL2RenderingContext.prototype.clear = function (...args) {
      currentBasis = [];
      currentSize = [];
      return origClear.apply(this, args);
    };
    WebGL2RenderingContext.prototype.uniform2f = function (location, a, b) {
      if (location && names.get(location) === 'u_rect_size') currentSize = [a, b];
      return origUniform2f.call(this, location, a, b);
    };
    WebGL2RenderingContext.prototype.uniform4f = function (location, a, b, c, d) {
      if (location && names.get(location) === 'u_basis') {
        currentBasis = [a, b, c, d];
        if (Math.abs(b) > 0.01) {
          scope.__lastRotatedDraw = { basis: currentBasis, size: currentSize };
        }
      }
      return origUniform4f.call(this, location, a, b, c, d);
    };
  });

  await page.goto(glassPage, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
  await page.waitForFunction(() => '__neoverseGlassRenderer' in window);

  const rotated = await page.evaluate(() => {
    const card = document.createElement('div');
    card.className = 'material-glass-elevated';
    card.style.cssText =
      'position:fixed;left:120px;top:120px;width:240px;height:100px;rotate:-5deg;';
    document.body.append(card);
    (
      window as Window & { __neoverseGlassRenderer?: { refresh(force?: boolean): void } }
    ).__neoverseGlassRenderer?.refresh(true);
    const draw = (window as Window & { __lastRotatedDraw?: { basis: number[]; size: number[] } })
      .__lastRotatedDraw;
    card.remove();
    return draw;
  });
  expect(rotated).toBeDefined();
  expect(rotated?.size[0]).toBeCloseTo(240, 0);
  expect(rotated?.size[1]).toBeCloseTo(100, 0);
  const rad = (-5 * Math.PI) / 180;
  expect(rotated?.basis[0]).toBeCloseTo(Math.cos(rad), 2);
  expect(rotated?.basis[1]).toBeCloseTo(Math.sin(rad), 2);
});

test('native and fallback popovers keep a narrow local rim without duplicate canvas draws', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const origGetUniformLocation = WebGL2RenderingContext.prototype.getUniformLocation;
    const origClear = WebGL2RenderingContext.prototype.clear;
    const origUniform4f = WebGL2RenderingContext.prototype.uniform4f;
    const names = new WeakMap<WebGLUniformLocation, string>();
    WebGL2RenderingContext.prototype.getUniformLocation = function (program, name) {
      const location = origGetUniformLocation.call(this, program, name);
      if (location) names.set(location, name);
      return location;
    };
    const scope = window as Window & { __latestGlRects?: number[][] };
    let current: number[][] = [];
    WebGL2RenderingContext.prototype.clear = function (...args) {
      current = [];
      scope.__latestGlRects = current;
      return origClear.apply(this, args);
    };
    WebGL2RenderingContext.prototype.uniform4f = function (location, a, b, c, d) {
      if (location && names.get(location) === 'u_rect') current.push([a, b, c, d]);
      return origUniform4f.call(this, location, a, b, c, d);
    };
  });

  const popover = page.locator('.ui-popover__content').first();

  const readRim = () =>
    popover.evaluate((panel) => {
      (
        window as Window & { __neoverseGlassRenderer?: { refresh(force?: boolean): void } }
      ).__neoverseGlassRenderer?.refresh(true);
      const rect = panel.getBoundingClientRect();
      const edge = getComputedStyle(panel, '::before');
      const beforeDisplay = edge.display;
      const maskComposite = edge.maskComposite;
      const edgeWidth = edge.paddingTop;
      const bodyFilter = getComputedStyle(panel).backdropFilter;
      const glRects = (window as Window & { __latestGlRects?: number[][] }).__latestGlRects ?? [];
      const matchedGl = glRects.some(
        (entry) =>
          Math.abs((entry[0] ?? 0) - rect.left) < 1 &&
          Math.abs((entry[1] ?? 0) - rect.top) < 1 &&
          Math.abs((entry[2] ?? 0) - rect.width) < 1 &&
          Math.abs((entry[3] ?? 0) - rect.height) < 1,
      );
      return { beforeDisplay, maskComposite, edgeWidth, bodyFilter, matchedGl };
    });

  for (const fallback of [false, true]) {
    if (fallback) await disablePopoverApi(page);
    await page.goto('/frame?theme=light&lang=en#overlays');
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    await page.locator('.ui-popover__trigger').first().click();
    await expect(popover).toHaveCSS('opacity', '1');
    const result = await readRim();
    expect(result.beforeDisplay).toBe('block');
    expect(result.maskComposite).toMatch(/^subtract\b/);
    expect(result.edgeWidth).toBe('1.25px');
    expect(result.bodyFilter).toContain('blur(18px)');
    expect(result.matchedGl).toBe(false);
  }
});

test('Solid and Frosted stay dormant until an explicit Glass surface is drawn', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = { contexts: 0 };
    (window as Window & { __solidOptics?: typeof state }).__solidOptics = state;
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (String(type).startsWith('webgl')) state.contexts += 1;
      return original.apply(this, [type, ...args] as never);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });

  await page.goto('/frame?theme=light&lang=en&fps=0&material=solid#forms', {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForFunction(() => '__neoverseGlassRenderer' in window);
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-neoverse-material', 'solid');
  await expect(root).not.toHaveAttribute('data-neoverse-glass-renderer');
  await expect(page.locator(canvasSelector)).toHaveCount(0);
  await expect(
    page.locator(
      '.material-glass-subtle, .material-glass-elevated, .material-glass-immersive, [data-surface^="glass-"]',
    ),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () => (window as Window & { __solidOptics?: { contexts: number } }).__solidOptics?.contexts,
    ),
  ).toBe(0);
  await root.evaluate((element) => element.setAttribute('data-neoverse-material', 'frosted'));
  // The outer section owns the Frosted panel blur; the nested textarea skips double-blur.
  await expect(page.locator('#forms-textarea')).toHaveCSS('backdrop-filter', /blur\(30px\)/);
  await expect(page.locator('#forms-notes')).toHaveCSS('backdrop-filter', 'none');
  await expect(page.locator(canvasSelector)).toHaveCount(0);
  expect(
    await page.evaluate(
      () => (window as Window & { __solidOptics?: { contexts: number } }).__solidOptics?.contexts,
    ),
  ).toBe(0);

  await page.evaluate(() => {
    const probe = document.createElement('article');
    probe.dataset.solidProbe = '';
    probe.className = 'material-glass-elevated';
    probe.style.cssText = 'position:fixed;top:24px;left:24px;width:160px;height:120px';
    document.body.append(probe);
  });
  await expect(page.locator(canvasSelector)).toHaveCount(1);
  await expect(root).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
  // Mounting an explicit Glass card must not leak WebGL form shadows onto Frosted fields.
  const frostedShadow = await page
    .locator('#forms-notes')
    .evaluate((element) => getComputedStyle(element).boxShadow);
  expect(frostedShadow).not.toContain('rgba(71, 105, 126');
  expect(
    await page.evaluate(
      () => (window as Window & { __solidOptics?: { contexts: number } }).__solidOptics?.contexts,
    ),
  ).toBe(1);

  await page.evaluate(() => document.querySelector('[data-solid-probe]')?.remove());
  await expect(page.locator(canvasSelector)).toHaveCount(0);
  await expect(root).not.toHaveAttribute('data-neoverse-glass-renderer');
});

test('Aurora Glass form controls drop fallback inset shadows and CSS rims under WebGL', async ({
  page,
}) => {
  for (const theme of ['light', 'dark'] as const) {
    await page.goto(`/react-fixture?theme=${theme}&lang=en&material=glass&contract-fixtures=1`, {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    await expect(page.locator('.ui-input').first()).toBeVisible();

    const fallbackInset =
      theme === 'light'
        ? 'rgba(14, 34, 44, 0.08) 0px -1px 2px 0px inset'
        : 'rgba(0, 0, 0, 0.18) 0px -1px 2px 0px inset';
    const state = await page.evaluate(() => {
      const read = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) throw new Error(`Missing ${selector}`);
        return {
          shadow: getComputedStyle(element).boxShadow,
          beforeDisplay: getComputedStyle(element, '::before').display,
        };
      };
      return {
        input: read('.ui-input'),
        textarea: read('.ui-textarea'),
        textareaShell: read('.ui-textarea-shell'),
        select: read('.ui-select'),
        choice: read('.ui-choice__control'),
      };
    });
    expect(state.input.shadow).not.toContain(fallbackInset);
    expect(state.textarea.shadow).not.toContain(fallbackInset);
    expect(state.select.shadow).not.toContain(fallbackInset);
    expect(state.choice.shadow).not.toContain(fallbackInset);
    expect(state.textareaShell.beforeDisplay).toBe('none');
    expect(state.select.beforeDisplay).toBe('none');
    expect(state.choice.beforeDisplay).toBe('none');

    const toggle = page.locator('[data-react-adapter="UiSwitch"]').getByRole('switch');
    await toggle.uncheck();
    const track = page.locator('[data-react-adapter="UiSwitch"] .ui-switch__control');
    await expect(track).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    await expect(track).not.toHaveCSS('box-shadow', /0px 0px 0px [1-9][\d.]*px/);
    const offFill = await track.evaluate((element) => getComputedStyle(element).backgroundColor);
    await toggle.check();
    await expect(track).not.toHaveCSS('background-color', offFill);
    await toggle.uncheck();
    await track.evaluate((element) => element.setAttribute('data-neoverse-glass-edge-pass', 'css'));
    await expect(track).toHaveCSS('box-shadow', /inset/);
    await expect(track).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  }
});
