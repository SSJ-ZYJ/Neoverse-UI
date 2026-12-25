import { expect, test } from '@playwright/test';

test('Colors offers separate palette and semantic previews without sideways scrolling', async ({
  page,
}) => {
  const workspace = page.locator('[data-design-lab-workspace]');
  const explorer = page.locator('[data-playground-navigation]');
  const firstScale = workspace.locator('[data-color-scale]').first();
  const roles = workspace.locator('[data-color-roles]');
  for (const [route, showsPalettes, showsRoles] of [
    ['foundation-colors', true, false],
    ['foundation-semantic-colors', false, true],
  ] as const) {
    await page.goto(`/?theme=dark&lang=zh#${route}`, { waitUntil: 'domcontentloaded' });
    const regions = [workspace];
    if (showsPalettes) {
      await expect(firstScale).toBeVisible();
      await expect(firstScale.locator('code').first()).toHaveText('50');
      await expect(firstScale.locator('code').last()).toHaveText('950');
      regions.push(firstScale);
    } else {
      await expect(firstScale).toHaveCount(0);
    }
    if (showsRoles) {
      await expect(roles.locator('[data-color-swatch-variable]').first()).toHaveText(
        '--neoverse-color-surface-canvas',
      );
      await expect(roles.locator('[data-color-swatch-class]').first()).toHaveText(
        'bg-surface-canvas',
      );
      regions.push(roles);
    } else {
      await expect(roles).toHaveCount(0);
    }
    for (const region of regions) {
      expect(
        await region.evaluate((element) => element.scrollWidth - element.clientWidth),
      ).toBeLessThanOrEqual(1);
    }
    const filtered = await workspace
      .locator('[data-color-swatch-cell]')
      .evaluateAll((cells) =>
        cells.some((cell) => getComputedStyle(cell).backdropFilter !== 'none'),
      );
    expect(filtered).toBe(false);
  }
  for (const id of ['foundation-colors', 'foundation-semantic-colors']) {
    await expect(explorer.locator(`a[href="#${id}"]`)).toBeAttached();
  }
});

test('the primitive palette reports the color painted by an overridden token', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.goto('/?lang=en#foundation-semantic-colors');
  await expect(page.locator('[data-color-swatch-variable]').first()).toBeVisible();
  await page.locator('html').evaluate((root) => {
    root.style.setProperty('--neoverse-color-neutral-50', '#123456');
  });
  await page.goto('/?lang=en#foundation-colors');
  const swatch = page.locator('[data-primitive-color="--neoverse-color-neutral-50"]');
  await expect(swatch).toHaveCSS('background-color', 'rgb(18, 52, 86)');
  await expect(swatch.locator('..')).toContainText('#123456');
});

test('the reduced transparency preview prefers a custom segment color through hover and press', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?lang=en&material=glass#composition-accessibility-mode');
  const group = page.locator('[data-composition-mode="accessibility"]').getByRole('radiogroup');
  const thumb = group.locator('.ui-segmented-control__slider');
  const selected = group.getByRole('radio', { checked: true });
  await group.evaluate((root) => {
    root.style.setProperty('--neoverse-effect-choice-selected-fill-opaque', '#112233');
    root.style.setProperty('--neoverse-effect-choice-selected-hover-fill-opaque', '#223344');
    root.style.setProperty('--neoverse-effect-choice-selected-press-fill-opaque', '#334455');
  });
  await expect(thumb).toHaveCSS('backdrop-filter', 'none');
  await expect(thumb).toHaveCSS('background-color', 'rgb(17, 34, 51)');
  await selected.hover();
  await expect(thumb).toHaveCSS('background-color', 'rgb(34, 51, 68)');
  await page.mouse.down();
  await expect(thumb).toHaveCSS('background-color', 'rgb(51, 68, 85)');

  await group.evaluate((root) => {
    root.style.setProperty('--neoverse-control-segmented-active-opaque-fill', '#123456');
  });
  const custom = 'rgb(18, 52, 86)';
  await expect(thumb).toHaveCSS('background-color', custom);
  await page.mouse.up();
  await expect(thumb).toHaveCSS('background-color', custom);
  await page.mouse.move(0, 0);
  await expect(thumb).toHaveCSS('background-color', custom);
});
