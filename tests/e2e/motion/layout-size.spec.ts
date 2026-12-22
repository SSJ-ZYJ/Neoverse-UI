import { expect, expectNoPageOverflow, test } from '../../support/e2e';
import { switchToChinese } from '../../support/playground';

test.describe('layout size motion on cards and surfaces', () => {
  test('overview hero surface participates in size motion across locale switches', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en&fps=0');
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const sample = page.locator('[data-overview-hero] .playground-overview-hero__sample');
    await expect(sample).toBeVisible();
    await expect(sample).toHaveAttribute('data-neoverse-size-motion', '');

    await switchToChinese(page, mobile);
    await expect.poll(() => sample.evaluate((node) => node.getAnimations().length)).toBe(0);
    await expectNoPageOverflow(page);
  });

  test('narrow table actions stay on one line without animating every cell', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/react-fixture?theme=light&lang=en&contract-fixtures=1');
    const table = page.locator('[data-react-adapter="UiTable"]');
    await table.evaluate((element) => element.style.setProperty('width', '13rem'));
    await page.evaluate(() => document.fonts.ready);
    const action = table.getByRole('button');
    const label = action.locator('.ui-button__content');
    await expect(table.locator('td').first()).toHaveCSS('transition-duration', '0s');
    for (const name of ['Hide presence', 'Show presence']) {
      await expect(action).toHaveAccessibleName(name);
      const lines = await label.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getClientRects().length;
      });
      expect(lines).toBe(1);
      await action.click();
    }
  });

  test('card height growth animates on the outer card without locking nested button labels', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en&fps=0#card-card');
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const card = page.locator('#card-card .ui-card').first();
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('data-neoverse-size-motion', '');

    const beforeHeight = await card.evaluate((node) => node.getBoundingClientRect().height);
    const labelCount = await card.locator('[data-neoverse-size-motion-label]').count();
    expect(labelCount).toBeGreaterThan(0);

    const frame = await card.evaluate(async (node) => {
      const description = node.querySelector('p');
      const label = node.querySelector('[data-neoverse-size-motion-label]');
      if (!description || !label) throw new Error('Card content missing');
      description.textContent = `${description.textContent ?? ''} `.repeat(6).trim();

      const waitForAnimation = () =>
        new Promise<{
          midHeight: number;
          labelAnimations: number;
          finished: Promise<unknown>;
        }>((resolve, reject) => {
          const started = performance.now();
          const poll = () => {
            const animation = node
              .getAnimations()
              .find(
                (entry) =>
                  entry.effect instanceof KeyframeEffect &&
                  entry.effect.getKeyframes().some((keyframe) => 'height' in keyframe),
              );
            if (animation) {
              animation.pause();
              animation.currentTime = 24;
              const midHeight = node.getBoundingClientRect().height;
              const labelAnimations = label.getAnimations().length;
              const finished = animation.finished.catch(() => undefined);
              animation.finish();
              resolve({ midHeight, labelAnimations, finished });
              return;
            }
            if (performance.now() - started > 2000) {
              reject(new Error('Card height animation did not start'));
              return;
            }
            requestAnimationFrame(poll);
          };
          requestAnimationFrame(poll);
        });

      const result = await waitForAnimation();
      await result.finished;
      return {
        midHeight: result.midHeight,
        labelAnimations: result.labelAnimations,
        settledHeight: node.getBoundingClientRect().height,
      };
    });

    expect(frame.midHeight).toBeGreaterThan(beforeHeight);
    expect(frame.midHeight).toBeLessThan(frame.settledHeight);
    expect(frame.labelAnimations).toBe(0);
    await expect.poll(() => card.evaluate((node) => node.getAnimations().length)).toBe(0);
  });

  test('UiTerminalSurface keeps root opt-out during transcript append while animating expand', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/frame?theme=light&lang=en#terminal-composition');
    const terminal = page.locator('.ui-terminal-surface').first();
    const body = terminal.locator(':scope > .ui-terminal-surface__body');
    const prompt = terminal.locator('.ui-terminal-prompt__editor');
    const expand = terminal.locator('[data-window-action="maximize"]');

    await expect(terminal).not.toHaveAttribute('data-neoverse-size-motion', '');
    await prompt.fill('echo size-motion-check');
    await prompt.press('Enter');
    await expect(terminal.locator('.ui-terminal-echo__text').last()).toHaveText(
      'echo size-motion-check',
    );
    expect(await terminal.evaluate((node) => node.getAnimations().length)).toBe(0);
    expect(await body.evaluate((node) => node.getAnimations().length)).toBe(0);

    await expand.click();
    await expect(terminal).toHaveAttribute('data-maximized', 'true');
    await expect.poll(() => body.evaluate((node) => node.getAnimations().length)).toBe(0);
  });
});
