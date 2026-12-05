import { expect, test } from '@playwright/test';

for (const fixture of [
  { framework: 'Vue', path: '/frame?theme=light&lang=en#layout-shape-spacing' },
  { framework: 'React', path: '/react-fixture?theme=light&lang=en&contract-fixtures=1' },
]) {
  test(`${fixture.framework} page regions reflow without resetting a focused draft`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 980 });
    await page.goto(fixture.path, { waitUntil: 'domcontentloaded' });
    const shell = page.locator('[data-contract-app-shell]');
    const draft = shell.getByRole('textbox', { name: 'Task name' });
    await expect(draft).toBeVisible({ timeout: 15_000 });
    await draft.fill('Review layout');
    await draft.focus();
    const node = await draft.elementHandle();

    for (const width of [320, 1023, 1024, 1025, 1279, 1280, 1281, 2560]) {
      await page.setViewportSize({ width, height: 980 });
      const viewport = await page.evaluate(() => [
        matchMedia('(min-width: 64rem)').matches,
        matchMedia('(min-width: 80rem)').matches,
      ]);
      const placement = await shell.evaluate((el) => {
        const body = el.querySelector('.ui-app-shell__body');
        if (!body) throw new Error('Missing shell body');
        const [start, main, end] = Array.from(body.children, (child) =>
          child.getBoundingClientRect(),
        );
        if (!start || !main || !end) throw new Error('Expected three regions in source order');
        return {
          left: main.left > start.left,
          right: end.left > main.left,
          fits: body.scrollWidth <= body.clientWidth + 1,
          animations: el.getAnimations().length + body.getAnimations().length,
        };
      });
      expect(placement).toEqual({
        left: viewport[0],
        right: viewport[1],
        fits: true,
        animations: 0,
      });
      await expect(draft).toHaveValue('Review layout');
      await expect(draft).toBeFocused();
    }
    expect(await node?.evaluate((el) => el === document.activeElement)).toBe(true);
    await shell.getByRole('link', { name: 'Overview' }).focus();
    await page.keyboard.press('Tab');
    await expect(draft).toBeFocused();
  });
}
