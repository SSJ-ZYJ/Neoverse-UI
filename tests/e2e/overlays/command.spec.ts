import type { Locator, Page } from '@playwright/test';
import { measureContrast } from '../../support/contrast';
import { adapters, expect, expectTabAfterModalEscape, test } from '../../support/e2e';
import { expectEditingCaret, expectScrolledCaret } from '../../support/motion';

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
    await expect(trigger).toHaveCSS('backdrop-filter', /blur\(/);
    await expect(panel).toHaveCSS('opacity', '1');
    await expect(panel).toHaveCSS('scale', 'none');
    await expect
      .poll(() => dialog.evaluate((element) => getComputedStyle(element, '::backdrop').opacity))
      .toBe('1');
    expect(await transitions.jsonValue()).toEqual(
      expect.arrayContaining(['in:opacity', 'in:translate']),
    );
    expect(await transitions.jsonValue()).not.toContain('in:scale');
    await expectEditingCaret(input);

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
    // Isolate pointer feedback from the preceding filter's row and height motion.
    await dialog
      .getByRole('listbox')
      .evaluate((list) =>
        Promise.all(list.getAnimations({ subtree: true }).map((effect) => effect.finished)),
      );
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
    await expectScrolledCaret(input);
    const close = dialog.getByRole('button');
    await holdButton(page, close);
    await expect(close.locator('svg')).toHaveCSS('scale', 'none');
    await expect(close).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await page.mouse.up();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test(`${adapter.name}: filtered commands reclaim the scrollbar space when all results fit`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    await page.locator('[data-contract-command-trigger]').press('Enter');
    const dialog = page.locator('dialog.ui-command');
    const input = dialog.getByRole('combobox');
    const list = dialog.getByRole('listbox');
    await list.evaluate((node) => {
      node.style.maxBlockSize = '7rem';
    });
    const inset = await list.evaluate((node) => getComputedStyle(node).paddingLeft);
    const rail = dialog.locator('.ui-scrollbar[data-orientation="vertical"]');
    await expect(rail).toHaveAttribute('data-visible', 'true');
    const reserved = await list.evaluate((node) => getComputedStyle(node).paddingRight);
    expect(Number.parseFloat(reserved)).toBeGreaterThan(Number.parseFloat(inset));
    await expect(rail).toHaveAttribute('data-visible', 'false');
    await expect(list).toHaveCSS('padding-right', reserved);

    await input.fill('docs');
    await expect(list.getByRole('option')).toHaveCount(1);
    await expect(list).toHaveCSS('padding-right', inset);
    await input.clear();
    await expect(list).toHaveCSS('padding-right', reserved);
    await list.evaluate((node) => node.style.removeProperty('max-block-size'));
    await expect(list).toHaveCSS('padding-right', inset);
  });

  test(`${adapter.name}: clearing an unfinished empty search reverses the palette resize and restores keyboard selection`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(url);
    const trigger = page.locator('[data-contract-command-trigger]');
    await trigger.press('Enter');
    const dialog = page.locator('dialog.ui-command');
    const input = dialog.getByRole('combobox');
    const list = dialog.getByRole('listbox');
    const lastLabel = await list
      .getByRole('option')
      .last()
      .locator('.ui-command__option-label')
      .innerText();
    await expect(dialog.locator('.ui-command__panel')).toHaveCSS('opacity', '1');
    const samples = await list.evaluateHandle((element) => {
      const panel = element.parentElement;
      if (!panel) throw new Error('Missing command panel');
      const sizes: Array<{ start: number; intermediate: number }> = [];
      const observer = new MutationObserver(() => {
        const [motion] = element.getAnimations();
        if (!motion?.effect) return;
        motion.pause();
        motion.currentTime = 0;
        const start = panel.getBoundingClientRect().height;
        motion.currentTime = Number(motion.effect.getComputedTiming().duration) / 10;
        sizes.push({ start, intermediate: panel.getBoundingClientRect().height });
        if (sizes.length === 2) {
          observer.disconnect();
          motion.play();
        }
      });
      observer.observe(element, { childList: true });
      return sizes;
    });

    await input.fill('no-such-command');
    await expect(dialog.locator('.ui-command__empty')).toBeVisible();
    await expect(input).not.toHaveAttribute('aria-activedescendant');
    await input.fill('');
    await expect(dialog.getByRole('option', { selected: true })).toBeVisible();
    const [shrink, grow] = await samples.jsonValue();
    if (!shrink || !grow) throw new Error('Expected both filter size changes');
    expect(shrink.intermediate).toBeLessThan(shrink.start - 1);
    expect(Math.abs(grow.start - shrink.intermediate)).toBeLessThanOrEqual(1);
    expect(grow.intermediate).toBeGreaterThan(grow.start + 1);
    await expect(input).toBeFocused();
    await input.press('ArrowUp');
    await input.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator('[data-contract-command-selection]')).toContainText(lastLabel);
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
    const list = dialog.getByRole('listbox');
    await input.fill('no-such-command');
    await expect(dialog.locator('.ui-command__empty')).toBeVisible();
    expect(await list.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
    await input.fill('');
    await expect(selected).toContainText('Open settings');
    expect(await list.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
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
