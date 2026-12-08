import { expect, test } from '../../support/e2e';

test.describe('tabs', () => {
  for (const adapter of ['Vue', 'React'] as const) {
    test(`${adapter}: tabs follow a horizontal drag and snap to the nearest tab on release`, async ({
      page,
      hasTouch,
    }) => {
      test.skip(hasTouch, 'Held drag uses a fine pointer.');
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
      const first = list.getByRole('tab', { name: /Overview|概览/ });
      const last = list.getByRole('tab', { name: /Activity|动态/ });
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      await page.evaluate(() => document.fonts.ready);
      await last.scrollIntoViewIfNeeded();

      const centerOf = async (locator: typeof first) => {
        const box = await locator.boundingBox();
        if (!box) throw new Error('The tab must be visible');
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      const indicatorCenter = async () => {
        const box = await indicator.boundingBox();
        if (!box) throw new Error('The tab indicator must be visible');
        return box.x + box.width / 2;
      };
      const start = await centerOf(first);
      const end = await centerOf(last);
      const middle = start.x + (end.x - start.x) / 2;
      await expect
        .poll(async () => Math.abs((await indicatorCenter()) - start.x))
        .toBeLessThan(1.5);

      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(middle, start.y, { steps: 4 });
      await expect(indicator).toHaveAttribute('data-dragging', 'true');
      await expect.poll(async () => Math.abs((await indicatorCenter()) - middle)).toBeLessThan(1.5);
      await page.mouse.move(start.x + (end.x - start.x) * 0.8, start.y, { steps: 3 });
      await expect
        .poll(async () => Math.abs((await indicatorCenter()) - (start.x + (end.x - start.x) * 0.8)))
        .toBeLessThan(1.5);
      await expect(first).toHaveAttribute('aria-selected', 'true');
      await page.mouse.up();
      await expect(last).toHaveAttribute('aria-selected', 'true');
      await expect(first).not.toHaveAttribute('aria-selected', 'true');
      await expect(indicator).not.toHaveAttribute('data-dragging', 'true');
      await expect.poll(async () => Math.abs((await indicatorCenter()) - end.x)).toBeLessThan(1.5);
      await expect(tabs.getByRole('tabpanel')).toHaveText(/activity/);

      const listBox = await list.boundingBox();
      if (!listBox) throw new Error('The tab list must be visible');
      await page.mouse.move(end.x, end.y);
      await page.mouse.down();
      await page.mouse.move(start.x, end.y, { steps: 4 });
      await expect(indicator).toHaveAttribute('data-dragging', 'true');
      await page.mouse.move(start.x, listBox.y + listBox.height + 18);
      await page.mouse.up();
      await expect(last).toHaveAttribute('aria-selected', 'true');
      await expect(first).not.toHaveAttribute('aria-selected', 'true');
      await expect.poll(async () => Math.abs((await indicatorCenter()) - end.x)).toBeLessThan(1.5);
    });
  }
});
