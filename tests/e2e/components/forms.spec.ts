import {
  adapters,
  chooseSearchFilter,
  controlledPanel,
  describedTexts,
  disablePopoverApi,
  expect,
  expectSearchResults,
  formValues,
  pressObservedEnter,
  sampleOverlayMotion,
  searchFilterButton,
  test,
} from '../../support/e2e';
import { expectEditingCaret } from '../../support/motion';

test.describe('forms', () => {
  for (const adapter of adapters) {
    test(`${adapter.name}: text fields describe validation and submit only enabled values`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-text-contract-form]');
      const input = form.getByRole('textbox', { name: 'Contract text', exact: true });
      const notes = form.getByRole('textbox', { name: 'Contract notes', exact: true });
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await expect(notes).not.toHaveAttribute('aria-invalid');
      expect(await describedTexts(input)).toEqual([
        'Text is included in the form.',
        'Review this value.',
      ]);

      await form.locator('[data-text-toggle-hints]').click();
      await expect(input).not.toHaveAttribute('aria-describedby');
      await expect(page.locator('[id$="-hint"]')).toHaveCount(0);

      await form.locator('[data-text-readonly]').click();
      const value = await input.inputValue();
      await input.focus();
      await page.keyboard.type('must not mutate');
      await expect(input).toHaveValue(value);
      await expect(input).toBeFocused();
      await expect(await formValues(form)).toMatchObject({ text: value });

      await form.locator('[data-text-disabled]').click();
      await expect(input).toBeDisabled();
      expect(await formValues(form)).toEqual({});
      await form.locator('[data-text-editable]').click();
      await expect(input).toBeEnabled();
    });

    test(`${adapter.name}: select skips disabled choices and returns focus after a rejected keyboard selection`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-text-contract-form]');
      const trigger = form.getByRole('combobox', { name: 'Contract selection' });
      const listbox = await controlledPanel(trigger);

      await trigger.focus();
      await trigger.press('ArrowDown');
      await expect(listbox).toBeVisible();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(listbox.getByRole('option', { name: 'Native', exact: true })).toBeFocused();

      await expect(
        listbox.getByRole('option', { name: 'Unavailable', exact: true }),
      ).toBeDisabled();
      await page.keyboard.press('ArrowDown');
      await expect(listbox.getByRole('option', { name: 'Remote', exact: true })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(listbox).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(form.locator('[data-select-requests]')).toHaveText('1');
      await expect(trigger).toContainText('Native');

      await trigger.press('ArrowUp');
      await expect(listbox).toBeVisible();
      await expect(listbox.getByRole('option', { name: 'Native', exact: true })).toBeFocused();
      await page.keyboard.press('End');
      await expect(listbox.getByRole('option', { name: 'Remote', exact: true })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(listbox).toBeHidden();
      await expect(trigger).toBeFocused();

      await form.locator('[data-text-readonly]').click();
      await trigger.press('ArrowDown');
      await expect(listbox).toBeHidden();
      await expect(form.locator('[data-select-requests]')).toHaveText('1');
    });

    test(`${adapter.name}: fallback select closes when focus leaves with Tab`, async ({ page }) => {
      await disablePopoverApi(page);
      await page.goto(adapter.url('light'));
      const trigger = page.getByRole('combobox', { name: 'Contract selection' });
      const listbox = await controlledPanel(trigger);

      await trigger.focus();
      await trigger.press('ArrowDown');
      await expect(listbox).toBeVisible();

      const optionCount = await listbox.getByRole('option').count();
      for (let index = 0; index < optionCount + 2; index += 1) await page.keyboard.press('Tab');
      await expect(listbox).toBeHidden();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    test(`${adapter.name}: choice plates follow the nearest material without losing keyboard state`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-contract-form]');
      const checkbox = form.locator('[data-contract-checkbox]');
      const plate = form.locator('[data-contract-checkbox] + .ui-choice__control');
      await expect(plate).toHaveCSS('backdrop-filter', /blur\(/);
      const glassPlate = await plate.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      );
      await form.evaluate((element) => element.setAttribute('data-neoverse-material', 'solid'));
      await expect(plate).toHaveCSS('backdrop-filter', 'none');
      await expect(plate.locator('xpath=..')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      const solidPlate = await plate.evaluate((element) => {
        const context = document.createElement('canvas').getContext('2d');
        if (!context) throw new Error('Cannot resolve the Solid plate without a canvas');
        context.fillStyle = getComputedStyle(element).backgroundColor;
        context.fillRect(0, 0, 1, 1);
        return {
          color: getComputedStyle(element).backgroundColor,
          alpha: context.getImageData(0, 0, 1, 1).data[3],
        };
      });
      expect(solidPlate.alpha).toBe(255);
      expect(solidPlate.color).not.toBe(glassPlate);
      if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) {
        await checkbox.hover();
        await expect(plate).toHaveCSS('background-image', /gradient/);
        await page.mouse.move(0, 0);
        await expect(plate).toHaveCSS('background-image', 'none');
      }
      const selectedOpacity = () =>
        plate.evaluate((element) => getComputedStyle(element, '::after').opacity);
      await expect.poll(selectedOpacity).toBe('1');
      await checkbox.press('Space');
      await expect(checkbox).not.toBeChecked();
      await expect.poll(selectedOpacity).toBe('0');
      await checkbox.evaluate((element: HTMLInputElement) => {
        element.indeterminate = true;
      });
      await expect.poll(selectedOpacity).toBe('1');
      await expect(plate.locator('.ui-checkbox__mixed-mark')).not.toHaveCSS('display', 'none');
      await expect(plate.locator('.ui-checkbox__check-mark')).toHaveCSS('display', 'none');
      await plate
        .locator('xpath=..')
        .evaluate((element) => element.setAttribute('data-neoverse-material', 'glass'));
      await expect(plate).toHaveCSS('backdrop-filter', /blur\(/);
      await expect(plate.locator('.ui-checkbox__mixed-mark')).not.toHaveCSS('display', 'none');
      await checkbox.evaluate((element: HTMLInputElement) => {
        element.indeterminate = false;
      });
      await expect.poll(selectedOpacity).toBe('0');
      await expect(checkbox).not.toBeChecked();
    });

    test(`${adapter.name}: choice labels activate the native control`, async ({ page }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-contract-form]');
      const checkbox = form.locator('[data-contract-checkbox]');
      const switchControl = form.locator('[data-contract-switch]');

      await checkbox.scrollIntoViewIfNeeded();
      await expect(checkbox).toBeChecked();
      const label = await form.getByText('Notifications', { exact: true }).boundingBox();
      if (label === null) throw new Error('The visible choice label is missing');
      await page.mouse.click(label.x + label.width / 2, label.y + label.height / 2);
      await expect(checkbox).not.toBeChecked();
      await checkbox.focus();
      await checkbox.press('Space');
      await expect(checkbox).toBeChecked();
      await expect(switchControl).toBeChecked();
      await switchControl.scrollIntoViewIfNeeded();
      const switchLabel = await form.getByText('Synchronization', { exact: true }).boundingBox();
      if (switchLabel === null) throw new Error('The visible switch label is missing');
      await page.mouse.click(
        switchLabel.x + switchLabel.width / 2,
        switchLabel.y + switchLabel.height / 2,
      );
      await expect(switchControl).not.toBeChecked();
    });

    test(`${adapter.name}: radio keyboard skips disabled options and updates the form state`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-contract-form]');
      const group = form.getByRole('radiogroup', { name: 'Channel', exact: true });
      const first = group.getByRole('radio', { name: 'First channel', exact: true });
      const second = group.getByRole('radio', { name: 'Second channel', exact: true });
      await expect(group.getByRole('radio', { name: 'Unavailable channel' })).toBeDisabled();
      await second.focus();
      await second.press('ArrowLeft');
      await expect(first).toBeFocused();
      await expect(first).toBeChecked();
      await page.keyboard.press('ArrowRight');
      await expect(second).toBeChecked();
      await expect(form.locator('[data-contract-form-state]')).toContainText(
        'true / 2 / true / number',
      );
    });

    test(`${adapter.name}: readonly choices keep submission and return on reset`, async ({
      page,
    }) => {
      await page.goto(adapter.url('dark'));
      const form = page.locator('[data-contract-form]');
      const notifications = form.locator('[data-contract-checkbox]');
      const channel = form.locator('[data-contract-radio]');
      const sync = form.locator('[data-contract-switch]');
      const lockedCheckbox = form.locator('[data-contract-readonly-checkbox]');
      const lockedChannel = form.locator('[data-contract-readonly-radio]');
      const lockedSwitch = form.locator('[data-contract-readonly-switch]');

      // Scroll and wait for a stable box before forcing the pointer action.
      // Playwright otherwise bypasses stability checks along with aria-disabled.
      for (const control of [
        lockedCheckbox,
        lockedChannel.locator('input[value="1"]'),
        lockedSwitch,
      ]) {
        await expect(control).toHaveAttribute('aria-disabled', 'true');
        await control.scrollIntoViewIfNeeded();
        await control.click({ force: true });
      }
      await lockedCheckbox.press('Space');
      await lockedChannel.locator('input[value="2"]').press('ArrowRight');
      await lockedSwitch.press('Space');
      const submitted = {
        notifications: 'yes',
        channel: '2',
        sync: 'yes',
        locked: 'yes',
        'locked-channel': '2',
        'locked-sync': 'yes',
      };
      expect(await formValues(form)).toEqual(submitted);

      await notifications.uncheck();
      await channel.locator('input[value="1"]').check();
      await sync.uncheck();
      await expect(form.locator('[data-contract-form-state]')).toContainText(
        'false / 1 / false / number',
      );
      await form.locator('[data-contract-reset]').click();
      await expect(notifications).toBeChecked();
      await expect(channel.locator('input[value="2"]')).toBeChecked();
      await expect(sync).toBeChecked();
      await expect(form.locator('[data-contract-form-state]')).toContainText(
        'true / 2 / true / number',
      );
      expect(await formValues(form)).toEqual(submitted);
    });

    test(`${adapter.name}: controls expose their accessibility roles and names`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-contract-form]');

      await expect(form.locator('[data-contract-checkbox]')).toHaveRole('checkbox');
      await expect(form.locator('[data-contract-checkbox]')).toHaveAccessibleName('Notifications');
      await expect(form.locator('[data-contract-switch]')).toHaveRole('switch');
      await expect(form.locator('[data-contract-switch]')).toHaveAccessibleName('Synchronization');
      await expect(form.getByRole('radiogroup', { name: 'Channel', exact: true })).toBeVisible();
      await expect(
        form
          .getByRole('radiogroup', { name: 'Channel', exact: true })
          .getByRole('radio', { name: 'Unavailable channel' }),
      ).toBeDisabled();
      await expect(page.getByRole('combobox', { name: 'Contract selection' })).toHaveAttribute(
        'aria-haspopup',
        'listbox',
      );
    });
  }

  test('Vue: a rejected controlled checkbox restores the previous state', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto(adapters[0]?.url('light') ?? '/');
    const input = page.locator('.ui-choice-trap').locator('[data-contract-checkbox-reject]');

    await expect(input).toBeChecked();
    await input.scrollIntoViewIfNeeded();
    await input.click({ force: true });
    await expect(input).toBeChecked();
  });

  test('Vue: IME composition waits for commit and change-only autofill survives blur', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto(adapters[0]?.url('light') ?? '/');
    const form = page.locator('[data-text-contract-form]');
    const editor = form.getByRole('textbox', { name: 'Contract text', exact: true });
    const output = form.locator('[data-text-value]');
    const initial = await output.textContent();

    await editor.focus();
    await editor.evaluate((element) => {
      element.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      (element as HTMLInputElement).value = 'ni';
      element.dispatchEvent(
        new InputEvent('input', { bubbles: true, isComposing: true, data: 'ni' }),
      );
    });
    await expect(output).toHaveText(initial ?? '');

    await editor.evaluate((element) => {
      (element as HTMLInputElement).value = '你好';
      element.dispatchEvent(
        new CompositionEvent('compositionend', { bubbles: true, data: '你好' }),
      );
    });
    await expect(output).toHaveText('你好');
    await editor.evaluate((element: HTMLInputElement) => {
      element.value = '012345';
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await expect(output).toHaveText('012345');
    await editor.blur();
    await form.locator('[data-text-toggle-hints]').click();
    await expect(editor).toHaveValue('012345');
  });

  test('React: controlled text fields retain committed edits across renders', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto('/react-fixture?lang=en&contract-fixtures=1');
    const form = page.locator('[data-text-contract-form]');
    const text = form.getByRole('textbox', { name: 'Contract text', exact: true });
    const notes = form.getByRole('textbox', { name: 'Contract notes', exact: true });

    await text.fill('你好');
    await notes.fill('第一行\n第二行');
    await form.locator('[data-text-toggle-hints]').click();
    await expect(form.locator('[data-text-value]')).toHaveText('你好');
    await expect(form.locator('[data-notes-value]')).toHaveText('第一行\n第二行');
    await expect(text).toHaveValue('你好');
    await expect(notes).toHaveValue('第一行\n第二行');
  });

  test('React: uncontrolled text controls keep edits and reset natively', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto(adapters[1]?.url('light') ?? '/');
    const form = page.locator('[data-text-uncontrolled-form]');
    const input = form.getByRole('textbox', { name: 'Native text', exact: true });

    await input.fill('Edited input');
    await page.locator('[data-text-toggle-hints]').click();
    await expect(input).toHaveValue('Edited input');
    await form.getByRole('button', { name: 'Reset native text' }).click();
    await expect(input).toHaveValue('Native input');
  });

  test('Vue: number steps stay in bounds and keep focus on the input', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=zh#controls');
    const input = page.locator('[data-custom-blur]');
    const shell = page.locator('.ui-input-number').filter({ has: input });
    await input.fill('18');
    await shell.getByRole('button', { name: '增加模糊', exact: true }).click();
    await expect(input).toHaveValue('19');
    await expectEditingCaret(input);
    await expect(shell.locator('.ui-input-caret__prefix')).toHaveText('19');
    await shell.getByRole('button', { name: '减少模糊', exact: true }).click();
    await expect(input).toHaveValue('18');
    await input.fill('64');
    await shell.getByRole('button', { name: '增加模糊', exact: true }).click();
    await expect(input).toHaveValue('64');
    await input.fill('0');
    await shell.getByRole('button', { name: '减少模糊', exact: true }).click();
    await expect(input).toHaveValue('0');
  });

  test('React: number steps support decimals, bounds and locked states', async ({ page }) => {
    await page.goto('/react-fixture?lang=en&contract-fixtures=1');
    const input = page.getByRole('spinbutton', { name: 'Amount', exact: true });
    const shell = page.locator('.ui-input-number').filter({ has: input });
    await shell.getByRole('button', { name: 'Increase value', exact: true }).click();
    await expect(input).toHaveValue('2');
    await shell.getByRole('button', { name: 'Increase value', exact: true }).click();
    await expect(input).toHaveValue('2');
    await shell.getByRole('button', { name: 'Decrease value', exact: true }).click();
    await expect(input).toHaveValue('1.5');
    await expectEditingCaret(input);
    await input.press('ArrowLeft');
    await expect(shell.locator('.ui-input-caret__prefix')).toHaveText('1.');
    await input.fill('0');
    await shell.getByRole('button', { name: 'Decrease value', exact: true }).click();
    await expect(input).toHaveValue('0');

    for (const name of ['Disabled number', 'Readonly number']) {
      const locked = page.getByRole('spinbutton', { name, exact: true });
      const buttons = page.locator('.ui-input-number').filter({ has: locked }).getByRole('button');
      for (const button of await buttons.all()) await expect(button).toBeDisabled();
    }
  });

  test('choice controls preview state with a flowing fill instead of a press shadow', async ({
    page,
  }) => {
    await page.goto('/?theme=light&lang=en#forms-checkbox', { waitUntil: 'domcontentloaded' });
    const input = page.locator('[data-form-checkbox]');
    const control = page.locator('[data-form-checkbox] + .ui-choice__control');
    const fillOpacity = () =>
      control.evaluate((element) => Number(getComputedStyle(element, '::after').opacity));
    const fillPaint = () =>
      control.evaluate((element) => {
        const style = getComputedStyle(element, '::after');
        return { display: style.display, background: style.backgroundImage };
      });
    const pressShadow = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.position = 'fixed';
      probe.style.opacity = '0';
      probe.style.boxShadow = 'var(--neoverse-effect-press-shadow)';
      document.body.append(probe);
      const value = getComputedStyle(probe).boxShadow;
      probe.remove();
      return value;
    });

    await expect(input).toBeChecked();
    // The Glass edge owns ::before; a fill that targets it is never painted.
    const paint = await fillPaint();
    expect(paint.display).toBe('block');
    expect(paint.background).toContain('linear-gradient');
    await input.click();
    await expect(input).not.toBeChecked();
    await expect.poll(fillOpacity).toBe(0);

    await input.hover();
    await page.mouse.down();
    try {
      await expect.poll(fillOpacity).toBeGreaterThan(0.4);
      const pressed = await control.evaluate((element) => ({
        shadow: getComputedStyle(element).boxShadow,
        transform: getComputedStyle(element).transform,
      }));
      expect(pressed.shadow).not.toBe(pressShadow);
      expect(pressed.transform).toBe('none');
    } finally {
      await page.mouse.up();
    }
    await expect(input).toBeChecked();
    await expect.poll(fillOpacity).toBe(1);
  });

  test('project suggestions narrow as the user types and support keyboard and pointer selection', async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=dark&material=solid&lang=zh#forms-search-box');
    const input = page.locator('[data-specimen-search-suggestions]').getByRole('combobox');
    await input.press('ArrowDown');
    const panel = await controlledPanel(input);
    await expect(panel).toHaveCSS('opacity', '1');
    await panel.evaluate((node) =>
      node.style.setProperty('--neoverse-motion-spatial-duration', '1s'),
    );
    const height = () => panel.evaluate((node) => node.getBoundingClientRect().height);
    await input.fill('图谱');
    const changingHeight = await height();
    await expect.poll(height).toBeLessThan(changingHeight - 8);
    await expect(panel.getByRole('option')).toHaveText([/图谱接口/, /图谱设计系统/, /图谱迁移/]);
    await input.press('ArrowDown');
    await input.press('Enter');
    await expect(input).toHaveValue('图谱设计系统');
    await expect(panel).toBeHidden();

    await input.fill('信标');
    const suggestion = panel.getByRole('option', { name: /信标样式指南/ });
    if (hasTouch) await suggestion.tap();
    else await suggestion.click();
    await expect(input).toHaveValue('信标样式指南');
    await input.fill('没有对应的名字');
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('option')).toHaveCount(0);
    await expect(panel).toContainText('没有匹配的项目');
    await input.press('Escape');
    await expect(panel).toBeHidden();
  });

  for (const adapter of adapters) {
    test(`${adapter.name}: SearchBox filters results and clears only the query`, async ({
      page,
      hasTouch,
    }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-contract-searchbox]');
      const query = form.getByRole('searchbox');
      const clear = form.locator(
        '[data-contract-searchbox-controls] button:not([aria-controls], [role="option"])',
      );
      const filters = searchFilterButton(form);
      const panel = await controlledPanel(filters);
      const team = form.locator('[data-contract-searchbox-filter="team"]');
      const status = form.locator('[data-contract-searchbox-filter="status"]');
      const empty = form.locator('[data-contract-searchbox-empty]');

      await query.fill('atlas');
      await expect(filters).toHaveAttribute('aria-expanded', 'false');
      await expect(panel).toBeHidden();
      if (hasTouch) await query.tap();
      else await query.click();
      await expect(filters).toHaveAttribute('aria-expanded', 'true');
      await expect(panel).toHaveRole('group');
      await expect(panel).toBeVisible();
      await expectSearchResults(form, ['atlas-api', 'atlas-design', 'atlas-archive']);
      await chooseSearchFilter(form, 'team', 1);
      await expectSearchResults(form, ['atlas-api', 'atlas-archive']);
      await chooseSearchFilter(form, 'status', 1);
      await expectSearchResults(form, ['atlas-api']);

      if (hasTouch) await clear.tap();
      else await clear.click();
      await expect(query).toHaveValue('');
      await expect(query).toBeFocused();
      await expect(clear).toBeHidden();
      await expect(form.locator('[data-contract-searchbox-submitted]')).toHaveCount(0);
      await expectSearchResults(form, ['atlas-api', 'beacon-api']);

      await query.fill('no matches');
      await expectSearchResults(form, []);
      await expect(empty).toBeVisible();
      await query.press('ArrowDown');
      await expect(panel).toBeVisible();
      await query.press('Escape');
      await expect(filters).toHaveAttribute('aria-expanded', 'false');
      await expect(panel).toBeHidden();
      await expect(query).toHaveValue('no matches');
      await query.press('Escape');
      await expect(query).toHaveValue('');
      await expect(query).toBeFocused();
      await expect(empty).toBeHidden();
      await expectSearchResults(form, ['atlas-api', 'beacon-api']);

      await query.fill('atlas');
      await query.press('ArrowDown');
      await team.press('ArrowDown');
      const listbox = await controlledPanel(team);
      await expect(listbox).toBeVisible();
      await expect(listbox.getByRole('option').and(page.locator(':focus'))).toHaveCount(1);
      await page.keyboard.press('Escape');
      await expect(listbox).toBeHidden();
      await expect(team).toBeFocused();
      await expect(filters).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
      await expect(query).toHaveValue('atlas');

      await filters.press('Enter');
      await page.keyboard.press('Tab');
      await expect(team).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(status).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(form.locator('[data-contract-searchbox-reset]')).toBeFocused();
      await expect(filters).toHaveAttribute('aria-expanded', 'false');
      await expect(panel).toBeHidden();

      await query.press('ArrowDown');
      await expect(panel).toBeVisible();
      if (hasTouch) await page.touchscreen.tap(1, 1);
      else await page.mouse.click(1, 1);
      await expect(filters).toHaveAttribute('aria-expanded', 'false');
      await expect(panel).toBeHidden();

      await form.locator('[data-contract-searchbox-reset]').click();
      await expectSearchResults(form, [
        'atlas-api',
        'atlas-design',
        'atlas-archive',
        'beacon-api',
        'beacon-design',
      ]);
    });

    test(`${adapter.name}: SearchBox ignores IME Escape and submits natively after composition`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-contract-searchbox]');
      const query = form.getByRole('searchbox');
      const submitted = form.locator('[data-contract-searchbox-submitted]');
      const filters = searchFilterButton(form);
      const panel = await controlledPanel(filters);
      await query.fill('atlas');
      await query.press('ArrowDown');
      await expect(filters).toHaveAttribute('aria-expanded', 'true');
      await expect(panel).toBeVisible();
      await query.dispatchEvent('compositionstart');
      await expect(query).not.toHaveCSS('caret-color', 'rgba(0, 0, 0, 0)');
      await query.dispatchEvent('keydown', { key: 'Escape', isComposing: true });
      await query.dispatchEvent('compositionend');
      await expect(query).toHaveCSS('caret-color', 'rgba(0, 0, 0, 0)');
      await expect(filters).toHaveAttribute('aria-expanded', 'true');
      await expect(submitted).toHaveCount(0);
      await expect(query).toHaveValue('atlas');

      await expect(panel).toHaveCSS('opacity', '1');
      await pressObservedEnter(query);
      await expect(submitted).toHaveText('atlas');
      await expect(query).toHaveValue('atlas');
    });
  }

  test('SearchBox filters expand from the full field and retract to it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/frame?theme=light&lang=en&contract-fixtures=1#forms');
    const form = page.locator('[data-contract-searchbox]');
    const field = form.locator('[data-contract-searchbox-controls]');
    const filters = searchFilterButton(form);
    const id = await filters.getAttribute('aria-controls');
    if (id === null) throw new Error('The SearchBox filter button has no controlled panel');
    const panel = page.locator(`[id=${JSON.stringify(id)}]`);
    await filters.evaluate((button) => {
      button.scrollIntoView({ block: 'center', behavior: 'instant' });
      button.focus({ preventScroll: true });
    });
    const source = await field.boundingBox();
    if (source === null) throw new Error('The SearchBox field is missing');

    const entry = await sampleOverlayMotion(panel, () => filters.press('Enter'));
    expect(entry.early.height).toBeGreaterThan(entry.from.height);
    expect(entry.early.height).toBeLessThan(entry.to.height);
    expect(entry.middle.contentY).toBeCloseTo((entry.from.contentY + entry.to.contentY) / 2, 0);
    for (const dimension of ['x', 'y', 'width', 'height'] as const) {
      expect(Math.abs(entry.from[dimension] - source[dimension])).toBeLessThan(2);
    }
    expect(Math.abs(entry.to.x - source.x)).toBeLessThan(2);
    expect(Math.abs(entry.to.width - source.width)).toBeLessThan(2);
    expect(entry.to.height).toBeGreaterThan(source.height);
    // Either preferred placement or a viewport-dependent flip is valid.
    const gap =
      entry.to.y >= source.y
        ? entry.to.y - (source.y + source.height)
        : source.y - (entry.to.y + entry.to.height);
    expect(gap).toBeGreaterThanOrEqual(-1);
    expect(gap).toBeLessThan(source.height);
    expect(entry.to.x).toBeGreaterThanOrEqual(0);
    expect(entry.to.x + entry.to.width).toBeLessThanOrEqual(
      (await page.evaluate(() => document.documentElement.clientWidth)) + 1,
    );
    await expect(panel).toHaveCSS('opacity', '1');
    await panel.evaluate((element) =>
      Promise.allSettled(element.getAnimations().map((animation) => animation.finished)),
    );

    const resting = await panel.boundingBox();
    const closingAnchor = await field.boundingBox();
    if (resting === null || closingAnchor === null) throw new Error('The open filters are missing');
    const exit = await sampleOverlayMotion(panel, () => filters.press('Enter'));
    expect(exit.late.height).toBeLessThan(exit.from.height);
    expect(exit.late.height).toBeGreaterThan(exit.to.height);
    expect(exit.middle.contentY).toBeCloseTo((exit.from.contentY + exit.to.contentY) / 2, 0);
    for (const dimension of ['x', 'y', 'width', 'height'] as const) {
      expect(Math.abs(exit.from[dimension] - resting[dimension])).toBeLessThan(2);
      expect(Math.abs(exit.to[dimension] - closingAnchor[dimension])).toBeLessThan(2);
    }
    await expect(panel).toBeHidden();

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.keyboard.press('Enter');
    await expect(panel).toBeVisible();
    expect(
      await panel.evaluate((element) =>
        element
          .getAnimations()
          .some(
            (animation) =>
              animation instanceof CSSTransition &&
              ['clip-path', 'scale', 'translate'].includes(animation.transitionProperty),
          ),
      ),
    ).toBe(false);
    const reduced = await panel.boundingBox();
    const reducedSource = await field.boundingBox();
    if (reduced === null || reducedSource === null) {
      throw new Error('The filters did not open from the field with reduced motion');
    }
    expect(Math.abs(reduced.x - reducedSource.x)).toBeLessThan(2);
    expect(Math.abs(reduced.width - reducedSource.width)).toBeLessThan(2);
    const reducedGap = Math.max(
      reduced.y - (reducedSource.y + reducedSource.height),
      reducedSource.y - (reduced.y + reduced.height),
    );
    expect(Math.abs(reducedGap - gap)).toBeLessThan(2);
  });
});
