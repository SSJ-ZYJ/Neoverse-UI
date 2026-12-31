import type { Locator } from '@playwright/test';
import { adapters, expect, test, withPointerDrag } from '../../support/e2e';

async function expectCentered(list: Locator) {
  await expect
    .poll(() =>
      list.evaluate((node) => {
        const item = node.querySelector('[aria-selected="true"]');
        if (!item) throw new Error('No selected time');
        const box = node.getBoundingClientRect();
        const row = item.getBoundingClientRect();
        return Math.abs(row.y + row.height / 2 - box.y - box.height / 2);
      }),
    )
    .toBeLessThan(1);
}

for (const adapter of adapters) {
  const scope =
    adapter.name === 'Vue' ? '#forms-time-picker' : '[data-react-adapter="UiTimePicker"]';

  test(`${adapter.name}: time columns wrap in both directions without changing their neighbor`, async ({
    page,
    hasTouch,
  }) => {
    await page.goto(adapter.url('light', 'forms-time-picker'));
    const picker = page.locator(scope);
    await picker.locator('button[aria-controls]').click();
    const hours = picker.locator('[data-time-unit="hour"]');
    const minutes = picker.locator('[data-time-unit="minute"]');
    const selected = picker.getByRole('option', { selected: true });
    await hours.press('Home');
    await minutes.press('End');
    await hours.press('ArrowUp');
    await expect(selected).toHaveText(['23', '59']);
    await hours.press('ArrowDown');
    await expect(selected).toHaveText(['00', '59']);
    const next = minutes.locator('[aria-selected="true"] + *');
    await expect(next).toHaveText('00');
    await next.click();
    await expect(selected).toHaveText(['00', '00']);
    await expectCentered(minutes);
    await minutes.press('ArrowUp');
    await expect(selected).toHaveText(['00', '59']);
    for (let turn = 0; turn < 3; turn++) {
      await minutes.evaluate((list) => {
        list.scrollTop += (list.scrollHeight - list.clientHeight) / (list.childElementCount - 1);
      });
      await expect(selected).toHaveText(['00', '00']);
      await expectCentered(minutes);
      await minutes.evaluate((list) => {
        list.scrollTop -= (list.scrollHeight - list.clientHeight) / (list.childElementCount - 1);
      });
      await expect(selected).toHaveText(['00', '59']);
      await expectCentered(minutes);
    }
    await minutes.press('Enter');
    await expect(picker.getByRole('textbox')).toHaveValue('00:59');
    await picker.locator('button[aria-controls]').click();
    await expectCentered(minutes);
    if (hasTouch) {
      // The row is centered within the wheel before the popover finishes moving.
      await minutes.tap({ trial: true });
      const box = await minutes.boundingBox();
      if (!box) throw new Error('Missing minute wheel');
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await withPointerDrag(page, hasTouch, async (drag) => {
        await drag.start({ x, y: y + 40 });
        await drag.move({ x, y });
        await drag.move({ x, y: y - 40 });
        await drag.end();
      });
      await expect(minutes.getByRole('option', { selected: true })).toHaveText(/^0\d$/);
    } else {
      await minutes.hover();
      await page.mouse.wheel(0, 120);
      await expect(selected).toHaveText(['00', '00']);
    }
    await expectCentered(minutes);
    await expect(hours.getByRole('option', { selected: true })).toHaveText('00');
  });

  test(`${adapter.name}: a fast wheel burst moves the list before the last tick`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('light', 'forms-time-picker'));
    const picker = page.locator(scope);
    await picker.locator('button[aria-controls]').click();
    const minutes = picker.locator('[data-time-unit="minute"]');
    await minutes.hover();
    // Drive input and glide on the same clock. Real timers can deliver the
    // whole burst while a busy compositor still shows an earlier position.
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
    const tick = () =>
      minutes.evaluate((list) => {
        const rect = list.getBoundingClientRect();
        list.dispatchEvent(
          new WheelEvent('wheel', {
            bubbles: true,
            cancelable: true,
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2,
            deltaY: 120,
          }),
        );
      });
    const start = await minutes.evaluate((list) => list.scrollTop);
    for (let index = 0; index < 7; index++) {
      await tick();
      await page.clock.runFor(16);
    }
    const rows = await minutes.evaluate((list, start) => {
      const row = (list.scrollHeight - list.clientHeight) / (list.childElementCount - 1);
      return (list.scrollTop - start) / row;
    }, start);
    expect(rows).toBeGreaterThan(4);
    await tick();
    await page.clock.resume();
    await expect(minutes.getByRole('option', { selected: true })).toHaveText('43');
    await expectCentered(minutes);
  });

  test(`${adapter.name}: clicks and wheel ticks glide to the selected row and respect reduced motion`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('light', 'forms-time-picker'));
    const picker = page.locator(scope);
    await picker.locator('button[aria-controls]').click();
    const minutes = picker.locator('[data-time-unit="minute"]');
    await minutes.hover();
    const position = () =>
      minutes.evaluate(
        (list) =>
          (list.scrollTop * (list.childElementCount - 1)) /
            (list.scrollHeight - list.clientHeight) -
          60,
      );
    await expect.poll(position).toBeCloseTo(35, 1);
    // WebKit can coalesce scroll events. Sample the actual row between animation frames.
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
    for (const next of [36, 37, 38]) {
      if (next === 38) await page.emulateMedia({ reducedMotion: 'reduce' });
      if (next === 36) await minutes.getByRole('option', { name: '36' }).click();
      else await page.mouse.wheel(0, 120);
      await expect(minutes.getByRole('option', { selected: true })).toHaveText(String(next));
      if (next === 38) {
        expect(await position()).toBeCloseTo(next, 1);
      } else {
        await page.clock.runFor(32);
        const row = await position();
        expect(row).toBeGreaterThan(next - 0.95);
        expect(row).toBeLessThan(next - 0.05);
      }
      await page.clock.runFor(200);
      expect(await position()).toBeCloseTo(next, 1);
    }
  });

  test(`${adapter.name}: a continuous scroll follows the pointer and wraps across midnight`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('dark', 'forms-time-picker'));
    const picker = page.locator(scope);
    await picker.locator('button[aria-controls]').click();
    const hours = picker.locator('[data-time-unit="hour"]');
    const minutes = picker.locator('[data-time-unit="minute"]');
    await hours.press('Home');
    await minutes.press('End');
    await hours.hover();
    const selected = picker.getByRole('option', { selected: true });
    await expect(selected).toHaveText(['00', '59']);
    // Keep the original target while the pointer moves to the other column.
    const scroll = (deltaY: number, ctrlKey = false) =>
      minutes.evaluate(
        (previous, args) => {
          const hovered = previous.parentElement?.querySelector('[data-time-unit="hour"]');
          if (!hovered) throw new Error('Missing hour column');
          const rect = hovered.getBoundingClientRect();
          return previous.dispatchEvent(
            new WheelEvent('wheel', {
              bubbles: true,
              cancelable: true,
              clientX: rect.left + rect.width / 2,
              clientY: rect.top + rect.height / 2,
              ...args,
            }),
          );
        },
        { deltaY, ctrlKey },
      );
    expect(await scroll(-120)).toBe(false);
    await expect(selected).toHaveText(['23', '59']);
    expect(await scroll(120, true)).toBe(true);
    await expect(selected).toHaveText(['23', '59']);
    for (let tick = 0; tick < 3; tick++) expect(await scroll(120)).toBe(false);
    await expect(selected).toHaveText(['02', '59']);
    await minutes.press('Enter');
    await expect(picker.getByRole('textbox')).toHaveValue('02:59');
  });

  test(`${adapter.name}: mouse wheel follows the hovered time column without moving focus`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto(adapter.url('light', 'forms-time-picker'));
    const picker = page.locator(scope);
    await picker.locator('button[aria-controls]').click();
    const hours = picker.locator('[data-time-unit="hour"]');
    const minutes = picker.locator('[data-time-unit="minute"]');
    const selected = picker.getByRole('option', { selected: true });
    await expect(selected).toHaveText(['09', '35']);
    await minutes.focus();
    await minutes.hover();
    await page.mouse.wheel(0, 120);
    await hours.hover();
    await page.mouse.wheel(0, -120);
    await expect(selected).toHaveText(['08', '36']);
    await expect(minutes).toBeFocused();
    await expect(picker.getByRole('textbox')).toHaveValue('09:35');
    await minutes.press('Enter');
    await expect(picker.getByRole('textbox')).toHaveValue('08:36');
  });

  test(`${adapter.name}: time entry formats digits and lets the user correct invalid times`, async ({
    page,
  }) => {
    await page.goto(adapter.url('light', 'forms-time-picker'));
    const picker = page.locator(scope);
    const input = picker.getByRole('textbox');
    await expect(input).toHaveAccessibleName('Start time');
    await input.fill('0630');
    await expect(input).toHaveValue('06:30');
    await input.fill('2460');
    await input.blur();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(picker.locator('button[aria-controls]')).toHaveAccessibleName(
      /Adjust start time/i,
    );
    await picker.locator('button[aria-controls]').click();
    const wheels = picker.getByRole('listbox');
    await expect(wheels.getByRole('option', { selected: true })).toHaveText(['00', '00']);
    await wheels.first().press('End');
    await wheels.last().press('End');
    await wheels.last().press('Enter');
    await expect(input).toHaveValue('23:59');
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    await expect(picker.getByRole('dialog')).toBeHidden();
    await expect(picker.locator('button[aria-controls]')).toBeFocused();
  });

  test(`${adapter.name}: a short viewport keeps three rows and outside dismissal discards the draft`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 420 });
    await page.goto(adapter.url('light', 'forms-time-picker'));
    const picker = page.locator(scope);
    const trigger = picker.locator('button[aria-controls]');
    await trigger.press('Enter');
    const list = picker.getByRole('listbox').first();
    await expect(list).toBeVisible();
    const wheels = picker.locator('.ui-time-picker__wheels');
    await expect(wheels).toHaveCSS('mask-image', /linear-gradient/);
    expect(await wheels.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('none');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(wheels).toHaveCSS('mask-image', 'none');
    await page.emulateMedia({ forcedColors: 'none' });
    await expect
      .poll(() =>
        list.evaluate((element) => {
          const row = element.querySelector('[role="option"]');
          if (!(row instanceof HTMLElement)) throw new Error('Missing time row');
          return element.clientHeight / row.offsetHeight;
        }),
      )
      .toBeCloseTo(3);
    await list.press('End');
    await expect(list.getByRole('option', { selected: true })).toHaveText('23');
    const input = picker.getByRole('textbox');
    await input.click();
    await expect(picker.getByRole('dialog')).toBeHidden();
    await expect(input).toHaveValue('09:35');
  });

  test(`${adapter.name}: wheel adjustments stay temporary until confirmed`, async ({ page }) => {
    await page.goto(adapter.url('dark', 'forms-time-picker'));
    const picker = page.locator(scope);
    const input = picker.getByRole('textbox');
    const trigger = picker.locator('button[aria-controls]');
    const dialog = picker.getByRole('dialog');
    const hours = dialog.locator('[data-time-unit="hour"]');
    const minutes = dialog.locator('[data-time-unit="minute"]');
    await trigger.click();
    await expect(hours).toHaveAccessibleName('Hour');
    await expect(minutes).toHaveAccessibleName('Minute');
    await expect(hours.getByRole('option')).toHaveCount(24);
    await expect(minutes.getByRole('option')).toHaveCount(60);
    for (const wheel of [hours, minutes]) await expectCentered(wheel);
    await hours.press('ArrowDown');
    await expect(hours.getByRole('option', { selected: true })).toHaveText('10');
    await minutes.press('Home');
    await expect(input).toHaveValue('09:35');
    await dialog.getByRole('button').first().click();
    await expect(input).toHaveValue('09:35');
    await trigger.click();
    await expect(minutes.getByRole('option', { selected: true })).toHaveText('35');
    await minutes.press('ArrowUp');
    await minutes.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(input).toHaveValue('09:35');
    await trigger.click();
    await hours.getByRole('option', { name: '08', exact: true }).click();
    await minutes.evaluate((list) => {
      list.scrollTop = list.scrollHeight;
    });
    await expect(minutes.getByRole('option', { selected: true })).toHaveText('59');
    await dialog.getByRole('button').last().click();
    await expect(input).toHaveValue('08:59');
  });
}
