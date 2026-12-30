import { expect, test } from '@playwright/test';
import { measureContrast } from '../../support/contrast';
import { themes } from '../../support/e2e';

for (const theme of themes) {
  test(`spacing and layout selections change tone without framing the label (${theme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/frame?theme=${theme}&lang=en#layout-shape-spacing`);
    for (const selector of ['[data-spacing-placement]', '[data-token-preview="layout"]']) {
      const choice = page.locator(selector).nth(1);
      await expect(choice).toHaveAttribute('aria-pressed', 'false');
      const rest = await choice.evaluate((node) => getComputedStyle(node).backgroundColor);
      await choice.press('Enter');
      await expect(choice).toHaveAttribute('aria-pressed', 'true');
      await expect(choice).not.toHaveCSS('background-color', rest);
      await expect(choice).toHaveCSS('border-top-width', '0px');
      await expect(choice).toHaveCSS('box-shadow', 'none');
      await expect(choice).toHaveCSS('outline-style', 'solid');
      const samples = await page.evaluate(measureContrast, [
        `${selector}[aria-pressed="true"] code`,
      ]);
      expect(samples.length).toBeGreaterThanOrEqual(2);
      for (const sample of samples) {
        expect(sample.ratio, sample.text).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
}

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
  await page.goto('/playground?lang=en#foundation-semantic-colors');
  await expect(page.locator('[data-color-swatch-variable]').first()).toBeVisible();
  await page.locator('html').evaluate((root) => {
    root.style.setProperty('--neoverse-color-neutral-50', '#123456');
  });
  await page.evaluate(() => {
    location.hash = 'foundation-colors';
  });
  const swatch = page.locator('[data-primitive-color="--neoverse-color-neutral-50"]');
  await expect(swatch).toHaveCSS('background-color', 'rgb(18, 52, 86)');
  await expect(swatch.locator('..')).toContainText('#123456');
});

test('the accessibility preview removes blur locally without changing other surfaces', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  for (const theme of ['light', 'dark']) {
    await page.goto(`/?theme=${theme}&material=glass&fps=0#composition-accessibility-mode`);
    const preview = page.locator('[data-composition-mode="accessibility"]');
    for (const material of ['solid', 'frosted', 'glass']) {
      const surface = preview.locator(`[data-accessibility-surface="${material}"]`);
      await expect(surface).toBeVisible();
      await expect(surface).toHaveCSS('backdrop-filter', 'none');
      await expect(surface).toHaveCSS('background-color', /^rgb\(/);
    }
    const glass = preview.locator('[data-accessibility-surface="glass"]');
    await expect(glass.locator('.ui-badge')).toHaveCSS('backdrop-filter', 'none');
    const action = glass.getByRole('button');
    await expect(action).toHaveCSS('backdrop-filter', 'none');
    await expect(action).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    const toolbar = page.locator('header:has([data-playground-material-control])');
    await expect(toolbar).toHaveCSS('backdrop-filter', /blur\(/);
    await preview.getByRole('radio').last().click();
    await expect(preview.locator('[data-specimen-project-summary]')).toHaveCount(3);
    await page.goto(`/frame?theme=${theme}&material=glass&fps=0#composition`);
    const immersive = page.locator('[data-accessibility-surface="glass-immersive"]');
    await expect(immersive).toBeVisible();
    await expect(immersive).toHaveCSS('backdrop-filter', 'none');
    await expect(immersive).toHaveCSS('background-color', /^rgb\(/);
  }
});

test('the workspace keeps task progress while each material paints the toolbar and card', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?lang=en&theme=light&material=glass#composition-standard-mode');
  const scene = page.locator('[data-composition-mode="standard"]');
  const surfaces = scene.locator('[data-composition-surface]');
  const tasks = scene.getByRole('checkbox');
  const progress = scene.getByRole('progressbar');
  await expect(surfaces.first()).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  await expect(surfaces.first().locator('.ui-segmented-control__slider')).toHaveCSS(
    'backdrop-filter',
    'none',
  );
  await expect(surfaces.last()).toHaveCSS('backdrop-filter', /blur\(18px\)/);
  await tasks.last().press('Space');
  await expect(progress).toHaveAttribute('aria-valuenow', '75');
  const picker = page.locator('[data-playground-material-control]:visible');
  for (const [name, group, panel] of [
    ['Solid', 'none', 'none'],
    ['Frosted', /blur\(22px\)/, /blur\(30px\)/],
  ] as const) {
    if (await picker.getByRole('radio').count()) await picker.getByRole('radio', { name }).click();
    else await picker.click();
    await expect(surfaces.first()).toHaveCSS('backdrop-filter', group);
    await expect(surfaces.last()).toHaveCSS('backdrop-filter', panel);
    await expect(tasks.last()).toBeChecked();
    await expect(progress).toHaveAttribute('aria-valuenow', '75');
  }
  const views = scene.getByRole('radio');
  await views.last().click();
  await expect(tasks.first()).toBeDisabled();
  await expect(progress).toHaveAttribute('aria-valuenow', '100');
  await views.first().click();
  await expect(progress).toHaveAttribute('aria-valuenow', '75');
});

test('frame edges stay soft without adding a second backdrop or clipping the content', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  for (const theme of ['light', 'dark']) {
    for (const material of ['solid', 'frosted', 'glass']) {
      await page.goto(`/frame?theme=${theme}&material=${material}&fps=0#forms`);
      const stage = page.locator('.playground-material-backdrop:has(#forms-notes)').first();
      await expect(stage).toBeVisible();
      await expect(stage).toHaveCSS('border-top-width', '0px');
      await expect(stage).toHaveCSS('backdrop-filter', 'none');
      await expect(stage).toHaveCSS('overflow', 'visible');
      const rim = await stage.evaluate((node) => {
        const style = getComputedStyle(node, '::before');
        return [style.backdropFilter, style.maskImage, style.pointerEvents];
      });
      expect(rim).toEqual([
        expect.stringContaining('brightness('),
        expect.stringContaining('gradient('),
        'none',
      ]);
    }
  }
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
