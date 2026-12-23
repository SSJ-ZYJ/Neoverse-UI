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

  test('text segmented controls keep option labels on one line during locale width transitions', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'Toolbar text segments are desktop-only');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=zh&fps=0');
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const material = page.locator('[data-playground-material-control="segments"]');
    await expect(material).toBeVisible();
    const beforeHeight = await material.evaluate((node) => node.getBoundingClientRect().height);

    const capturePromise = material.evaluate((control) => {
      const app = document.getElementById('app');
      if (!app) throw new Error('Missing playground root');
      return new Promise<{
        animatedOptions: number;
        maxLines: number;
        lockedLabels: number;
        midHeight: number;
      }>((resolve, reject) => {
        const timer = window.setTimeout(
          () => reject(new Error('Size motion did not start during locale switch')),
          5000,
        );
        const onStart = () => {
          const options = Array.from(
            control.querySelectorAll<HTMLElement>('.ui-segmented-control__option'),
          );
          const running = options.flatMap((option) =>
            option
              .getAnimations()
              .filter(
                (entry) =>
                  entry.effect instanceof KeyframeEffect &&
                  entry.effect.getKeyframes().some((frame) => 'width' in frame),
              ),
          );
          if (running.length === 0) return;
          app.removeEventListener('neoverse-motion-start', onStart);
          window.clearTimeout(timer);

          const paused = [
            ...control.getAnimations(),
            ...options.flatMap((option) => option.getAnimations()),
            ...Array.from(control.querySelectorAll('.ui-segmented-control__label')).flatMap(
              (label) => label.getAnimations(),
            ),
          ];
          for (const animation of paused) {
            animation.pause();
            animation.currentTime = 0;
          }

          let maxLines = 0;
          let lockedLabels = 0;
          for (const option of options) {
            const label = option.querySelector<HTMLElement>('.ui-segmented-control__label');
            if (!label) continue;
            if (label.getAnimations().length > 0) lockedLabels += 1;
            const range = document.createRange();
            range.selectNodeContents(label);
            const tops: number[] = [];
            for (const rect of range.getClientRects()) {
              if (rect.width <= 0.5 || rect.height <= 0.5) continue;
              if (!tops.some((top) => Math.abs(top - rect.top) < 4)) tops.push(rect.top);
            }
            maxLines = Math.max(maxLines, tops.length);
          }
          const midHeight = control.getBoundingClientRect().height;
          for (const animation of paused) animation.play();
          resolve({
            animatedOptions: running.length,
            maxLines,
            lockedLabels,
            midHeight,
          });
        };
        app.addEventListener('neoverse-motion-start', onStart);
      });
    });

    await page
      .locator('.playground-shell__toolbar [data-variant="language"]')
      .getByRole('radio', { name: '英文' })
      .click();

    const sample = await capturePromise;
    expect(sample.animatedOptions).toBeGreaterThan(0);
    expect(sample.lockedLabels).toBe(sample.animatedOptions);
    expect(sample.maxLines).toBe(1);
    expect(Math.abs(sample.midHeight - beforeHeight)).toBeLessThan(1);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect.poll(() => material.evaluate((node) => node.getAnimations().length)).toBe(0);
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
