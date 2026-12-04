import { adapters, expect, test } from '../../support/e2e';

for (const adapter of adapters) {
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

    const chip = chips.nth(initialCount);
    if (adapter.name === 'React') {
      await option.click();
      await expect(chips).toHaveCount(initialCount + 1);
      const entrance = await chip.evaluate((element) => {
        // The filled CSS animation remains seekable after WebKit paints its last frame.
        const fade = element
          .getAnimations()
          .find((entry) => entry instanceof CSSAnimation && entry.animationName === 'nv-appear');
        if (!fade?.effect) throw new Error('Missing chip entrance animation');
        const time = fade.currentTime;
        const { delay, duration } = fade.effect.getTiming();
        fade.currentTime = (delay ?? 0) + Number(duration) / 2;
        const { opacity, scale } = getComputedStyle(element);
        const sample = { opacity: Number(opacity), scale };
        fade.currentTime = time;
        return sample;
      });
      expect(entrance.opacity).toBeGreaterThan(0);
      expect(entrance.opacity).toBeLessThan(1);
      expect(entrance.scale).toMatch(/^(none|1(?: 1)?)$/);
    } else {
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
    }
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
