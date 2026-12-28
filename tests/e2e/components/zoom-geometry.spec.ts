import { chromium, expect, test } from '@playwright/test';
import { installCssZoomGeometry } from '../../../packages/overlay-runtime/src/css-zoom-geometry';

for (const legacy of [false, true]) {
  test.describe(legacy ? 'Embedded Chromium' : 'Standard Chromium', () => {
    test('zoomed navigation and transformed hit targets share viewport coordinates @desktop-baseline', async ({
      baseURL,
    }) => {
      if (!baseURL) throw new Error('The geometry fixture needs the Playwright base URL');
      const browser = await chromium.launch({
        args: legacy ? ['--disable-blink-features=StandardizedBrowserZoom'] : [],
      });
      try {
        const page = await browser.newPage({
          baseURL,
          deviceScaleFactor: 1.5,
          reducedMotion: 'reduce',
        });
        await page.addInitScript(() => {
          const { getClientRects, getBoundingClientRect } = Element.prototype;
          Object.defineProperty(window, 'geometryChanged', {
            get: () => [
              getClientRects !== Element.prototype.getClientRects,
              getBoundingClientRect !== Element.prototype.getBoundingClientRect,
            ],
          });
        });
        await page.goto('/frame?theme=light&lang=en#dock');
        const dock = page.locator('[data-dock-specimen="standard"] .ui-dock');
        await expect(dock.locator('.ui-control-surface__indicator')).toBeVisible();
        expect(await page.evaluate(() => Reflect.get(window, 'geometryChanged'))).toEqual([
          legacy,
          legacy,
        ]);
        // Simulate a fresh copy of the module during hot replacement.
        await page.evaluate<void, undefined>(installCssZoomGeometry, undefined);
        for (const zoom of [0.8, 1.25, 1.5]) {
          await dock.evaluate((element, factor) => {
            (element as HTMLElement).style.zoom = String(factor);
          }, zoom);
          await expect
            .poll(() =>
              dock.evaluate((element) => {
                const marker = element
                  .querySelector('.ui-navigation-item--active .ui-navigation-item__indicator')
                  ?.getBoundingClientRect();
                const indicator = element
                  .querySelector('.ui-control-surface__indicator')
                  ?.getBoundingClientRect();
                if (!marker || !indicator) throw new Error('Missing navigation indicator');
                return Math.max(
                  Math.abs(marker.x - indicator.x),
                  Math.abs(marker.y - indicator.y),
                  Math.abs(marker.width - indicator.width),
                  Math.abs(marker.height - indicator.height),
                );
              }),
            )
            .toBeLessThan(0.75);
          const result = await page.evaluate((factor) => {
            const parent = document.createElement('div');
            parent.style.cssText = `position:fixed;inset:30px auto auto 30px;zoom:${1.25 * factor};z-index:2147483647`;
            const child = document.createElement('div');
            child.style.cssText = 'width:17px;height:19px;zoom:0.8;transform:translate(3px,4px)';
            parent.append(child);
            document.body.append(parent);
            try {
              const rect = child.getBoundingClientRect();
              const list = child.getClientRects();
              const first = list.item(0);
              if (!first || !list[0]) throw new Error('Missing client rectangles');
              return {
                error: Math.max(
                  Math.abs(rect.width - 17 * factor),
                  Math.abs(rect.height - 19 * factor),
                  Math.abs(rect.x - list[0].x),
                  Math.abs(rect.y - first.y),
                  Math.abs(rect.width - first.width),
                  Math.abs(rect.height - first.height),
                ),
                hit:
                  document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) ===
                  child,
                iterable: [...list].length === 1 && list.item(1) === null,
              };
            } finally {
              parent.remove();
            }
          }, zoom);
          expect(result.error).toBeLessThan(0.1);
          expect(result.hit && result.iterable).toBe(true);
        }
      } finally {
        await browser.close();
      }
    });
  });
}
