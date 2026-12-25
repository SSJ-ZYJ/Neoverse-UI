import type { Locator } from '@playwright/test';
import { adapters, expect, test } from '../../support/e2e';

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
          fade.currentTime = delay + duration * (phase === 'enter' ? 0.5 : 0.75);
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

async function selectNextOption(scope: Locator, input: Locator) {
  await input.press('ArrowDown');
  const panelId = await input.getAttribute('aria-controls');
  if (panelId === null) throw new Error('The multi-select has no controlled panel');
  return scope
    .page()
    .locator(`[id=${JSON.stringify(panelId)}]`)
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
      const field = node.parentElement;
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
    const option = await selectNextOption(scope, input);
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
      const option = await selectNextOption(scope, input);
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
      expect(frame.opacity).toBeLessThanOrEqual(0.9);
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
