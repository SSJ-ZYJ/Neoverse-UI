import { adapters, controlledPanel, describedTexts, expect, test } from '../../support/e2e';

for (const adapter of adapters) {
  test(`${adapter.name}: each date label opens only its own calendar and respects locked fields`, async ({
    page,
  }) => {
    await page.goto(adapter.url('light'));
    const form = page.locator('[data-text-contract-form]');
    const calendars = new Set<string | null>();
    for (const id of ['contract-start', 'contract-end']) {
      const label = form.locator(`label[for="${id}"]`);
      const trigger = form.locator(`button#${id}`);
      await expect(page.locator(`#${id}`)).toHaveCount(1);
      await expect(trigger).toHaveAccessibleName(await label.innerText());
      await expect(trigger).toHaveAttribute('aria-invalid', 'true');
      await expect(trigger).toHaveAttribute('aria-describedby', `${id}-description ${id}-message`);
      expect(await describedTexts(trigger)).toEqual(['Choose a date.', 'Review this date.']);
      const calendar = await controlledPanel(trigger);
      await expect(calendar).toHaveRole('dialog');
      calendars.add(await calendar.getAttribute('id'));
      await label.click();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(calendar).toBeVisible();
      await expect(form.locator('[aria-haspopup="dialog"][aria-expanded="true"]')).toHaveCount(1);
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await expect(calendar).toBeHidden();
    }
    expect(calendars.size).toBe(2);

    const start = form.locator('button#contract-start');
    const label = form.locator('label[for="contract-start"]');
    await form.locator('[data-text-toggle-hints]').click();
    await expect(start).not.toHaveAttribute('aria-describedby');
    await form.locator('[data-text-readonly]').click();
    // Playwright treats a label as disabled if its control has aria-disabled.
    await label.click({ force: true });
    await expect(start).toHaveAttribute('aria-expanded', 'false');
    await start.focus();
    await expect(start).toBeFocused();
    for (const key of ['ArrowDown', 'Enter', 'Space']) {
      await page.keyboard.press(key);
      await expect(start).toHaveAttribute('aria-expanded', 'false');
    }
    await form.locator('[data-text-disabled]').click();
    await expect(start).toHaveJSProperty('disabled', true);
    await label.click({ force: true });
    await expect(start).toHaveAttribute('aria-expanded', 'false');
    await expect(start).not.toBeFocused();
  });
}
