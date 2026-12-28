import type { Locator } from '@playwright/test';
import { adapters, controlledPanel, expect, test } from '../../support/e2e';
import { expectScrolledCaret } from '../../support/motion';

const tagSelector = '.ui-multiselect__tag';

function observeChipFade(scope: Locator, index: number, phase: 'enter' | 'exit') {
  return scope.evaluateHandle(
    (root, { index, phase, tagSelector }) => {
      const chips = () => [...root.querySelectorAll(tagSelector)];
      const existing = new Set(chips());
      const before = chips().map((chip) => chip.getBoundingClientRect().left);
      const offset = (positions: number[], slot: number) =>
        (positions[slot] ?? Number.NaN) - (positions[0] ?? Number.NaN);
      const listeners = new AbortController();
      let changes: MutationObserver;
      let timer: number;
      const result = new Promise<{
        opacity: number;
        scale: string;
        keepsMiddleSlot: boolean;
        holdsTrailingSlot: boolean;
      }>((resolve, reject) => {
        const stop = () => {
          changes.disconnect();
          listeners.abort();
          window.clearTimeout(timer);
        };
        const capture = () => {
          const row = chips();
          const chip =
            phase === 'exit'
              ? row.find((element) => element.matches('.nv-leave-active, .nv-vanish'))
              : row.find((element) => !existing.has(element));
          if (!chip?.isConnected) return;
          const name = phase === 'enter' ? 'nv-appear' : 'nv-vanish';
          const fade = chip
            .getAnimations()
            .find(
              (animation) =>
                (animation instanceof CSSTransition &&
                  animation.transitionProperty === 'opacity') ||
                (animation instanceof CSSAnimation && animation.animationName === name),
            );
          if (!fade?.effect) return;
          const { delay = 0, duration } = fade.effect.getTiming();
          if (typeof duration !== 'number' || duration <= 0) return;

          // Sample the real effect before it is discarded, not a wall-clock frame.
          const time = fade.currentTime;
          fade.currentTime = delay + duration / 2;
          const { opacity, scale } = getComputedStyle(chip);
          const positions = row.map((element) => element.getBoundingClientRect().left);
          fade.currentTime = time;
          stop();
          resolve({
            opacity: Number(opacity),
            scale,
            keepsMiddleSlot:
              row[index] === chip && Math.abs(offset(positions, index) - offset(before, index)) < 2,
            holdsTrailingSlot:
              row.at(-1) !== chip &&
              Math.abs(offset(positions, index + 1) - offset(before, index + 1)) < 2,
          });
        };

        // Vue's CSS transitions and React's keyframes start at different points in the DOM update.
        // Observe both the committing mutation and the native start notifications before clicking.
        changes = new MutationObserver(capture);
        changes.observe(root, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['class'],
        });
        for (const event of ['transitionrun', 'animationstart']) {
          root.addEventListener(event, capture, { signal: listeners.signal });
        }
        timer = window.setTimeout(() => {
          stop();
          reject(new Error(`Missing MultiSelect chip ${phase} opacity animation`));
        }, 15_000);
      });

      // The below Playwright action runs before awaiting the browser-side result.
      void result.catch(() => undefined);
      return { result };
    },
    { index, phase, tagSelector },
  );
}

async function selectNextOption(input: Locator) {
  await input.press('ArrowDown');
  return (await controlledPanel(input))
    .locator('[role="option"][aria-selected="false"]:not(:disabled)')
    .first();
}

for (const adapter of adapters) {
  const selector =
    adapter.name === 'Vue' ? '#forms-multiselect' : '[data-react-adapter="UiMultiSelect"]';

  test(`${adapter.name}: multiselect immediately gives extra field space to the input`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('light', 'forms-multiselect'));
    const input = page.locator(selector).getByRole('combobox');
    await expect(input).toBeVisible();
    const sizes = await input.evaluate(async (node) => {
      const field = node.closest<HTMLElement>('.ui-multiselect__field');
      const host = field?.parentElement;
      if (!(node instanceof HTMLInputElement) || !field || !host) {
        throw new Error('Missing multiselect field');
      }
      const before = node.offsetWidth;
      host.style.inlineSize = `${host.offsetWidth + 16}px`;
      await Promise.resolve();
      return { before, after: node.offsetWidth, field: field.offsetWidth, host: host.offsetWidth };
    });
    expect(sizes.field).toBe(sizes.host);
    expect(sizes.after).not.toBe(sizes.before);
  });

  test(`${adapter.name}: a filtered multiselect result glides into place and keeps keyboard focus`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('light', 'forms-multiselect'));
    const input = page.locator(selector).getByRole('combobox');
    await input.press('ArrowDown');
    const panel = await controlledPanel(input);
    await expect(panel).toHaveCSS('opacity', '1');
    const last = panel.getByRole('option').last();
    const label = await last.locator('.ui-combobox__option-copy > span').first().innerText();
    await panel.evaluate((element) =>
      element.style.setProperty('--neoverse-motion-spatial-duration', '10s'),
    );
    await input.fill(label);
    await expect(panel.getByRole('option')).toHaveCount(1);
    const travel = await last.evaluate((option) => {
      const movement = option
        .getAnimations()
        .find(
          (animation) =>
            animation.effect instanceof KeyframeEffect &&
            animation.effect.getKeyframes().some((frame) => 'transform' in frame),
        );
      if (!movement?.effect) throw new Error('Missing result movement');
      const { duration } = movement.effect.getTiming();
      if (typeof duration !== 'number') throw new Error('Missing result duration');
      movement.currentTime = duration / 4;
      const moving = option.getBoundingClientRect().top;
      movement.finish();
      return moving - option.getBoundingClientRect().top;
    });
    expect(travel).toBeGreaterThan(1);
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute(
      'aria-activedescendant',
      (await last.getAttribute('id')) ?? '',
    );
    await expectScrolledCaret(input);
    await expect(panel.getByRole('option')).toHaveCount(0);
    await expect(input).not.toHaveAttribute('aria-activedescendant');
    await expect(panel.locator('.ui-combobox__empty')).toHaveCSS('opacity', '1');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await input.fill(label);
    await expect(last).toHaveCSS('transform', 'none');
    await expect(input).toBeFocused();
  });

  test(`${adapter.name}: rapidly reselecting a multiselect choice reverses its check without losing a chip`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('light', 'forms-multiselect'));
    const scope = page.locator(selector);
    const input = scope.getByRole('combobox');
    await input.press('ArrowDown');
    const chips = scope.locator(tagSelector);
    const count = await chips.count();
    const option = (await controlledPanel(input)).getByRole('option', { selected: true }).first();
    await expect(option.locator('svg')).toHaveCSS('opacity', '1');
    const frames = await option.evaluate(async (button) => {
      if (!(button instanceof HTMLButtonElement)) throw new Error('Missing option button');
      const check = button.querySelector('svg');
      const copy = button.querySelector<HTMLElement>('.ui-combobox__option-copy');
      if (!check || !copy) throw new Error('Missing selected option content');
      const width = copy.offsetWidth;

      // Toggle in consecutive commits so the chip is still leaving when reselected.
      const toggle = async () => {
        const committed = Promise.withResolvers<void>();
        const observer = new MutationObserver(() => {
          observer.disconnect();
          committed.resolve();
        });
        observer.observe(button, { attributeFilter: ['aria-selected'] });
        button.click();
        await committed.promise;
        const fade = check
          .getAnimations()
          .find(
            (animation) =>
              animation instanceof CSSTransition && animation.transitionProperty === 'opacity',
          );
        const duration = fade?.effect?.getTiming().duration;
        if (!fade || typeof duration !== 'number') throw new Error('Missing check fade');
        fade.currentTime = duration / 2;
        const opacity = Number(getComputedStyle(check).opacity);
        fade.finish();
        return { opacity, width: copy.offsetWidth };
      };
      return { width, exit: await toggle(), enter: await toggle() };
    });
    for (const frame of [frames.exit, frames.enter]) {
      expect(frame.opacity).toBeGreaterThan(0);
      expect(frame.opacity).toBeLessThan(1);
      expect(frame.width).toBe(frames.width);
    }
    await expect(input).toBeFocused();
    await expect(chips).toHaveCount(count);
    await expect(chips.getByRole('button')).toHaveCount(count);
    await expect(chips.last()).toHaveCSS('opacity', '1');
  });

  test(`${adapter.name}: a new multiselect chip fades in and can be removed by keyboard`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('light', 'forms-multiselect'));
    const scope = page.locator(selector);
    const input = scope.getByRole('combobox');
    const chips = scope.locator(tagSelector);
    await expect(input).toBeVisible({ timeout: 12_000 });
    const initialCount = await chips.count();
    const option = await selectNextOption(input);
    await expect(option).toBeVisible();

    const entrance = await observeChipFade(scope, initialCount, 'enter');
    try {
      await option.click();
      const frame = await entrance.evaluate(({ result }) => result);
      expect(frame.opacity).toBeGreaterThan(0);
      expect(frame.opacity).toBeLessThan(1);
      expect(frame.scale).toMatch(/^(none|1(?: 1)?)$/);
    } finally {
      await entrance.dispose();
    }

    const chip = chips.nth(initialCount);
    await expect(chips).toHaveCount(initialCount + 1);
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
    const scope = page.locator(selector);
    const input = scope.getByRole('combobox');
    const chips = scope.locator(tagSelector);
    await expect(input).toBeVisible({ timeout: 12_000 });
    const initialCount = await chips.count();
    for (let count = initialCount; count < 3; count++) {
      const option = await selectNextOption(input);
      await option.click();
      await expect(chips).toHaveCount(count + 1);
      await expect(chips.nth(count)).toHaveCSS('opacity', '1');
    }
    if ((await input.getAttribute('aria-expanded')) === 'true') {
      await input.press('Escape');
    }
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(chips).toHaveCount(3);

    const middle = chips.nth(1);
    const middleLeft = await middle.evaluate((chip) => chip.getBoundingClientRect().left);
    const exit = await observeChipFade(scope, 1, 'exit');
    try {
      await middle.locator('.ui-tag__remove').click();
      const frame = await exit.evaluate(({ result }) => result);
      expect(frame.keepsMiddleSlot).toBe(true);
      expect(frame.holdsTrailingSlot).toBe(true);
      expect(frame.opacity).toBeGreaterThan(0);
      expect(frame.opacity).toBeLessThan(0.75);
    } finally {
      await exit.dispose();
    }

    await expect(chips).toHaveCount(2, { timeout: 2_000 });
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

test('React: resetting a controlled multiselect fades the removed value without stealing focus', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/react-fixture?theme=dark&lang=en');
  const scope = page.locator('[data-react-adapter="UiMultiSelect"]');
  const input = scope.getByRole('combobox');
  await (await selectNextOption(input)).click();
  await expect(scope.locator(tagSelector).nth(1)).toHaveCSS('opacity', '1');
  await input.press('Escape');
  const reset = scope.getByRole('button', { name: 'Reset disciplines' });
  const exit = await observeChipFade(scope, 1, 'exit');
  try {
    await reset.press('Enter');
    const frame = await exit.evaluate(({ result }) => result);
    expect(frame.keepsMiddleSlot).toBe(true);
    expect(frame.opacity).toBeGreaterThan(0);
    expect(frame.opacity).toBeLessThan(0.75);
    await expect(scope.locator('input[name="disciplines"]')).toHaveValue('design');
    await expect(scope.locator(tagSelector)).toHaveText(['Design']);
    await expect(reset).toBeFocused();
  } finally {
    await exit.dispose();
  }
});
