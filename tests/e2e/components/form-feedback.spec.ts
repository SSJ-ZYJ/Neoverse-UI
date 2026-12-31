import {
  adapters,
  chooseSearchFilter,
  controlledPanel,
  expect,
  expectSearchResults,
  formValues,
  sampleControlMotion,
  sampleOverlayMotion,
  searchFilterButton,
  test,
} from '../../support/e2e';
import {
  expectEditingCaret,
  fillCaretAtRest,
  measureCaret,
  pauseCaretFlights,
  sampleCaretFlight,
} from '../../support/motion';
import { showInspector } from '../../support/playground';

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

      const name = table.locator('tbody tr:first-child .ui-data-table__cell').first();
      const rest = await name.evaluate((cell) => getComputedStyle(cell).backgroundColor);
      await checkboxes.nth(1).press('Space');
      await expect(checkboxes.nth(1)).toBeChecked();
      await expect(name).not.toHaveCSS('background-color', rest);
      await expect(plates.nth(1)).not.toHaveCSS('box-shadow', paints[1]?.shadow ?? '');
      await checkboxes.nth(1).press('Space');
      await expect(checkboxes.nth(1)).not.toBeChecked();
      await expect(name).toHaveCSS('background-color', rest);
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
    test(`${adapter.name}: the switch thumb stays round while pressing and toggling`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light'));
      const input = page.locator('[data-contract-form] [data-contract-switch]');
      const thumb = input.locator('..').locator('.ui-switch__thumb');
      await input.scrollIntoViewIfNeeded();
      const geometry = () =>
        thumb.evaluate((element) => {
          const box = element.getBoundingClientRect();
          const track = element.parentElement?.getBoundingClientRect();
          if (!track) throw new Error('Missing switch track');
          return {
            x: box.left - track.left,
            inset: track.right - box.right,
            size: box.width,
            height: box.height,
            center: { x: track.left + track.width / 2, y: track.top + track.height / 2 },
          };
        });
      // A moving thumb can cross the expected inset before the transition ends.
      const settle = () =>
        thumb.evaluate(async (node) => {
          await Promise.all(node.getAnimations().map((a) => a.finished));
        });
      await settle();
      const on = await geometry();
      for (const checked of [true, false]) {
        await expect(input).toBeChecked({ checked });
        const start = await geometry();
        await page.mouse.move(start.center.x, start.center.y);
        await page.mouse.down();
        await expect
          .poll(async () => {
            const offset = (await geometry()).x - start.x;
            return checked ? -offset : offset;
          })
          .toBeGreaterThan(1);
        const pressed = await geometry();
        expect(pressed.size).toBeCloseTo(on.size, 1);
        expect(pressed.height).toBeCloseTo(on.size, 1);
        await page.mouse.up();
        await expect(input).toBeChecked({ checked: !checked });
        await settle();
        expect((await geometry()).x).toBeCloseTo(checked ? on.inset : on.x, 1);
      }
      // Touch browsers can defer :active until release. Sample the actual
      // native toggle, not a mouse-style press that may never be painted.
      if (hasTouch) {
        for (const checked of [false, true]) {
          const frames = await sampleControlMotion(thumb, () => input.tap(), 'transform');
          for (const frame of frames) {
            expect(frame.width).toBeCloseTo(on.size, 1);
            expect(frame.height).toBeCloseTo(on.size, 1);
          }
          await expect(input).toBeChecked({ checked });
          await settle();
          expect((await geometry()).x).toBeCloseTo(checked ? on.x : on.inset, 1);
        }
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await input.press('Space');
      await expect(input).not.toBeChecked();
      expect((await geometry()).x).toBeCloseTo(on.inset, 1);
    });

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
      const field = picker.locator('.ui-multiselect__field').first();
      if (hasTouch) await input.tap();
      else await input.click();
      await expect(input).toBeFocused();
      await expect(field).toHaveCSS('outline-style', 'none');
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(input).toBeFocused();
      await expect(field).toHaveCSS('outline-style', 'solid');
      await expectEditingCaret(input);
    });

    test(`${adapter.name}: adjacent multi-select choices stay separate and toggle independently`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(adapter.url('dark', 'forms-multiselect'));
      const picker = page.locator(
        adapter.name === 'Vue' ? '#forms-multiselect' : '[data-react-adapter="UiMultiSelect"]',
      );
      const input = picker.getByRole('combobox');
      await input.press('ArrowDown');
      const options = (await controlledPanel(input)).getByRole('option');
      const first = options.nth(0);
      const second = options.nth(1);
      await expect(first).toHaveAttribute('aria-selected', 'true');
      if ((await second.getAttribute('aria-selected')) === 'false') await second.click();
      await expect(second).toHaveAttribute('aria-selected', 'true');
      const firstBottom = await first.evaluate((node) => node.getBoundingClientRect().bottom);
      const secondTop = await second.evaluate((node) => node.getBoundingClientRect().top);
      expect(secondTop).toBeGreaterThan(firstBottom);
      await second.click();
      await expect(first).toHaveAttribute('aria-selected', 'true');
      await expect(second).toHaveAttribute('aria-selected', 'false');
    });

    test(`${adapter.name}: a code input advances without a pointer ring and keeps the Tab ring`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await pauseCaretFlights(page);
      await page.goto(
        adapter.name === 'Vue' ? '/?theme=dark&lang=en#forms-otp-input' : adapter.url('dark'),
      );
      // The workspace focuses its deep-linked specimen on the first frame after loading.
      if (adapter.name === 'Vue') await expect(page.locator('#forms-otp-input')).toBeFocused();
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
      await expectEditingCaret(second);
      await expect(group.locator('.ui-caret-flight:visible')).toHaveCount(0);
      await page.keyboard.press('Shift+Tab');
      await expect(first).toBeFocused();
      await expect(first).toHaveCSS('outline-style', 'solid');

      // Editing the final cell keeps the same focused editor, with no glide.
      await first.press('ArrowRight');
      await expect(second).toBeFocused();
      await page.keyboard.type('2345');
      const last = group.getByRole('textbox').last();
      await expect(last).toBeFocused();
      await last.press('7');
      await expect(last).toHaveValue('7');
      await expect(group.locator('.ui-caret-flight:visible')).toHaveCount(0);
      await last.press('Backspace');
      await expect(last).toHaveValue('');
      await expect(group.locator('.ui-caret-flight:visible')).toHaveCount(0);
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
      await input.press('End');
      await expectEditingCaret(input);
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

    test(`${adapter.name}: typing and backspace stretch the caret to each new slot`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await pauseCaretFlights(page);
      await page.goto(adapter.url('light'));
      for (const multiline of [false, true]) {
        const control = page.locator(multiline ? '#contract-notes' : '#contract-text');
        await control.evaluate((node) => node.ownerDocument.fonts.ready.then(() => undefined));
        const { glyph, resting: start } = await fillCaretAtRest(control, 'sample');

        await control.press(multiline ? 'Enter' : 'KeyW');
        const forward = await sampleCaretFlight(glyph, 0.27, true);
        if (!forward) throw new Error('Typing did not move the caret');
        expect(forward.width).toBeGreaterThan(start.width);
        if (multiline) expect(forward.height).toBeGreaterThan(start.height);
        await expect(glyph).toBeVisible();

        await control.press('Backspace');
        const origin = await sampleCaretFlight(glyph, 0);
        const backward = await sampleCaretFlight(glyph, 0.27, true);
        if (!origin || !backward) throw new Error('Backspace did not move the caret');
        expect(backward.width).toBeGreaterThan(origin.width);
        if (multiline) expect(backward.top).toBeLessThan(origin.top);
        else expect(backward.left).toBeLessThan(origin.left);
        await expect(glyph).toBeVisible();
        await expect(control).toHaveValue('sample');
        const landed = await measureCaret(glyph);
        expect(landed.x).toBeCloseTo(start.x, 0);
        expect(landed.y).toBeCloseTo(start.y, 0);
      }
    });

    test(`${adapter.name}: caret stretches toward clicks on the same row and across rows`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await pauseCaretFlights(page);
      await page.goto(adapter.url('light'));

      for (const layout of ['input', 'newline', 'wrap']) {
        const multiline = layout !== 'input';
        const control = page.locator(multiline ? '#contract-notes' : '#contract-text');
        // Measure the settled face, including the system font when the CDN is unavailable.
        await control.evaluate((node) => node.ownerDocument.fonts.ready.then(() => undefined));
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
        const { glyph, resting } = await fillCaretAtRest(control, text);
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

for (const adapter of adapters) {
  test(`${adapter.name}: calendar feedback leaves the chosen day highlighted until activation`, async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(adapter.url('light', 'forms-date-picker'));
    const picker = page.locator(
      adapter.name === 'Vue' ? '#forms-date-picker' : '[data-react-adapter="UiDatePicker"]',
    );
    await picker.locator('.ui-date-picker__field').press('ArrowDown');
    const grid = page.locator('.ui-date-picker__popover:visible').getByRole('table');
    const chosen = grid.getByRole('button', { pressed: true });
    const other = grid.locator('button[aria-pressed="false"]:enabled:not([data-outside])').first();
    await expect(chosen).toBeFocused();
    await page.mouse.move(0, 0);
    const selection = await chosen.evaluate((node) => getComputedStyle(node).backgroundColor);
    const rest = await other.evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(selection).not.toBe(rest);
    await chosen.hover();
    await expect(chosen).toHaveCSS('background-color', selection);
    await other.hover();
    const hover = await other.evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(hover === rest).toBe(hasTouch);
    await page.mouse.down();
    await expect(other).not.toHaveCSS('background-color', hover);
    await expect(other).toHaveAttribute('aria-pressed', 'false');
    await expect(chosen).toHaveCSS('background-color', selection);
    await page.mouse.move(0, 0);
    await page.mouse.up();
    await expect(other).toHaveCSS('background-color', rest);
    await expect(chosen).toHaveCSS('background-color', selection);
  });
}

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

      const entry = await sampleOverlayMotion(panel, () => trigger.press('ArrowDown'));
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(entry.from.height).toBeLessThan(entry.to.height);
      expect(entry.from.width).toBeLessThanOrEqual(entry.to.width);
      await expect(panel).toHaveCSS('opacity', '1');
      await expect(panel).toHaveCSS('clip-path', 'none');
      if (component === 'UiCombobox') {
        await expectEditingCaret(trigger);
        const option = panel.getByRole('option', { name: /^Engineering/ });
        const optionTop = () =>
          option.evaluate((node) => {
            const bounds = node.parentElement?.getBoundingClientRect();
            return node.getBoundingClientRect().top - (bounds?.top ?? Number.NaN);
          });
        await panel.evaluate((node) =>
          node.style.setProperty('--neoverse-motion-spatial-duration', '3s'),
        );
        await trigger.fill('Engineering');
        // Filling the field can resolve a second or more after the filter
        // reflow starts in CI. Keep the spatial motion long enough that the
        // first sample still sees the incoming option below its resting slot.
        expect(await optionTop()).toBeGreaterThan(20);
        await expect.poll(optionTop).toBeLessThan(12);
        await panel.evaluate((node) =>
          node.style.removeProperty('--neoverse-motion-spatial-duration'),
        );
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect
          .poll(() => page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches))
          .toBe(true);
        await trigger.fill('');
        expect(await optionTop()).toBeGreaterThan(20);
        expect(
          await option.evaluate((node) =>
            node
              .getAnimations()
              .some(
                (animation) =>
                  animation.effect instanceof KeyframeEffect &&
                  animation.effect.getKeyframes().some((frame) => 'transform' in frame) &&
                  animation.playState === 'running',
              ),
          ),
        ).toBe(false);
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
}
