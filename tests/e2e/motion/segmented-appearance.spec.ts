import { expect, test } from '../../support/e2e';
import { requireViewTransition } from '../../support/motion';
import { compactToolbar } from '../../support/playground';

test.describe('segmented control', () => {
  test('theme icons commit the thumb before the appearance reveal uncovers it', async ({
    page,
  }) => {
    test.skip(compactToolbar(page), 'The compact toolbar has no theme thumb.');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en&fps=0');
    await requireViewTransition(page, 'snapshot');
    const theme = page.locator('[data-playground-theme-control="segments"]');
    const thumb = theme.locator('.ui-segmented-control__slider');
    const dark = theme.getByRole('radio', { name: 'Dark', exact: true });
    const light = theme.getByRole('radio', { name: 'Light', exact: true });
    const distanceToSelection = () =>
      thumb.evaluate((element) => {
        const selected = element
          .closest('.ui-segmented-control')
          ?.querySelector('button[role="radio"][aria-checked="true"]');
        if (!selected) return Number.POSITIVE_INFINITY;
        const plate = element.getBoundingClientRect();
        const option = selected.getBoundingClientRect();
        return Math.abs(plate.x + plate.width / 2 - option.x - option.width / 2);
      });
    await expect(thumb).toHaveAttribute('data-ready', 'true');

    // A theme snapshot freezes the page, so the thumb has to reach the newly
    // committed icon before the incoming frame is captured.
    await dark.click();
    await expect(thumb).toHaveAttribute('data-instant', '');
    await expect(thumb).toHaveCSS('transition-duration', /^0s, 0s, 0s, /);
    await expect.poll(distanceToSelection).toBeLessThan(1);

    // Reversing immediately must not uncover the previous position and slide back.
    await light.click();
    await expect(light).toBeChecked();
    await expect.poll(distanceToSelection).toBeLessThan(1);
    await expect(thumb).not.toHaveAttribute('data-instant', '');
    await expect(thumb).toHaveCSS('transition-duration', /^0.24s, 0.24s, 0.24s, /);
  });

  test('desktop theme reveal originates at each newly selected button and cuts out rapid reversals', async ({
    page,
  }) => {
    test.skip(compactToolbar(page), 'The compact toolbar has no theme segments.');
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
    await page.goto('/?theme=light&lang=en&fps=0');
    await requireViewTransition(page, 'mask');
    const root = page.locator('html');
    const theme = page.locator('[data-playground-theme-control="segments"]');
    const thumb = theme.locator('.ui-segmented-control__slider');
    const system = theme.getByRole('radio', { name: 'System', exact: true });
    const light = theme.getByRole('radio', { name: 'Light', exact: true });
    const dark = theme.getByRole('radio', { name: 'Dark', exact: true });
    await expect(thumb).toHaveAttribute('data-ready', 'true');

    const centerOf = async (locator: typeof dark) => {
      const box = await locator.boundingBox();
      if (!box) throw new Error('Theme option is not laid out');
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const readRevealCenter = () =>
      root.evaluate((element) => {
        const raw = element.style.getPropertyValue('--neoverse-appearance-reveal-center').trim();
        const [rawX = '', rawY = ''] = raw.split(/\s+/);
        return { x: Number.parseFloat(rawX), y: Number.parseFloat(rawY) };
      });
    const pauseRevealAt = (time: number) =>
      page.waitForFunction((targetTime) => {
        const reveal = document
          .getAnimations()
          .find(
            (entry) => entry instanceof CSSAnimation && entry.animationName === 'nv-theme-reveal',
          );
        if (!reveal) return false;
        reveal.pause();
        reveal.currentTime = targetTime;
        return true;
      }, time);

    // The compositor can finish the reversal before click() returns.
    const observeCutout = () =>
      page.evaluateHandle(() => {
        let painted = false;
        const observer = new MutationObserver((records) => {
          painted ||= records.some((record) =>
            [...record.addedNodes].some(
              (node) =>
                node instanceof HTMLElement &&
                node.matches('[data-neoverse-appearance-mirror="theme-reveal"]'),
            ),
          );
        });
        observer.observe(document.body, { childList: true, subtree: true });
        return () => {
          observer.disconnect();
          return painted;
        };
      });

    // 1. Light -> Dark expands from Dark button's center (not the control's center).
    const darkCenter = await centerOf(dark);
    const lightCenter = await centerOf(light);
    const controlCenter = await centerOf(theme);
    await dark.click();
    await pauseRevealAt(160);
    const darkOrigin = await readRevealCenter();
    expect(Math.abs(darkOrigin.x - darkCenter.x)).toBeLessThan(1);
    expect(Math.abs(darkOrigin.y - darkCenter.y)).toBeLessThan(1);
    expect(Math.abs(darkOrigin.x - controlCenter.x)).toBeGreaterThan(20);

    // 2. Rapid reversal Light -> Dark -> Light mounts the outgoing-palette mirror inside the cutout so neither the old button nor the control shell flashes.
    const firstCutout = await observeCutout();
    await light.click();
    await expect(light).toBeChecked();
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect(root).not.toHaveAttribute('data-neoverse-appearance-cutout');
    await expect(page.locator('[data-neoverse-appearance-mirror]')).toHaveCount(0);
    expect(await firstCutout.evaluate((read) => read())).toBe(true);

    // 3. Dark -> Light expands from Light button's center, then rapid reversal back to Dark cuts out and settles cleanly.
    await dark.click();
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(root).not.toHaveAttribute('data-neoverse-appearance-motion');

    await light.click();
    await pauseRevealAt(160);
    const lightOrigin = await readRevealCenter();
    expect(Math.abs(lightOrigin.x - lightCenter.x)).toBeLessThan(1);
    expect(Math.abs(lightOrigin.y - lightCenter.y)).toBeLessThan(1);

    const secondCutout = await observeCutout();
    await dark.click();
    await expect(dark).toBeChecked();
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(root).not.toHaveAttribute('data-neoverse-appearance-cutout');
    expect(await secondCutout.evaluate((read) => read())).toBe(true);

    // 4. Dark -> System (Light OS) expands from System button's center.
    const systemCenter = await centerOf(system);
    await system.click();
    await pauseRevealAt(160);
    const systemOrigin = await readRevealCenter();
    expect(Math.abs(systemOrigin.x - systemCenter.x)).toBeLessThan(1);
    expect(Math.abs(systemOrigin.y - systemCenter.y)).toBeLessThan(1);
    expect(Math.abs(systemOrigin.x - controlCenter.x)).toBeGreaterThan(20);
    await page.evaluate(() => {
      document
        .getAnimations()
        .find((entry) => entry instanceof CSSAnimation && entry.animationName === 'nv-theme-reveal')
        ?.finish();
    });
    await expect(root).not.toHaveAttribute('data-neoverse-appearance-motion');
  });

  test('the Motion language button slides the toolbar selection during the crossfade', async ({
    page,
  }) => {
    test.skip(compactToolbar(page), 'The compact toolbar has no language thumb.');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=zh&fps=0#foundation-motion-playground');
    await requireViewTransition(page, 'snapshot');
    const selector = '.playground-shell__toolbar [data-variant="language"]';
    const language = page.locator(selector);
    const thumb = language.locator('.ui-segmented-control__slider');
    await expect(thumb).toHaveAttribute('data-ready', 'true');
    const localeButton = page.locator('#foundation-motion-playground [data-motion-locale]');
    await localeButton.scrollIntoViewIfNeeded();
    // A software compositor can finish both animations between two frames.
    // Sample the real transition as soon as the slider commits its new offset.
    const observe = await thumb.evaluateHandle((element, selector) => {
      const control = element.closest(selector);
      if (!control) throw new Error('Missing language control');
      const { x, y, width, height } = control.getBoundingClientRect();
      const center = (node: Element) => {
        const { x, width } = node.getBoundingClientRect();
        return x + width / 2;
      };
      const sample = () => {
        if (document.documentElement.lang !== 'en') return;
        const fade = document
          .getAnimations()
          .some(
            (entry) =>
              entry instanceof CSSAnimation &&
              entry.animationName === 'nv-appearance-fade' &&
              entry.playState === 'running',
          );
        if (!fade) return;
        const slide = element
          .getAnimations()
          .find(
            (entry) => entry instanceof CSSTransition && entry.transitionProperty === 'translate',
          );
        const end = slide?.effect?.getComputedTiming().endTime;
        if (!slide || typeof end !== 'number') return;
        const stops = Array.from(control.querySelectorAll('[role="radio"]'), center);
        const time = slide.currentTime;
        slide.currentTime = end / 2;
        const middle = center(element);
        slide.currentTime = time;
        // The thumb can move in the DOM while the outgoing background covers it.
        const old = getComputedStyle(document.documentElement, '::view-transition-old(root)');
        const sizes = old.maskSize.split(',');
        const visible =
          old.maskComposite.startsWith('subtract') &&
          old.maskPosition.split(',').some((position, i) => {
            const rect = `${position} ${sizes[i]}`.trim().split(/\s+/).map(Number.parseFloat);
            return [x, y, width, height].every((v, j) => Math.abs(v - (rect[j] ?? NaN)) < 1);
          });
        return { middle, left: Math.min(...stops), right: Math.max(...stops), visible };
      };
      let positions: ReturnType<typeof sample>;
      const changes = new MutationObserver(() => {
        positions ??= sample();
      });
      changes.observe(element, { attributes: true, attributeFilter: ['style'] });
      return () => {
        positions ??= sample();
        if (positions) changes.disconnect();
        return positions;
      };
    }, selector);
    const [frame] = await Promise.all([
      page.waitForFunction((read) => read(), observe, { timeout: 8_000 }),
      localeButton.click(),
    ]);
    const positions = await frame.jsonValue();
    if (!positions) throw new Error('The language crossfade did not animate the toolbar thumb');
    expect(positions.visible).toBe(true);
    expect(positions.middle).toBeGreaterThan(positions.left);
    expect(positions.middle).toBeLessThan(positions.right);
    await expect(language.getByRole('radio', { name: 'English' })).toBeChecked();
  });
});
