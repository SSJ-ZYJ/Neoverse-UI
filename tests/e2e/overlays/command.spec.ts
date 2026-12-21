import type { Locator, Page } from '@playwright/test';
import { measureContrast } from '../../support/contrast';
import { adapters, expect, expectTabAfterModalEscape, test } from '../../support/e2e';

async function holdButton(page: Page, button: Locator) {
  await button.click({ trial: true });
  const hitArea = await button.boundingBox();
  if (hitArea === null) throw new Error('The command control must be laid out');
  await page.mouse.move(hitArea.x + hitArea.width / 2, hitArea.y + hitArea.height / 2);
  await page.mouse.down();
  return hitArea;
}

for (const adapter of adapters) {
  const url =
    adapter.name === 'Vue' ? '/?theme=light&lang=en#overlays-command' : adapter.url('light');

  test(`${adapter.name}: the command palette eases in and out and gives press feedback`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(url);
    const trigger = page.locator('[data-contract-command-trigger]');
    const dialog = page.locator('dialog.ui-command');
    const panel = dialog.locator('.ui-command__panel');
    const input = dialog.getByRole('combobox');
    const transitions = await panel.evaluateHandle((element) => {
      const effects: string[] = [];
      element.addEventListener('transitionstart', (event) => {
        if (!(event instanceof TransitionEvent) || event.target !== element) return;
        effects.push(`in:${event.propertyName}`);
      });
      const modal = element.closest('dialog');
      if (modal === null) throw new Error('The command panel must belong to a modal');
      new MutationObserver(() => {
        if (!modal.matches(':modal[data-neoverse-closing]')) return;
        for (const animation of element.getAnimations()) {
          if (animation instanceof CSSTransition) {
            effects.push(`out:${animation.transitionProperty}`);
          }
        }
      }).observe(modal, { attributeFilter: ['data-neoverse-closing'] });
      return effects;
    });

    await trigger.press('Enter');
    await expect(input).toBeFocused();
    await expect(panel).toHaveCSS('opacity', '1');
    await expect(panel).toHaveCSS('scale', 'none');
    await expect
      .poll(() => dialog.evaluate((element) => getComputedStyle(element, '::backdrop').opacity))
      .toBe('1');
    expect(await transitions.jsonValue()).toEqual(
      expect.arrayContaining(['in:opacity', 'in:translate']),
    );
    expect(await transitions.jsonValue()).not.toContain('in:scale');

    await input.fill('docs');
    const option = dialog.getByRole('option');
    await expect(option).toHaveCount(1);
    const optionInPanel = () =>
      option.evaluate((element) => {
        const option = element.getBoundingClientRect();
        const panel = element.closest('.ui-command__panel')?.getBoundingClientRect();
        if (panel === undefined) throw new Error('The command option must belong to the panel');
        return {
          x: option.x - panel.x,
          y: option.y - panel.y,
          width: option.width,
          height: option.height,
        };
      });
    await option.click({ trial: true });
    const unpressed = await optionInPanel();
    await holdButton(page, option);
    await expect(option.locator('.ui-command__option-copy')).toHaveCSS('scale', 'none');
    expect(
      await option.evaluate((node) => getComputedStyle(node, '::after').backgroundColor),
    ).not.toBe('rgba(0, 0, 0, 0)');
    expect(await optionInPanel()).toEqual(unpressed);
    await page.mouse.up();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator('[data-contract-command-selection]')).toContainText('Search docs');
    expect(await transitions.jsonValue()).toEqual(
      expect.arrayContaining(['out:opacity', 'out:translate']),
    );
    expect(await transitions.jsonValue()).not.toContain('out:scale');

    await trigger.press('Enter');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('');
    await expect(panel).toHaveCSS('scale', 'none');
    const close = dialog.getByRole('button');
    await holdButton(page, close);
    await expect(close.locator('svg')).toHaveCSS('scale', 'none');
    await expect(close).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await page.mouse.up();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test(`${adapter.name}: the dark command palette keeps the keyboard target visible as it moves`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(
      adapter.name === 'Vue'
        ? '/?theme=dark&material=glass&lang=en#overlays-command'
        : adapter.url('dark'),
    );
    await page.locator('[data-contract-command-trigger]').press('Enter');
    const dialog = page.locator('dialog.ui-command');
    const input = dialog.getByRole('combobox');
    const active = dialog.getByRole('option', { selected: true });
    const first = dialog.getByRole('option').first();
    const row = 'dialog.ui-command [role="option"][aria-selected="true"]';
    const [fill, label] = await page.evaluate(measureContrast, [{ fill: row }, row]);
    expect(fill?.ratio).toBeGreaterThanOrEqual(1.25);
    expect(label?.ratio).toBeGreaterThanOrEqual(4.5);
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await input.press('ArrowDown');
    await expect(first).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(active).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  });

  for (const key of ['Tab', 'Shift+Tab'] as const) {
    test(`${adapter.name}: ${key} after Escape moves past the command palette trigger`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(url);
      const trigger = page.locator('[data-contract-command-trigger]');
      const dialog = page.locator('dialog.ui-command');
      await expectTabAfterModalEscape(trigger, dialog, dialog.locator('.ui-command__panel'), key);
    });
  }

  test(`${adapter.name}: reduced motion preserves keyboard selection and dismissal`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    const trigger = page.locator('[data-contract-command-trigger]');
    const dialog = page.locator('dialog.ui-command');
    const input = dialog.getByRole('combobox');

    await trigger.press('Enter');
    await expect(input).toBeFocused();
    await expect(dialog.locator('.ui-command__panel')).not.toHaveCSS(
      'transition-property',
      /opacity|translate|scale|all/,
    );
    const selected = dialog.getByRole('option', { selected: true });
    await expect(selected).toContainText('Open settings');
    await input.press('ArrowDown');
    await expect(selected).toContainText('Toggle theme');
    await input.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator('[data-contract-command-selection]')).toContainText('Toggle theme');

    await trigger.press('Enter');
    await input.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.press('Enter');
    await expect(input).toBeFocused();
    await page.mouse.click(10, 10);
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}
