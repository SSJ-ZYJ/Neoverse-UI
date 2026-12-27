import { measureContrast } from '../../support/contrast';
import { colorPixels, expect, test } from '../../support/e2e';

test('dark Glass code cells transmit dark backdrop changes without losing digit contrast', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.goto('/frame?theme=dark&material=glass&lang=en#forms-otp-input');
  const cells = '.ui-otp__input';
  await expect(page.locator(cells).first()).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  const sample = async (gray: number) => {
    await page.locator('.ui-otp').evaluate((group, level) => {
      group.style.backgroundColor = `rgb(${level} ${level} ${level})`;
    }, gray);
    const readings = await page.evaluate(measureContrast, [cells]);
    expect(readings).toHaveLength(6);
    for (const reading of readings) expect(reading.ratio).toBeGreaterThanOrEqual(4.5);
    return readings.map(({ background }) => Number(background.match(/\d+/)?.[0]));
  };

  // A neutral backdrop isolates transmission from the tier's saturation adjustment.
  const dark = await sample(16);
  const lighter = await sample(64);
  for (const [index, base] of dark.entries()) {
    expect(Number(lighter[index]) - base).toBeGreaterThan((64 - 16) * 0.7);
  }
  await sample(255);
});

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
    test(`${theme} ${material}: empty fields and code cells remain visible without strokes`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const [id, target, count] of [
        ['forms-textarea', 'textarea:placeholder-shown', 1],
        ['forms-otp-input', '.ui-otp__input', 6],
      ] as const) {
        await page.goto(`/?theme=${theme}&material=${material}&lang=zh#${id}`);
        const selector = `#${id} ${target}`;
        const control = page.locator(selector).first();
        await expect(control).toBeVisible();
        await expect(control).toHaveCSS('border-width', '0px');
        await expect(control).toHaveCSS('outline-style', 'none');
        if (id === 'forms-textarea') {
          const [hint] = await page.evaluate(measureContrast, [{ placeholder: selector }]);
          expect(hint?.ratio).toBeGreaterThanOrEqual(4.5);
        }
        // The pale blue canvas is closer to the field fill than a white backdrop.
        const measurePlates = () => page.evaluate(measureContrast, [{ fill: selector }]);
        const plates = await measurePlates();
        expect(plates).toHaveLength(count);
        for (const plate of plates) {
          expect(plate.ratio, selector).toBeGreaterThanOrEqual(theme === 'light' ? 1.05 : 1.2);
        }
        if (theme === 'dark') continue;

        // Isolate the tint from the backdrop that shows through translucent fields.
        await page.locator(`#${id}`).evaluate((node) => {
          node.style.backgroundColor = 'white';
        });
        const onWhite = await measurePlates();
        expect(onWhite).toHaveLength(count);
        for (const plate of onWhite) {
          expect(plate.ratio, selector).toBeGreaterThanOrEqual(1.1);
          expect(plate.ratio, selector).toBeLessThanOrEqual(1.15);
        }
        const fills = await colorPixels(
          page,
          onWhite.map((plate) => plate.foreground),
        );
        for (const [red, green, blue] of fills) {
          // A gray wash can pass the contrast check while losing the field's ice blue.
          expect(green, selector).toBeGreaterThan(Number(red));
          expect(blue, selector).toBeGreaterThan(Number(green));
          expect(Number(blue) - Number(red), selector).toBeGreaterThanOrEqual(10);
        }
      }
    });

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
