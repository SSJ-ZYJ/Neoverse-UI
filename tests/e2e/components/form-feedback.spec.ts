import { adapters, expect, test } from '../../support/e2e';
import { showInspector } from '../../support/playground';

test.describe('form feedback', () => {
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
    test(`${adapter.name}: ${component} popup fades at full size below higher chrome`, async ({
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

      await trigger.press('ArrowDown');
      await expect(panel).toHaveCSS('opacity', '1');
      const motion = await panel.evaluate((node) => {
        const style = getComputedStyle(node);
        return {
          transitionProperty: style.transitionProperty,
          transitionDuration: style.transitionDuration,
          scale: style.scale,
          transform: style.transform,
          translate: style.translate,
        };
      });
      expect(motion.transitionProperty).toContain('opacity');
      expect(motion.transitionDuration).not.toBe('0s');
      expect(motion.scale).toMatch(/^(none|1(?: 1)?)$/);
      expect(motion.transform).toBe('none');
      expect(motion.translate).toMatch(/^(none|0px)$/);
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
