import { adapters, controlledPanel, expect, test, themes } from '../../support/e2e';
import { cornerSupport, expectCorners, setRound } from '../../support/material';
import { chooseOption, showInspector, usesDrawers } from '../../support/playground';

const cornerMaterials = ['solid', 'frosted', 'glass'] as const;

test.describe('material corners', () => {
  test.use({ reducedMotion: 'reduce' });
  for (const theme of themes) {
    test(`readers compare both corner shapes on the radius page in ${theme}`, async ({ page }) => {
      await page.goto(`/?theme=${theme}&lang=en#layout-shape-radius`);
      await expect(page.locator('#radius-corners')).toBeVisible();
      const { continuous, round, shape } = await cornerSupport(page);
      for (const material of cornerMaterials) {
        const scene = page.locator(`[data-core-material="${material}"]`);
        const sample = scene.locator('[data-core-corner="continuous"]');
        const baseline = scene.locator('[data-core-corner="round"]');
        await expect(sample).toHaveAttribute(
          'data-core-corner-effective',
          continuous ? 'continuous' : 'round',
        );
        await expect(scene.locator('[data-core-corner-fallback]')).toBeVisible({
          visible: !continuous,
        });
        await expectCorners(baseline, round);
        await expectCorners(sample, shape);
        await expect(sample).toHaveCSS(
          'border-top-left-radius',
          await baseline.evaluate((node) => getComputedStyle(node).borderTopLeftRadius),
        );
      }
    });

    test(`dialogs follow their material in ${theme}`, async ({ page }) => {
      await page.goto(`/frame?theme=${theme}&lang=en#materials-core`);
      const { shape } = await cornerSupport(page);
      for (const material of cornerMaterials) {
        const scene = page.locator(`[data-core-material="${material}"]`);
        const trigger = scene.locator('[data-core-role="primary"]');
        await trigger.press('Enter');
        const dialog = page.locator('dialog[data-core-role="dialog"][open]');
        await expect(dialog).toBeVisible();
        await expectCorners(dialog, shape);
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
      }
    });

    test(`nested panels and keyboard selections in ${theme}`, async ({ page }) => {
      await page.goto(`/frame?theme=${theme}&lang=en#materials`);
      const { round, shape } = await cornerSupport(page);
      for (const material of cornerMaterials) {
        const parent = page.locator(`[data-nesting-parent="${material}"]`);
        await expectCorners(parent, shape);
        await expectCorners(parent.locator('[data-nesting-child]'), shape, 3);
        await expectCorners(parent.locator('[data-nesting-button]'), shape, 3);

        const states = page.locator(`[data-states-column="${material}"]`);
        const capsule = states.locator('.ui-switch__control, .ui-switch__thumb');
        await expectCorners(capsule, round, 2, true);
        const tabs = states.getByRole('tab');
        await tabs.first().press('ArrowRight');
        await expect(tabs.last()).toBeFocused();
        await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
        await expect(tabs.last()).toHaveCSS('outline-style', 'solid');
        await expectCorners(tabs.last(), shape);
        const plate = states.locator('.ui-tabs__indicator[data-ready="true"]');
        await expect(plate).toBeVisible();
        await expectCorners(plate, shape);
      }
    });
  }

  test('a pill select keeps its trigger and shadow aligned without reshaping the menu', async ({
    page,
  }) => {
    await page.goto('/?theme=light&material=glass&lang=en#forms-select');
    const { round, shape, continuous } = await cornerSupport(page);
    const trigger = page.locator('#forms-select [data-form-select]');
    const inspector = await showInspector(page, usesDrawers(page));
    await chooseOption(inspector, 'radius', 'Pill');
    if (usesDrawers(page)) await page.keyboard.press('Escape');
    await expectCorners(trigger, round, 1, true);
    await expectCorners(trigger.locator('..'), round, 1, true);
    await trigger.press('ArrowDown');
    const panel = await controlledPanel(trigger);
    await expect(panel).toBeVisible();
    await expectCorners(panel, shape);
    await expect(panel).toHaveCSS('border-top-left-radius', continuous ? '16px' : '12px');
  });

  test('React radius choices follow the painted plate without changing nested controls', async ({
    page,
  }) => {
    await page.goto('/react-fixture?theme=light&material=glass&lang=en&contract-fixtures=1');
    const { continuous, round, shape } = await cornerSupport(page);
    const card = page.locator('[data-contract-corners]');
    await expect(card).toHaveCSS('border-radius', '0px');
    const button = card.getByRole('button');
    await expect(button).toHaveCSS('border-radius', continuous ? '12px' : '8px');
    await expectCorners(button, shape);
    for (const plate of [
      card.getByRole('link'),
      card.locator('.ui-input-shell'),
      card.getByRole('textbox'),
    ]) {
      await expectCorners(plate, round, 1, true);
    }
    const details = card.locator('details');
    await expect(details).toHaveCSS('border-radius', '8px');
    await expect(details.locator('summary')).toHaveCSS('border-radius', '4px');
    const group = card.getByRole('radiogroup');
    await group.getByRole('radio').last().click();
    await expect(group.getByRole('radio').last()).toBeChecked();
    for (const plate of [
      group,
      group.getByRole('radio').last(),
      group.locator('.ui-segmented-control__slider'),
    ]) {
      await expect(plate).toHaveCSS('border-radius', '0px');
    }
  });

  for (const material of cornerMaterials) {
    test(`reading and control corners in ${material}`, async ({ page }) => {
      await page.goto(
        `/react-fixture?theme=light&material=${material}&lang=en&contract-fixtures=1`,
      );
      const { round, shape } = await cornerSupport(page);
      const table = page.locator('[data-react-adapter="UiTable"]');
      await expectCorners(table, shape);
      await expectCorners(table.locator('thead th').first(), shape);
      await expect(table.locator('..')).toHaveCSS('border-top-left-radius', '0px');
      await expect(table.locator('..')).not.toHaveCSS('border-bottom-left-radius', '0px');
      const carousel = page.locator('[data-react-adapter="UiCarousel"]');
      await expectCorners(carousel.locator('.ui-carousel__frame'), shape);
      await expectCorners(carousel.locator('.ui-carousel__viewport'), shape);
      const code = page.locator('[data-react-adapter="UiCodeBlock"]');
      await expectCorners(code.locator('.ui-code-block__language-tabs'), shape);
      const tabs = code.getByRole('tab');
      await tabs.last().click();
      await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
      await expectCorners(tabs.last(), shape);
      await expectCorners(code.locator('.ui-code-block__tab-indicator'), shape);
      for (const selector of [
        '.ui-disclosure__summary',
        '.ui-tree__row',
        '[data-react-adapter="UiSkeleton"]',
        '.ui-section-title > svg:first-of-type',
      ])
        await expectCorners(page.locator(selector).first(), shape);
      for (const selector of [
        '.ui-checkbox > .ui-choice__control',
        '.ui-icon-button',
        '.ui-tree__toggle',
        '.ui-code-block__copy',
        '.ui-combobox__toggle',
        '.ui-data-table__page',
        '.ui-pagination__button',
        '.ui-pagination__indicator',
      ]) {
        await expectCorners(page.locator(selector).first(), round);
      }
      const radio = page.locator('.ui-radio > .ui-choice__control').first();
      await expectCorners(radio, round, 1, true);
    });
  }

  test('native Glass keeps matching round corners across material boundaries', {
    tag: ['@desktop-baseline', '@chromium-materials'],
  }, async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en&glass=native#layout-shape-radius');
    const samples = page.locator('[data-core-corner="continuous"]');
    await page
      .locator('[data-core-material="glass"] [data-core-corner="continuous"]')
      .scrollIntoViewIfNeeded();
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'native');
    await expectCorners(samples, (await cornerSupport(page)).round, 3);
    await expect(samples.first()).toHaveCSS('border-top-left-radius', '24px');
    await expect(page.locator('[data-core-corner-fallback]:visible')).toHaveCount(3);
  });
});

test.describe('corner inheritance', () => {
  test.use({ reducedMotion: 'reduce' });

  test('skeleton plates follow their scope without squaring avatar and line ends', async ({
    page,
  }) => {
    await page.goto('/frame?theme=dark&material=glass&lang=en#status-feedback');
    const { round, shape } = await cornerSupport(page);
    const scope = page.locator('#status-feedback-skeleton');
    for (const localRound of [false, true]) {
      await setRound(scope, localRound);
      for (const variant of ['rect', 'title']) {
        await expectCorners(
          scope.locator('.ui-skeleton--' + variant).first(),
          localRound ? round : shape,
        );
      }
      for (const selector of [
        '.ui-skeleton--avatar',
        '.ui-skeleton--circle',
        '.ui-skeleton-line .ui-skeleton',
      ]) {
        await expectCorners(scope.locator(selector).first(), round, 1, true);
      }
    }
  });

  test('highlighted prose follows the reading plate', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#foundation-prose');
    const { shape } = await cornerSupport(page);
    await expectCorners(page.locator('.neoverse-prose mark').first(), shape);
  });

  test('motion tracks keep capsule ends over a recessed surface', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#foundation-motion');
    const { round } = await cornerSupport(page);
    await expectCorners(page.locator('.motion-token-card__track').first(), round, 1, true);
  });

  for (const adapter of adapters) {
    test(
      adapter.name + ': open dialogs follow a local corner change without reshaping peers',
      async ({ page }) => {
        await page.goto(adapter.url('light', 'overlays'));
        const { round, shape } = await cornerSupport(page);
        const scope = page.locator(
          adapter.name === 'Vue' ? '#overlays-dialog' : '[data-react-adapter="UiDialog"]',
        );
        const trigger = scope.locator('[data-dialog-open]');
        await setRound(scope, true);
        await trigger.press('Enter');
        const panel = page.locator('dialog.ui-dialog[open]');
        await expect(panel).toBeVisible();
        await expectCorners(panel, round);
        await expectCorners(page.locator('[data-drawer-open]').first(), shape);
        await setRound(scope, false);
        await expectCorners(panel, shape);
        await setRound(scope, true);
        await expectCorners(panel, round);
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
      },
    );

    test(`${adapter.name}: the date panel follows its scope while calendar keys stay round`, async ({
      page,
    }) => {
      await page.goto(adapter.url('dark', 'forms'));
      const { round, shape } = await cornerSupport(page);
      const form = page.locator('[data-text-contract-form]');
      const field = form.locator('#contract-start');
      await setRound(form, true);
      await field.click();
      const panel = await controlledPanel(field);
      await expect(panel).toBeVisible();
      const day = panel.locator('.ui-date-picker__day').first();
      await expectCorners(panel, round);
      await expectCorners(day, round);
      await setRound(form, false);
      await expectCorners(panel, shape);
      await expectCorners(day, round);
      await expectCorners(panel.locator('.ui-date-picker__nav').first(), round);
    });
  }
});
