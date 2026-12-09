import { expect, test } from '@playwright/test';

for (const [framework, path] of [
  ['Vue', '/frame?theme=light&lang=en#layout-schema'],
  ['React', '/react-fixture?theme=light&lang=en&contract-fixtures=1'],
] as const) {
  test(`${framework} renders a responsive schema and keeps the same action when the layout changes`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const demo = page.locator('[data-contract-layout-schema]');
    const cards = demo.locator('[data-schema-node="chapters"]');
    const action = demo.locator('[data-schema-node="bookmark"]');
    const preset = demo.locator('[data-schema-preset]');
    const status = demo.locator('[data-schema-status]');
    await expect(action).toBeVisible({ timeout: 15_000 });

    const tracks = () =>
      cards.evaluate((el) => {
        const bounds = el.getBoundingClientRect();
        const children = [...el.children].map((child) => child.getBoundingClientRect());
        const [first, second] = children;
        if (!first || !second) throw new Error('Expected both sections');
        return {
          sameRow: Math.abs(first.top - second.top) < 1,
          fits: children.every(
            (rect) => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1,
          ),
        };
      });

    await expect.poll(tracks).toEqual({ sameRow: false, fits: true });
    await action.focus();
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('Bookmarks: 1');
    const original = await action.elementHandle();

    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect.poll(tracks).toEqual({ sameRow: true, fits: true });
    await expect(action).toBeFocused();
    await preset.evaluate((el: HTMLButtonElement) => el.click());
    await expect(preset).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(tracks).toEqual({ sameRow: false, fits: true });
    await expect(action).toBeFocused();
    expect(await original?.evaluate((el) => el === document.activeElement)).toBe(true);
    await page.keyboard.press('Space');
    await expect(status).toHaveText('Bookmarks: 2');
  });
}
