import type { Locator } from '@playwright/test';
import {
  adapters,
  describedTexts,
  disablePopoverApi,
  expect,
  formValues,
  test,
} from '../../support/e2e';
import { showInspector } from '../../support/playground';

async function sampleCaretFlight(glyph: Locator, progress: number, finish = false) {
  return glyph.evaluate(
    async (node, { progress, finish }) => {
      const frame = node.closest('[aria-hidden="true"]');
      const flight = frame?.getAnimations({ subtree: true }).find((animation) => {
        const effect = animation.effect;
        return (
          effect instanceof KeyframeEffect && effect.getKeyframes().some(({ clipPath }) => clipPath)
        );
      });
      const effect = flight?.effect;
      if (!flight || !(effect instanceof KeyframeEffect) || !effect.target) return null;

      flight.pause();
      await flight.ready;
      flight.currentTime = Number(effect.getTiming().duration) * progress;
      const points = Array.from(
        getComputedStyle(effect.target).clipPath.matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g),
        ([, x, y]) => [Number(x), Number(y)] as const,
      );
      const xs = points.map(([x]) => x);
      const ys = points.map(([, y]) => y);
      const left = Math.min(...xs);
      const top = Math.min(...ys);
      if (finish) flight.finish();
      return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
    },
    { progress, finish },
  );
}

function measureCaret(glyph: Locator) {
  return glyph.evaluate((node) => {
    const control = node.closest('[data-caret]')?.querySelector('input, textarea');
    if (!control) throw new Error('Text control is missing');
    const { x, y, width, height } = node.getBoundingClientRect();
    const box = control.getBoundingClientRect();
    return {
      x: x - box.x,
      y: y - box.y,
      width,
      height,
      lineHeight: Number.parseFloat(getComputedStyle(control).lineHeight),
    };
  });
}

test.describe('forms', () => {
  for (const material of ['glass', 'solid', 'frosted'] as const) {
    test(`dark form plates stay distinct from the table and inspector on ${material}`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/?theme=dark&material=${material}&lang=en#data-display-data-table`);
      const table = page.locator('#data-display-data-table table');
      const checkboxes = table.getByRole('checkbox');
      const plates = table.locator('.ui-checkbox .ui-choice__control');
      await expect(checkboxes).toHaveCount(4);
      const measurePaint = (elements: Element[]) => {
        const context = document.createElement('canvas').getContext('2d');
        if (!context) throw new Error('A 2D canvas context is required');
        const luminance = (surface: string, fill?: string) => {
          context.fillStyle = 'black';
          context.fillRect(0, 0, 1, 1);
          context.fillStyle = surface;
          context.fillRect(0, 0, 1, 1);
          if (fill) {
            context.fillStyle = fill;
            context.fillRect(0, 0, 1, 1);
          }
          const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
          const linear = (byte: number) => {
            const value = byte / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          };
          return 0.2126 * linear(r ?? 0) + 0.7152 * linear(g ?? 0) + 0.0722 * linear(b ?? 0);
        };
        return elements.map((element) => {
          const style = getComputedStyle(element);
          const shadow = style.boxShadow;
          const edge = shadow.match(/(?:rgba?|color)\([^)]*\)/g)?.at(-1);
          const surface = style.getPropertyValue('--neoverse-color-surface-raised').trim();
          const baseline = luminance(surface) + 0.05;
          return {
            shadow,
            edgeRatio: edge ? (luminance(surface, edge) + 0.05) / baseline : 0,
            fillRatio: (luminance(surface, style.backgroundColor) + 0.05) / baseline,
          };
        });
      };
      const paints = await plates.evaluateAll(measurePaint);
      expect(paints).toHaveLength(4);
      for (const { edgeRatio, fillRatio } of paints) {
        expect(edgeRatio).toBeGreaterThanOrEqual(3);
        expect(fillRatio).toBeGreaterThanOrEqual(1.2);
      }

      await checkboxes.nth(1).press('Space');
      await expect(checkboxes.nth(1)).toBeChecked();
      await expect(plates.nth(1)).not.toHaveCSS('box-shadow', paints[1]?.shadow ?? '');
      await checkboxes.nth(1).press('Space');
      await expect(checkboxes.nth(1)).not.toBeChecked();
      await expect(plates.nth(1)).toHaveCSS('box-shadow', paints[1]?.shadow ?? '');

      const inspector = await showInspector(page, testInfo.project.name === 'mobile');
      const fields = inspector.locator(
        '[data-specimen-control="materialScope"] .ui-select, [data-specimen-control="pageSize"] .ui-input, [data-specimen-control="caption"] .ui-input',
      );
      await expect(fields).toHaveCount(3);
      for (const { fillRatio } of await fields.evaluateAll(measurePaint)) {
        expect(fillRatio).toBeGreaterThanOrEqual(1.2);
      }
    });
  }

  for (const adapter of adapters) {
    test(`${adapter.name}: field wires its label, description and validation state`, async ({
      page,
    }) => {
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
    });

    test(`${adapter.name}: readonly text controls keep their value and cannot be edited`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-text-contract-form]');
      const input = form.getByRole('textbox', { name: 'Contract text', exact: true });

      await form.locator('[data-text-readonly]').click();
      const value = await input.inputValue();
      await input.focus();
      await page.keyboard.type('must not mutate');
      await expect(input).toHaveValue(value);
      await expect(input).toBeFocused();
      await expect(await formValues(form)).toMatchObject({ text: value });
    });

    test(`${adapter.name}: disabled controls are removed from the submission`, async ({ page }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-text-contract-form]');
      const input = form.getByRole('textbox', { name: 'Contract text', exact: true });

      await form.locator('[data-text-disabled]').click();
      await expect(input).toBeDisabled();
      expect(await formValues(form)).toEqual({});
      await form.locator('[data-text-editable]').click();
      await expect(input).toBeEnabled();
    });

    test(`${adapter.name}: select supports keyboard entry, selection and focus return`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light'));
      const trigger = page.getByRole('combobox', { name: 'Contract selection' });
      const shell = trigger.locator('xpath=..');
      const listbox = shell.getByRole('listbox');

      await trigger.focus();
      await trigger.press('ArrowDown');
      await expect(listbox).toBeVisible();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(listbox.getByRole('option', { name: 'Native', exact: true })).toBeFocused();

      await page.keyboard.press('ArrowDown');
      await expect(listbox.getByRole('option', { name: 'Remote', exact: true })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(listbox).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(page.locator('[data-select-requests]')).toHaveText('1');

      await trigger.press('ArrowUp');
      await expect(listbox).toBeVisible();
      await expect(listbox.getByRole('option', { name: 'Native', exact: true })).toBeFocused();
      await page.keyboard.press('End');
      await expect(listbox.getByRole('option', { name: 'Remote', exact: true })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(listbox).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test(`${adapter.name}: select ignores the disabled option and a rejected change`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-text-contract-form]');
      const trigger = form.getByRole('combobox', { name: 'Contract selection' });
      const listbox = trigger.locator('xpath=..').getByRole('listbox');

      await trigger.press('ArrowDown');
      await expect(listbox.getByRole('option', { name: 'Native', exact: true })).toBeFocused();
      await expect(
        listbox.getByRole('option', { name: 'Unavailable', exact: true }),
      ).toBeDisabled();
      await page.keyboard.press('ArrowDown');
      await expect(listbox.getByRole('option', { name: 'Remote', exact: true })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(form.locator('[data-select-requests]')).toHaveText('1');
      // The fixture is controlled and rejects the update, so the trigger keeps its value.
      await expect(trigger).toContainText('Native');

      await form.locator('[data-text-readonly]').click();
      await trigger.press('ArrowDown');
      await expect(listbox).toBeHidden();
      await expect(form.locator('[data-select-requests]')).toHaveText('1');
    });

    test(`${adapter.name}: fallback select closes when focus leaves with Tab`, async ({ page }) => {
      await disablePopoverApi(page);
      await page.goto(adapter.url('light'));
      const trigger = page.getByRole('combobox', { name: 'Contract selection' });
      const listbox = trigger.locator('xpath=..').getByRole('listbox');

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

    test(`${adapter.name}: controls expose their accessibility roles and names`, async ({
      page,
    }) => {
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

  test('Vue: a rejected controlled checkbox restores the previous state', async ({ page }) => {
    await page.goto(adapters[0]?.url('light') ?? '/');
    const input = page.locator('.ui-choice-trap').locator('[data-contract-checkbox-reject]');

    await expect(input).toBeChecked();
    await input.scrollIntoViewIfNeeded();
    await input.click({ force: true });
    await expect(input).toBeChecked();
  });

  test('Vue: IME composition is not committed until composition ends', async ({ page }) => {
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
  });

  test('React: uncontrolled text controls keep edits and reset natively', async ({ page }) => {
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
    await expect(input).toBeFocused();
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
    await input.fill('0');
    await shell.getByRole('button', { name: 'Decrease value', exact: true }).click();
    await expect(input).toHaveValue('0');

    for (const name of ['Disabled number', 'Readonly number']) {
      const locked = page.getByRole('spinbutton', { name, exact: true });
      const lockedShell = page.locator('.ui-input-number').filter({ has: locked });
      for (const button of await lockedShell.getByRole('button').all()) {
        await expect(button).toBeDisabled();
      }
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

  for (const adapter of adapters) {
    test(`${adapter.name}: single-line text caret paints above glass and tracks left/right movement immediately`, async ({
      page,
    }) => {
      // Cross-browser tests default to reduced motion.
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-text-contract-form]');
      const input = form.getByRole('textbox', { name: 'Contract text', exact: true });
      const shell = input.locator('xpath=..');

      await input.fill('Neoverse Studio');
      await input.blur();
      const box = await input.boundingBox();
      if (box === null) throw new Error('Input bounding box is missing');

      // Clicking at the end of existing text mounts the caret directly at the clicked slot.
      // Address the field itself: engine-specific scroll restoration after blur
      // can leave it outside the viewport, where absolute coordinates miss it.
      await input.click({ position: { x: Math.min(box.width - 16, 260), y: box.height / 2 } });
      await expect(shell).toHaveAttribute('data-caret', 'overlay');
      const caret = shell.locator('.ui-input-caret');
      const glyph = caret.locator('.ui-input-caret__glyph');
      await expect(glyph).toBeVisible();

      const stacking = await shell.evaluate((node) => {
        const children = Array.from(node.children).map((child) => child.className);
        const overlay = node.querySelector('.ui-input-caret');
        const bar = overlay?.querySelector('.ui-input-caret__glyph');
        return {
          children,
          zIndex: overlay ? Number(getComputedStyle(overlay).zIndex) : 0,
          glyphTransform: bar ? getComputedStyle(bar).transform : '',
        };
      });
      expect(
        stacking.children.findIndex((name) => name.includes('ui-input-caret')),
      ).toBeGreaterThan(
        stacking.children.findIndex((name) => name.split(' ').includes('ui-input')),
      );
      expect(stacking.zIndex).toBeGreaterThan(0);
      expect(stacking.glyphTransform).toBe('none');

      // ArrowLeft must update the caret on keydown (before keyup) and glide smoothly.
      await page.keyboard.down('ArrowLeft');
      await expect(caret.locator('.ui-input-caret__prefix')).toHaveText('Neoverse Studi');
      await page.keyboard.up('ArrowLeft');

      // Long jump to Home settles at the start.
      const beforeHome = await glyph.evaluate((el) => el.getBoundingClientRect().left);
      await page.keyboard.press('Home');
      await expect(caret.locator('.ui-input-caret__prefix')).toHaveText('');
      await expect
        .poll(() => glyph.evaluate((el) => el.getBoundingClientRect().left))
        .toBeLessThan(beforeHome - 60);

      // Vertical alignment stays stable between ASCII and CJK characters.
      await input.fill('Hello 新宇宙');
      await page.keyboard.press('Home');
      const startTop = await glyph.evaluate((el) => el.getBoundingClientRect().top);
      await page.keyboard.press('End');
      const endTop = await glyph.evaluate((el) => el.getBoundingClientRect().top);
      expect(Math.abs(endTop - startTop)).toBeLessThanOrEqual(0.5);

      // Multi-line textarea shares the same caret above glass and glides across lines.
      const notes = form.getByRole('textbox', { name: 'Contract notes', exact: true });
      const notesShell = notes.locator('xpath=..');
      await notes.fill('Line one\nLine two');
      await notes.focus();
      await page.keyboard.press('End');
      await expect(notesShell).toHaveAttribute('data-caret', 'overlay');
      const notesCaret = notesShell.locator('.ui-textarea-caret');
      const notesGlyph = notesCaret.locator('.ui-textarea-caret__glyph');
      await expect(notesGlyph).toBeVisible();
      const notesStack = await notesShell.evaluate((node) => {
        const children = Array.from(node.children).map((child) => child.className);
        const overlay = node.querySelector('.ui-textarea-caret');
        return {
          children,
          zIndex: overlay ? Number(getComputedStyle(overlay).zIndex) : 0,
        };
      });
      expect(
        notesStack.children.findIndex((name) => name.includes('ui-textarea-caret')),
      ).toBeGreaterThan(
        notesStack.children.findIndex((name) => name.split(' ').includes('ui-textarea')),
      );
      expect(notesStack.zIndex).toBeGreaterThan(1);

      const lineTwoTop = await notesGlyph.evaluate((el) => el.getBoundingClientRect().top);
      await page.keyboard.down('ArrowUp');
      await expect(notesCaret.locator('.ui-textarea-caret__prefix')).toHaveText('Line one');
      await page.keyboard.up('ArrowUp');
      await expect
        .poll(() => notesGlyph.evaluate((el) => el.getBoundingClientRect().top))
        .toBeLessThan(lineTwoTop - 10);
    });

    test(`${adapter.name}: caret stretches toward clicks on the same row and across rows`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.addInitScript(() => {
        // Keep the real caret animation available even if the browser finishes
        // the click round trip after its normal flight duration.
        const animate = Element.prototype.animate;
        Element.prototype.animate = function (...args) {
          const animation = animate.apply(this, args);
          if (this.classList.contains('ui-caret-flight')) animation.pause();
          return animation;
        };
      });
      await page.goto(adapter.url('light'));

      for (const layout of ['input', 'newline', 'wrap']) {
        const multiline = layout !== 'input';
        const control = page.locator(multiline ? '#contract-notes' : '#contract-text');
        const glyph = control
          .locator('xpath=..')
          .locator(multiline ? '.ui-textarea-caret__glyph' : '.ui-input-caret__glyph');
        // Compare geometry in one font; swapping from the fallback can move the same insertion slot.
        await control.evaluate(async (node) => {
          const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(node);
          await document.fonts.load(`${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`, 'a');
        });
        const line = 'a'.repeat(30);
        let text = multiline ? `aaaa\n${line}` : line;
        if (layout === 'wrap') {
          // Fill one visual row and part of the next without inserting a newline.
          const columns = await control.evaluate((node) => {
            const style = getComputedStyle(node);
            const canvas = document.createElement('canvas').getContext('2d');
            if (!canvas) throw new Error('Text measurement is unavailable');
            canvas.font = `${style.fontSize} ${style.fontFamily}`;
            const width =
              node.clientWidth -
              Number.parseFloat(style.paddingLeft) -
              Number.parseFloat(style.paddingRight);
            return Math.floor(width / canvas.measureText('a').width);
          });
          text = 'a'.repeat(columns + line.length);
        }
        await control.fill(text);
        await expect(glyph).toBeVisible();
        const resting = await measureCaret(glyph);
        const rowCenter = resting.y + resting.height / 2;

        await control.click({
          position: {
            x: 30,
            y: rowCenter - (multiline ? resting.lineHeight : 0),
          },
        });
        const stretch = await sampleCaretFlight(glyph, 0.27);
        if (!stretch) throw new Error('Caret did not animate');
        expect(stretch.width).toBeGreaterThan(resting.width + 10);
        if (multiline) expect(stretch.height).toBeGreaterThan(resting.height + 2);
        else expect(stretch.height).toBeCloseTo(resting.height, 0);

        // Reverse before the tail catches up; both ends should stay where they were painted.
        await control.click({ position: { x: resting.x, y: rowCenter } });
        const reversal = await sampleCaretFlight(glyph, 0, true);
        if (!reversal) throw new Error('Caret did not reverse');
        expect(reversal.left).toBeCloseTo(stretch.left, 0);
        expect(reversal.top).toBeCloseTo(stretch.top, 0);
        expect(reversal.width).toBeCloseTo(stretch.width, 0);
        expect(reversal.height).toBeCloseTo(stretch.height, 0);

        await expect(control, `${layout}: return to the same insertion slot`).toHaveJSProperty(
          'selectionStart',
          text.length,
        );

        await expect(glyph).toBeVisible();
        const landed = await measureCaret(glyph);
        expect(landed.width).toBe(resting.width);
        expect(landed.x).toBeCloseTo(resting.x, 0);
        expect(landed.y).toBeCloseTo(resting.y, 0);

        await page.emulateMedia({ reducedMotion: 'reduce' });
        await control.click({ position: { x: 30, y: rowCenter } });
        expect(await sampleCaretFlight(glyph, 0)).toBeNull();
        await expect(glyph).toBeVisible();
        await page.emulateMedia({ reducedMotion: 'no-preference' });
      }
    });
  }
});
