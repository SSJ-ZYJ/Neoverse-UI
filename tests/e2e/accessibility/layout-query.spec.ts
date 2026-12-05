import { expect, test } from '@playwright/test';

for (const fixture of [
  { framework: 'Vue', path: '/frame?theme=light&lang=en#layout-shape-spacing' },
  { framework: 'React', path: '/react-fixture?theme=light&lang=en&contract-fixtures=1' },
]) {
  test(`${fixture.framework} scopes layout to each named container without a viewport fallback`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 980 });
    await page.goto(fixture.path, { waitUntil: 'domcontentloaded' });
    const root = page.locator('[data-contract-layout-query]');
    const wide = root.locator('[data-query-scope=wide]');
    const narrow = root.locator('[data-query-scope=narrow]');
    const nested = wide.locator('[data-query-scope=nested]');
    const tracks = (locator: ReturnType<typeof page.locator>) =>
      locator.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    const wideGrid = wide.locator(':scope > [data-query-grid]');
    await expect(wideGrid).toBeAttached({ timeout: 15_000 });
    if (fixture.framework === 'Vue') {
      const slider = root.getByRole('slider', { name: 'Target container width' });
      await slider.focus();
      await slider.press('Home');
      await expect(root.locator('output')).toHaveText('18 rem');
      await expect.poll(() => tracks(wideGrid)).toBe(1);
      await slider.press('End');
      await expect(root.locator('output')).toHaveText('60 rem');
      await root.locator('[data-query-details] > summary').click();
      await root.locator('[data-query-fallback] > summary').click();
    }
    await expect.poll(() => tracks(wideGrid)).toBe(3);
    await expect.poll(() => tracks(narrow.locator('[data-query-grid]'))).toBe(1);
    await expect.poll(() => tracks(nested.locator('[data-query-grid]'))).toBe(1);
    await expect.poll(() => tracks(wide.locator('[data-query-unrelated] > *'))).toBe(3);
    await expect.poll(() => tracks(root.locator('[data-query-unscoped]'))).toBe(1);
    await expect(wide.locator('[data-query-stack]')).toHaveCSS('flex-direction', 'row');
    await expect(narrow.locator('[data-query-stack]')).toHaveCSS('flex-direction', 'column');

    const wideGap = await wideGrid.evaluate((el) => Number.parseFloat(getComputedStyle(el).gap));
    const narrowGap = await narrow
      .locator('[data-query-grid]')
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).gap));
    expect(wideGap).toBeGreaterThan(narrowGap);
    const rem = await page.evaluate(() =>
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
    for (const [threshold, below, at] of [
      [40, 1, 2],
      [56, 2, 3],
    ] as const) {
      for (const delta of [-1, 0, 1]) {
        await wide.evaluate(
          (el, width) => {
            el.style.inlineSize = `${width}px`;
          },
          threshold * rem + delta,
        );
        await expect.poll(() => tracks(wideGrid)).toBe(delta < 0 ? below : at);
      }
    }
    // The viewport did not move while the columns changed; the nested scope
    // still owns its own base styles even though its parent is now wide.
    expect(await page.evaluate(() => window.innerWidth)).toBe(1920);
    await expect.poll(() => tracks(nested.locator('[data-query-grid]'))).toBe(1);
  });
}
