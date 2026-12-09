import { expect, test } from '@playwright/test';

test('Aurora Glass form controls drop fallback inset shadows and CSS rims under WebGL', async ({
  page,
}) => {
  for (const theme of ['light', 'dark'] as const) {
    await page.goto(`/react-fixture?theme=${theme}&lang=en&material=glass&contract-fixtures=1`, {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    await expect(page.locator('.ui-input').first()).toBeVisible();

    const fallbackInset =
      theme === 'light'
        ? 'rgba(14, 34, 44, 0.08) 0px -1px 2px 0px inset'
        : 'rgba(0, 0, 0, 0.18) 0px -1px 2px 0px inset';
    const state = await page.evaluate(() => {
      const read = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) throw new Error(`Missing ${selector}`);
        return {
          shadow: getComputedStyle(element).boxShadow,
          beforeDisplay: getComputedStyle(element, '::before').display,
        };
      };
      return {
        input: read('.ui-input'),
        textarea: read('.ui-textarea'),
        textareaShell: read('.ui-textarea-shell'),
        select: read('.ui-select'),
        choice: read('.ui-choice__control'),
      };
    });
    expect(state.input.shadow).not.toContain(fallbackInset);
    expect(state.textarea.shadow).not.toContain(fallbackInset);
    expect(state.select.shadow).not.toContain(fallbackInset);
    expect(state.choice.shadow).not.toContain(fallbackInset);
    expect(state.textareaShell.beforeDisplay).toBe('none');
    expect(state.select.beforeDisplay).toBe('none');
    expect(state.choice.beforeDisplay).toBe('none');

    const toggle = page.locator('[data-react-adapter="UiSwitch"]').getByRole('switch');
    await toggle.uncheck();
    const track = page.locator('[data-react-adapter="UiSwitch"] .ui-switch__control');
    await expect(track).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    await expect(track).not.toHaveCSS('box-shadow', /0px 0px 0px [1-9][\d.]*px/);
    const offFill = await track.evaluate((element) => getComputedStyle(element).backgroundColor);
    await toggle.check();
    await expect(track).not.toHaveCSS('background-color', offFill);
    await toggle.uncheck();
    await track.evaluate((element) => element.setAttribute('data-neoverse-glass-edge-pass', 'css'));
    await expect(track).toHaveCSS('box-shadow', /inset/);
    await expect(track).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  }
});
