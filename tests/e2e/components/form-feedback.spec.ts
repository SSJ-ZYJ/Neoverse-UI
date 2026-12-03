import type { Locator } from '@playwright/test';
import {
  adapters,
  chooseSearchFilter,
  expect,
  expectSearchResults,
  formValues,
  searchFilterButton,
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

test.describe('form feedback', () => {
  for (const adapter of adapters) {
    test(`${adapter.name}: SearchBox keeps filters usable when search is disabled or read-only`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-contract-searchbox]');
      const query = form.getByRole('searchbox');
      const clear = form.locator(
        '[data-contract-searchbox-controls] button:not([aria-controls], [role="option"])',
      );
      const filters = searchFilterButton(form);

      await query.fill('atlas');
      await form.locator('[data-contract-searchbox-mode="disabled"]').click();
      await expect(query).toBeDisabled();
      await expect(query).toHaveValue('atlas');
      await expect(clear).toBeHidden();
      expect(await formValues(form)).not.toHaveProperty('query');
      await filters.press('Space');
      await expect(filters).toHaveAttribute('aria-expanded', 'true');
      await chooseSearchFilter(form, 'team', 1);
      await expectSearchResults(form, ['atlas-api', 'atlas-archive']);

      await form.locator('[data-contract-searchbox-mode="readonly"]').click();
      await expect(query).toBeEnabled();
      await expect(query).not.toBeEditable();
      await query.focus();
      await page.keyboard.type('beacon');
      await query.press('Escape');
      await expect(query).toHaveValue('atlas');
      await expect(clear).toBeHidden();
      expect(await formValues(form)).toHaveProperty('query', 'atlas');
      await filters.click();
      await expect(filters).toHaveAttribute('aria-expanded', 'true');
      await chooseSearchFilter(form, 'status', 1);
      await expectSearchResults(form, ['atlas-api']);
    });
  }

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
    test(`${adapter.name}: an input group shares one plate and shows its ring only on Tab`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(
        adapter.name === 'Vue' ? '/?theme=dark&lang=en#forms-input-group' : adapter.url('dark'),
      );
      const group = page.getByRole('group', { name: 'Project address', exact: true });
      const input = group.getByRole('textbox', { name: 'Project name', exact: true });
      for (const material of ['glass', 'solid', 'frosted'] as const) {
        await group.evaluate((element, mode) => {
          element.setAttribute('data-neoverse-material', mode);
        }, material);
        if (hasTouch) await input.tap();
        else await input.click();
        await expect(input).toBeFocused();
        await expect(group).toHaveCSS('outline-style', 'none');
        await expect(group).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(input).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(input).toHaveCSS('backdrop-filter', 'none');
        for (const addon of await group.locator('.ui-input-group__addon').all()) {
          await expect(addon).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
          await expect(addon).toHaveCSS('backdrop-filter', 'none');
        }
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        await expect(input).toBeFocused();
        await expect(group).toHaveCSS('outline-style', 'solid');
      }
    });

    test(`${adapter.name}: a multi-select separates pointer focus from the Tab ring`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(
        adapter.name === 'Vue' ? '/?theme=dark&lang=en#forms-multiselect' : adapter.url('dark'),
      );
      const picker = page.locator(
        adapter.name === 'Vue' ? '#forms-multiselect' : '[data-react-adapter="UiMultiSelect"]',
      );
      const input = picker.getByRole('combobox').first();
      const field = input.locator('xpath=..');
      if (hasTouch) await input.tap();
      else await input.click();
      await expect(input).toBeFocused();
      await expect(field).toHaveCSS('outline-style', 'none');
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(input).toBeFocused();
      await expect(field).toHaveCSS('outline-style', 'solid');
    });

    test(`${adapter.name}: a code input advances without a pointer ring and keeps the Tab ring`, async ({
      page,
      hasTouch,
    }) => {
      await page.goto(
        adapter.name === 'Vue' ? '/?theme=dark&lang=en#forms-otp-input' : adapter.url('dark'),
      );
      const group = page.getByRole('group', { name: 'Access code', exact: true });
      const first = group.getByRole('textbox').nth(0);
      const second = group.getByRole('textbox').nth(1);
      if (hasTouch) await first.tap();
      else await first.click();
      await expect(first).toBeFocused();
      await expect(first).toHaveCSS('outline-style', 'none');
      await first.fill('1');
      await expect(second).toBeFocused();
      await expect(second).toHaveCSS('outline-style', 'none');
      await page.keyboard.press('Shift+Tab');
      await expect(first).toBeFocused();
      await expect(first).toHaveCSS('outline-style', 'solid');
    });

    test(`${adapter.name}: a number field separates pointer focus from the Tab ring`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(
        adapter.name === 'Vue' ? '/?theme=dark&lang=en#forms-number-input' : adapter.url('dark'),
      );
      const field = page.locator(
        adapter.name === 'Vue' ? '#forms-number-input' : '[data-react-adapter="UiNumberInput"]',
      );
      const input = field.getByRole('spinbutton').first();
      if (hasTouch) await input.tap();
      else await input.click();
      await expect(input).toBeFocused();
      await expect(input).toHaveCSS('outline-style', 'none');
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(input).toBeFocused();
      await expect(input).toHaveCSS('outline-style', 'solid');
    });
  }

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

      // Measure relative to the field so scroll anchoring cannot move the baseline.
      const prefix = caret.locator('.ui-input-caret__prefix');
      const caretTop = () =>
        input.evaluate((element) => {
          const glyph = element.parentElement?.querySelector('.ui-input-caret__glyph');
          if (!glyph) throw new Error('Missing caret');
          return glyph.getBoundingClientRect().top - element.getBoundingClientRect().top;
        });
      await input.fill('Hello 新宇宙');
      await page.keyboard.press('Home');
      await expect(prefix).toHaveText('');
      const startTop = await caretTop();
      await page.keyboard.press('End');
      await expect(prefix).toHaveText('Hello 新宇宙');
      const endTop = await caretTop();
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

const formPopups = [
  ['UiSelect', 'forms-select'],
  ['UiCombobox', 'forms-combobox'],
  ['UiMultiSelect', 'forms-multiselect'],
  ['UiDatePicker', 'forms-date-picker'],
] as const;

for (const adapter of adapters) {
  for (const [component, specimen] of formPopups) {
    test(`${adapter.name}: ${component} popup expands from its field below higher chrome`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light', specimen));
      const scope = adapter.name === 'Vue' ? `#${specimen}` : `[data-react-adapter="${component}"]`;
      const control = ':is([role="combobox"], [aria-haspopup="dialog"])[aria-controls]';
      const trigger = page.locator(`${scope}${control}, ${scope} ${control}`).first();
      const id = await trigger.getAttribute('aria-controls');
      if (id === null) throw new Error(`${component} has no controlled panel`);
      const panel = page.locator(`[id=${JSON.stringify(id)}]`);
      await trigger.scrollIntoViewIfNeeded();
      await expect(panel).toBeHidden();

      const entry = await page.evaluateHandle((panelId) => {
        const state = { started: false };
        const onStart = (event: TransitionEvent) => {
          if (event.propertyName !== 'scale' || (event.target as Element).id !== panelId) return;
          state.started = true;
          document.removeEventListener('transitionrun', onStart);
        };
        document.addEventListener('transitionrun', onStart);
        return state;
      }, id);
      await trigger.press('ArrowDown');
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect.poll(() => entry.evaluate((state) => state.started)).toBe(true);
      await entry.dispose();
      await expect(panel).toHaveCSS('opacity', '1');
      if (component === 'UiCombobox') {
        const option = panel.getByRole('option', { name: /^Engineering/ });
        const optionTop = () =>
          option.evaluate((node) => {
            const bounds = node.parentElement?.getBoundingClientRect();
            return node.getBoundingClientRect().top - (bounds?.top ?? Number.NaN);
          });
        await panel.evaluate((node) =>
          node.style.setProperty('--neoverse-motion-spatial-duration', '1s'),
        );
        await trigger.fill('Engineering');
        expect(await optionTop()).toBeGreaterThan(20);
        await expect.poll(optionTop).toBeLessThan(12);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await trigger.fill('');
        expect(await optionTop()).toBeGreaterThan(20);
      }
      await expect(panel).toHaveCSS('background-image', 'none');
      expect(
        await panel.evaluate((node) => getComputedStyle(node, '::after').backgroundImage),
      ).toBe('none');
      const resting = await panel.boundingBox();
      if (resting === null) throw new Error(`${component} did not paint its panel`);
      const x = resting.x + resting.width / 2;
      const y = resting.y + resting.height / 2;
      expect(
        await panel.evaluate(
          (node, point) => node.contains(document.elementFromPoint(point.x, point.y)),
          { x, y },
        ),
      ).toBe(true);
      await page.evaluate(
        ({ x, y }) => {
          const toolbar = document.createElement('button');
          toolbar.id = 'form-popup-toolbar';
          toolbar.textContent = 'Toolbar';
          toolbar.style.cssText = `position: fixed; left: ${x - 12}px; top: ${y - 12}px;
            width: 24px; height: 24px; z-index: var(--neoverse-layout-layer-toast)`;
          toolbar.onclick = () => {
            toolbar.textContent = 'Activated';
          };
          document.body.append(toolbar);
        },
        { x, y },
      );
      await page.mouse.click(x, y);
      await expect(page.locator('#form-popup-toolbar')).toHaveText('Activated');
      await expect(panel).toBeHidden();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  }

  test(`${adapter.name}: a new multiselect chip fades in and can be removed by keyboard`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('light', 'forms-multiselect'));
    const container =
      adapter.name === 'Vue' ? '#forms-multiselect' : '[data-react-adapter="UiMultiSelect"]';
    const scope = page.locator(container);
    const input = scope.getByRole('combobox');
    const chips = scope.locator('.ui-multiselect__tag');
    await expect(input).toBeVisible();
    const initialCount = await chips.count();
    await input.press('ArrowDown');
    const panelId = await input.getAttribute('aria-controls');
    if (panelId === null) throw new Error('The multi-select has no controlled panel');
    const option = page
      .locator(`[id=${JSON.stringify(panelId)}]`)
      .locator('[role="option"][aria-selected="false"]:not(:disabled)')
      .first();
    await expect(option).toBeVisible();

    const [enter] = await Promise.all([
      page.waitForFunction(
        ({ container, index }) => {
          const chip = document.querySelectorAll(`${container} .ui-multiselect__tag`)[index];
          if (chip === undefined) return null;
          const { opacity, scale } = getComputedStyle(chip);
          if (Number(opacity) >= 1) return null;
          return scale;
        },
        { container, index: initialCount },
        { timeout: 4_000 },
      ),
      option.click(),
    ]);
    expect(await enter.jsonValue()).toMatch(/^(none|1(?: 1)?)$/);
    const chip = chips.nth(initialCount);
    await expect(chip).toHaveCSS('opacity', '1');
    const label = await chip.getByRole('button').getAttribute('aria-label');
    if (label === null) throw new Error('The new chip has no remove action');
    const remove = scope.getByRole('button', { name: label, exact: true });
    await remove.press('Enter');
    await expect(input).toBeFocused();
    await expect(remove).toHaveCount(0);
    await expect(chips).toHaveCount(initialCount);
  });

  test(`${adapter.name}: a removed middle chip fades in place before the row closes`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('light', 'forms-multiselect'));
    const container =
      adapter.name === 'Vue' ? '#forms-multiselect' : '[data-react-adapter="UiMultiSelect"]';
    const scope = page.locator(container);
    const input = scope.getByRole('combobox');
    const chips = scope.locator('.ui-multiselect__tag');
    // A middle chip only exists once the field holds three selections.
    while ((await chips.count()) < 3) {
      await input.press('ArrowDown');
      const panelId = await input.getAttribute('aria-controls');
      if (panelId === null) throw new Error('The multi-select has no controlled panel');
      await page
        .locator(`[id=${JSON.stringify(panelId)}]`)
        .locator('[role="option"][aria-selected="false"]:not(:disabled)')
        .first()
        .click();
      await page.waitForTimeout(500);
    }
    if ((await input.getAttribute('aria-expanded')) === 'true') {
      await page.keyboard.press('Escape');
    }
    await page.waitForTimeout(250);
    await expect(chips).toHaveCount(3);

    const [firstLeft, middleLeft, lastLeft] = await chips.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().left),
    );
    if (firstLeft === undefined || middleLeft === undefined || lastLeft === undefined) {
      throw new Error('The multi-select chips are missing');
    }
    const remove = chips.nth(1).locator('.ui-tag__remove');

    const [during] = await Promise.all([
      page.waitForFunction(
        ({ containerSelector, middle, last }) => {
          const root = document.querySelector(containerSelector);
          if (root === null) return null;
          const ghost = root.querySelector(
            '.ui-multiselect__tag.nv-leave-active, .ui-multiselect__tag.nv-vanish',
          );
          if (ghost === null) return null;
          const fade = ghost
            .getAnimations()
            .find(
              (entry) =>
                (entry instanceof CSSTransition && entry.transitionProperty === 'opacity') ||
                (entry instanceof CSSAnimation && entry.animationName === 'nv-vanish'),
            );
          if (!fade?.effect) return null;
          const remaining = [...root.querySelectorAll('.ui-multiselect__tag')].filter(
            (chip) => chip !== ghost,
          );
          const first = remaining[0];
          const trailing = remaining.at(-1);
          if (first === undefined || trailing === undefined) return null;
          // Sample the fade itself, not whichever point a loaded runner happens to see.
          const time = fade.currentTime;
          const { delay, duration } = fade.effect.getTiming();
          fade.currentTime = (delay ?? 0) + Number(duration) * 0.75;
          const opacity = Number(getComputedStyle(ghost).opacity);
          const firstLeft = first.getBoundingClientRect().left;
          const sample = {
            keepsMiddleSlot: Math.abs(ghost.getBoundingClientRect().left - firstLeft - middle) < 2,
            holdsTrailingSlot:
              Math.abs(trailing.getBoundingClientRect().left - firstLeft - last) < 2,
            opacity,
          };
          fade.currentTime = time;
          return sample;
        },
        {
          containerSelector: container,
          middle: middleLeft - firstLeft,
          last: lastLeft - firstLeft,
        },
      ),
      remove.click(),
    ]);
    const frame = await during.jsonValue();
    if (frame === null) throw new Error('Missing chip fade');
    expect(frame.keepsMiddleSlot).toBe(true);
    expect(frame.holdsTrailingSlot).toBe(true);
    expect(frame.opacity).toBeGreaterThan(0);
    expect(frame.opacity).toBeLessThanOrEqual(0.9);

    const ghost = scope.locator(
      '.ui-multiselect__tag.nv-leave-active, .ui-multiselect__tag.nv-vanish',
    );
    await expect(ghost).toHaveCount(0, { timeout: 2_000 });
    await expect(chips).toHaveCount(2);
    await expect
      .poll(
        async () =>
          Math.abs(
            (await chips.nth(1).evaluate((element) => element.getBoundingClientRect().left)) -
              middleLeft,
          ),
        { timeout: 3_000 },
      )
      .toBeLessThan(2);
  });
}
