import { measureContrast } from '../../support/contrast';
import { expect, test } from '../../support/e2e';

test.describe('search form contrast', () => {
  test('the dark Glass SearchBox placeholder stays readable over white', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto('/?theme=dark&material=glass&lang=zh#forms-search-box');
    const query = '#forms-search-box .ui-search-box__query';
    const placeholder = `${query} input:placeholder-shown`;
    await expect(page.locator(placeholder)).toBeVisible();
    await page.locator(query).evaluate((element) => {
      if (!element.parentElement) throw new Error('Missing SearchBox backdrop');
      element.parentElement.style.background = 'white';
    });
    const [sample] = await page.evaluate(measureContrast, [{ placeholder }]);
    expect(sample?.ratio).toBeGreaterThanOrEqual(4.5);
  });

  for (const theme of ['light', 'dark'] as const) {
    for (const material of ['glass', 'solid', 'frosted'] as const) {
      test(`search suggestions separate the chosen result from keyboard focus in ${theme} ${material}`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(`/?theme=${theme}&material=${material}&lang=zh#forms-search-box`);
        const input = page.locator('[data-specimen-search-suggestions]').getByRole('combobox');
        const controls = await input.getAttribute('aria-controls');
        const selector = `[id=${JSON.stringify(controls)}]`;
        const panel = page.locator(selector);
        const selected = panel.getByRole('option', { selected: true });
        await input.press('ArrowDown');
        await panel.getByRole('option').nth(1).click();
        await expect(panel).toBeHidden();
        await input.press('ArrowDown');
        await expect(selected).toBeVisible();
        await expect(selected.locator('svg')).toBeVisible();

        const row = `${selector} [aria-selected="true"]`;
        const [fill, label, description] = await page.evaluate(measureContrast, [
          { fill: row },
          row,
          `${row} .ui-combobox__option-description`,
        ]);
        expect(fill?.ratio).toBeGreaterThanOrEqual(1.25);
        expect(label?.ratio).toBeGreaterThanOrEqual(4.5);
        expect(description?.ratio).toBeGreaterThanOrEqual(4.5);

        const selectionPaint = await selected.evaluate(
          (node) => getComputedStyle(node).backgroundColor,
        );
        await expect(selected).toHaveAttribute('data-active', '');
        await input.press('ArrowDown');
        await expect(panel.locator('[data-active]')).toHaveAttribute('aria-selected', 'false');
        const [targetFill] = await page.evaluate(measureContrast, [
          { fill: `${selector} [data-active]` },
        ]);
        expect(targetFill?.ratio).toBeGreaterThan(1.05);
        expect(targetFill?.background).toBe(fill?.background);
        await expect(selected).toHaveCSS('background-color', selectionPaint);
      });
    }
  }
});

for (const theme of ['light', 'dark'] as const) {
  for (const material of ['solid', 'frosted', 'glass'] as const) {
    test(`${theme} ${material}: grouped and standalone inputs paint the same field surface`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(
        `/react-fixture?theme=${theme}&material=${material}&lang=en&contract-fixtures=1`,
      );
      const input = page.locator('[data-react-adapter="UiInput"]').first();
      const group = page.locator('[data-react-adapter="UiInputGroup"] .ui-input-group');
      const groupInput = group.locator('.ui-input');
      const search = page.locator('[data-contract-searchbox] .ui-search-box__query');
      await expect(group).toBeVisible();

      const field = await input.evaluate((node) => {
        const style = getComputedStyle(node);
        return { fill: style.backgroundColor, blur: style.backdropFilter };
      });
      await expect(group).toHaveCSS('background-color', field.fill);
      await expect(group).toHaveCSS('backdrop-filter', field.blur);
      await expect(search).toHaveCSS('background-color', field.fill);
      await expect(search).toHaveCSS('backdrop-filter', field.blur);
      await expect(groupInput).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(groupInput).toHaveCSS('backdrop-filter', 'none');
    });
  }
}
