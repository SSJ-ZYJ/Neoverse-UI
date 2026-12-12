import { expect, test, withPointerDrag } from '../../support/e2e';

test.describe('tabs', () => {
  for (const adapter of ['Vue', 'React'] as const) {
    test(`${adapter}: dark Glass pill tabs keep a clean selection with a visible keyboard focus`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      await page.goto(
        adapter === 'Vue'
          ? '/frame?theme=dark&material=glass&lang=en#data-display'
          : '/react-fixture?theme=dark&material=glass&lang=en',
      );
      const list = page.locator('[data-tabs-sample="pill"]').getByRole('tablist');
      const indicator = list.locator('.ui-tabs__indicator');
      const selected = list.getByRole('tab', { selected: true });
      await expect(indicator).toHaveAttribute('data-ready', 'true');

      for (const theme of ['dark', 'system']) {
        await page
          .locator('html')
          .evaluate((root, value) => root.setAttribute('data-theme', value), theme);
        await expect(list).toHaveCSS('color-scheme', 'dark');
        await expect(indicator).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
        await expect(indicator).toHaveCSS('box-shadow', 'none');
        await expect(list).toHaveCSS('backdrop-filter', /blur\(/);
        const trackFilter = await list.evaluate(
          (element) => getComputedStyle(element).backdropFilter,
        );
        await expect(indicator).toHaveCSS('backdrop-filter', trackFilter);
      }

      await selected.focus();
      await expect(selected).toHaveCSS('outline-style', 'solid');

      await page.emulateMedia({ forcedColors: 'active' });
      await expect(indicator).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    });

    test(`${adapter}: tabs follow a horizontal drag and snap to the nearest tab on release`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(
        adapter === 'Vue'
          ? '/frame?theme=light&lang=en#data-display'
          : '/react-fixture?theme=light&lang=en',
      );
      const tabs = page.locator(
        adapter === 'Vue'
          ? '#data-display [data-tabs-sample="standard"]'
          : '[data-tabs-sample="standard"]',
      );
      const list = tabs.getByRole('tablist');
      const indicator = list.locator('.ui-tabs__indicator');
      const first = list.getByRole('tab').first();
      const last = list.getByRole('tab').last();
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      await page.evaluate(() => document.fonts.ready);
      await last.scrollIntoViewIfNeeded();

      const centerOf = async (locator: typeof first) => {
        const box = await locator.boundingBox();
        if (!box) throw new Error('The tab must be visible');
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      const distanceFrom = async (x: number) => {
        const box = await indicator.boundingBox();
        if (!box) throw new Error('The tab indicator must be visible');
        return Math.abs(box.x + box.width / 2 - x);
      };
      const start = await centerOf(first);
      const end = await centerOf(last);
      const middle = start.x + (end.x - start.x) / 2;
      await expect.poll(() => distanceFrom(start.x)).toBeLessThan(1.5);

      await withPointerDrag(page, hasTouch, async (pointer) => {
        await pointer.start(start);
        await pointer.move({ x: middle, y: start.y }, 4);
        await expect.poll(() => distanceFrom(middle)).toBeLessThan(1.5);
        const nearLast = start.x + (end.x - start.x) * 0.8;
        await pointer.move({ x: nearLast, y: start.y }, 3);
        await expect.poll(() => distanceFrom(nearLast)).toBeLessThan(1.5);
        await expect(first).toHaveAttribute('aria-selected', 'true');
        await pointer.end();
        await expect(last).toHaveAttribute('aria-selected', 'true');
        await expect(first).not.toHaveAttribute('aria-selected', 'true');
        await expect.poll(() => distanceFrom(end.x)).toBeLessThan(1.5);
        await expect(tabs.getByRole('tabpanel')).toHaveText(/activity/);

        const listBox = await list.boundingBox();
        if (!listBox) throw new Error('The tab list must be visible');
        await pointer.start(end);
        await pointer.move({ x: start.x, y: end.y }, 4);
        await expect.poll(() => distanceFrom(start.x)).toBeLessThan(1.5);
        await pointer.move({ x: start.x, y: listBox.y + listBox.height + 18 });
        await pointer.end();
        await expect(last).toHaveAttribute('aria-selected', 'true');
        await expect(first).not.toHaveAttribute('aria-selected', 'true');
        await expect.poll(() => distanceFrom(end.x)).toBeLessThan(1.5);

        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(indicator).toHaveCSS('transition-duration', '0s');
        await pointer.start(end);
        await pointer.move({ x: start.x, y: end.y }, 5);
        await expect.poll(() => distanceFrom(start.x)).toBeLessThan(1.5);
        await expect(last).toHaveAttribute('aria-selected', 'true');
        await pointer.end();
        await expect(first).toHaveAttribute('aria-selected', 'true');
        await expect.poll(() => distanceFrom(start.x)).toBeLessThan(1.5);
      });
    });
  }
});
