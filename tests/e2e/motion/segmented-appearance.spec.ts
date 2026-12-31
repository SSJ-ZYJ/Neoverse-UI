import { expect, test } from '../../support/e2e';
import { requireViewTransition } from '../../support/motion';
import { compactToolbar } from '../../support/playground';

// The outgoing startup shell shares the handoff key, but is not interactive.
const languageControl = '[role="radiogroup"][data-neoverse-layout-handoff="toolbar-language"]';

test.describe('segmented control', () => {
  test('theme icons glide under the running reveal through a live cutout', async ({ page }) => {
    test.skip(compactToolbar(page), 'The compact toolbar has no theme thumb.');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/playground?theme=light&lang=en&fps=0');
    await requireViewTransition(page, 'mask');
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

    // Observe inside the browser: a slide may finish between Playwright calls.
    const overlap = await thumb.evaluateHandle((element) => {
      let concurrent = false;
      const record = (event: Event) => {
        if (!(event instanceof TransitionEvent) || event.propertyName !== 'translate') return;
        const root = document.documentElement;
        const mask = getComputedStyle(root, '::view-transition-old(root)').maskImage;
        if (!mask.includes('url(')) return;
        concurrent ||= document
          .getAnimations()
          .some(
            (animation) =>
              animation instanceof CSSAnimation &&
              animation.animationName === 'nv-theme-reveal' &&
              animation.playState === 'running',
          );
      };
      element.addEventListener('transitionrun', record);
      return () => {
        element.removeEventListener('transitionrun', record);
        return concurrent;
      };
    });
    await dark.press('Space');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect.poll(distanceToSelection).toBeLessThan(1);
    expect(await overlap.evaluate((read) => read())).toBe(true);

    await light.click();
    await expect(light).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect.poll(distanceToSelection).toBeLessThan(1);
  });

  test('theme well blends back before the reveal retracts and can change direction again', async ({
    page,
  }) => {
    test.skip(compactToolbar(page), 'The compact toolbar has no theme segments.');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/playground?theme=light&lang=en&fps=0');
    await requireViewTransition(page, 'mask');
    const theme = page.locator('[data-playground-theme-control="segments"]');
    const dark = theme.getByRole('radio', { name: 'Dark', exact: true });
    const light = theme.getByRole('radio', { name: 'Light', exact: true });
    await dark.press('Space');
    await page.waitForFunction(() => {
      const reveal = document
        .getAnimations()
        .find((a) => a instanceof CSSAnimation && a.animationName === 'nv-theme-reveal');
      if (!reveal) return false;
      reveal.pause();
      reveal.currentTime = 480;
      return true;
    });

    // Hold the page edge in place. The switch must still have its own fade.
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
    const well = theme.locator('.ui-segmented-control__options');
    const opacity = () =>
      well.evaluate((node) => Number(getComputedStyle(node, '::before').opacity));
    await light.press('Space');
    const middle = await well.evaluate((node) => {
      const fade = node
        .getAnimations({ subtree: true })
        .find(
          (a) =>
            a instanceof CSSTransition &&
            a.transitionProperty === 'opacity' &&
            a.effect instanceof KeyframeEffect &&
            a.effect.target === node,
        );
      if (!fade?.effect) throw new Error('Missing local theme fade');
      fade.pause();
      const timing = fade.effect.getComputedTiming();
      const delay = timing.delay ?? 0;
      fade.currentTime = delay / 2;
      const paint = getComputedStyle(node, '::before');
      const initial = Number(paint.opacity);
      fade.currentTime = delay + Number(timing.duration) / 2;
      const well = node.getBoundingClientRect();
      const shell = node.parentElement?.getBoundingClientRect();
      if (!shell) throw new Error('Missing theme control');
      return {
        delay,
        end: timing.endTime,
        initial,
        opacity: Number(paint.opacity),
        top: well.top + Number.parseFloat(paint.top) - shell.top,
        left: well.left + Number.parseFloat(paint.left) - shell.left,
      };
    });
    expect(middle.delay).toBeGreaterThan(240);
    expect(middle.end).toBeCloseTo(480, 0);
    expect(middle.initial).toBe(0);
    expect(middle.opacity).toBeCloseTo(0.5, 1);
    expect(middle.top).toBeLessThan(0);
    expect(middle.left).toBeLessThan(0);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await dark.press('Space');
    await expect.poll(opacity).toBe(0);
    await light.press('Space');
    await expect.poll(opacity).toBe(1);
    await page.clock.runFor(1000);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-appearance-motion');
  });

  test('desktop theme reveal originates at each newly selected button and cuts out rapid reversals', async ({
    page,
  }) => {
    test.skip(compactToolbar(page), 'The compact toolbar has no theme segments.');
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
    await page.goto('/playground?theme=light&lang=en&fps=0');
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

    // 1. Light -> Dark expands from Dark button's center (not the control's center).
    const darkCenter = await centerOf(dark);
    const lightCenter = await centerOf(light);
    const controlCenter = await centerOf(theme);
    // A consumer's named region must stay inside the palette snapshot.
    await theme.evaluate((node) => node.style.setProperty('view-transition-name', 'palette'));
    await dark.click();
    await pauseRevealAt(160);
    await expect(theme).toHaveCSS('view-transition-name', 'none');
    const mask = await root.evaluate(
      (element) => getComputedStyle(element, '::view-transition-old(root)').maskImage,
    );
    expect(mask).toContain('radial-gradient');
    const darkOrigin = await readRevealCenter();
    expect(Math.abs(darkOrigin.x - darkCenter.x)).toBeLessThan(1);
    expect(Math.abs(darkOrigin.y - darkCenter.y)).toBeLessThan(1);
    expect(Math.abs(darkOrigin.x - controlCenter.x)).toBeGreaterThan(20);

    // 2. The same opening exposes the live control in both directions.
    expect(mask).toContain('url(');
    await expect(page.locator('[data-neoverse-appearance-mirror]')).toHaveCount(0);
    await light.click();
    await expect(light).toBeChecked();
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect(root).not.toHaveAttribute('data-neoverse-appearance-cutout');
    await expect(page.locator('[data-neoverse-appearance-mirror]')).toHaveCount(0);
    await expect(theme).toHaveCSS('view-transition-name', 'palette');

    // 3. Dark -> Light expands from Light button's center, then rapid reversal back to Dark cuts out and settles cleanly.
    await dark.click();
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(root).not.toHaveAttribute('data-neoverse-appearance-motion');

    await light.click();
    await pauseRevealAt(160);
    const lightOrigin = await readRevealCenter();
    expect(Math.abs(lightOrigin.x - lightCenter.x)).toBeLessThan(1);
    expect(Math.abs(lightOrigin.y - lightCenter.y)).toBeLessThan(1);

    await expect(root).toHaveAttribute('data-neoverse-appearance-cutout', '');
    await dark.click();
    await expect(dark).toBeChecked();
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(root).not.toHaveAttribute('data-neoverse-appearance-cutout');
    await expect(page.locator('[data-neoverse-appearance-mirror]')).toHaveCount(0);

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

  test('a live language switch isolates outgoing, incoming and retained names', async ({
    page,
  }) => {
    test.skip(compactToolbar(page), 'The compact toolbar has no language thumb.');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/playground?lang=en&fps=0');
    await requireViewTransition(page, 'snapshot');
    const language = page.locator(languageControl);
    const thumb = language.locator('.ui-segmented-control__slider');
    await expect(thumb).toHaveAttribute('data-ready', 'true');
    // A duplicate name in either state would make the browser skip capture.
    await page.addStyleTag({
      content: `
        :root:lang(en) [data-variant="language"] [role="radio"] { view-transition-name: outgoing }
        :root:lang(zh) [data-variant="language"] [role="radio"] { view-transition-name: incoming }
        :root[data-neoverse-appearance-motion]::view-transition-old(root) {
          animation-play-state: paused;
        }`,
    });
    await language.evaluate((node) => node.style.setProperty('view-transition-name', 'toolbar'));
    const radios = language.getByRole('radio');
    await expect(radios.first()).toHaveCSS('view-transition-name', 'outgoing');
    for (const [index, lang] of [
      [1, 'zh-CN'],
      [0, 'en'],
    ] as const) {
      if (index === 1) await radios.nth(index).click();
      else await radios.last().press('ArrowLeft');
      await expect(radios.nth(index)).toBeChecked();
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await page.waitForFunction(() =>
        document
          .getAnimations()
          .some((a) => a instanceof CSSAnimation && a.animationName === 'nv-appearance-fade'),
      );
      await expect
        .poll(() =>
          thumb.evaluate((node) => {
            const button = node
              .closest('[role="radiogroup"]')
              ?.querySelector('[aria-checked="true"]');
            if (!button) throw new Error('Missing language selection');
            const plate = node.getBoundingClientRect();
            const option = button.getBoundingClientRect();
            return Math.abs(plate.x - option.x + (plate.width - option.width) / 2);
          }),
        )
        .toBeLessThan(1);
      await page.evaluate(() => {
        for (const animation of document.getAnimations()) {
          if (
            animation instanceof CSSAnimation &&
            animation.animationName === 'nv-appearance-fade'
          ) {
            animation.finish();
          }
        }
      });
      await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-appearance-motion');
      await expect(language).toHaveCSS('view-transition-name', 'toolbar');
      await expect(radios.first()).toHaveCSS(
        'view-transition-name',
        index ? 'incoming' : 'outgoing',
      );
    }
  });

  test('the Motion language button slides the toolbar selection during the crossfade', async ({
    page,
  }) => {
    test.skip(compactToolbar(page), 'The compact toolbar has no language thumb.');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=zh&fps=0#foundation-motion-playground');
    await requireViewTransition(page, 'snapshot');
    const language = page.locator(languageControl);
    const thumb = language.locator('.ui-segmented-control__slider');
    await expect(thumb).toHaveAttribute('data-ready', 'true');
    const localeButton = page.locator('#foundation-motion-playground [data-motion-locale]');
    await localeButton.scrollIntoViewIfNeeded();
    // WebKit can commit the thumb before the snapshot exists and finish the
    // slide before the next frame. Sample when the native transition is ready
    // as well as when the thumb moves, whichever makes both effects observable.
    const observe = await thumb.evaluateHandle((element, selector) => {
      const control = element.closest(selector);
      if (!control) throw new Error('Missing language control');
      const { x, y, width, height } = control.getBoundingClientRect();
      const center = (node: Element) => {
        const { x, width } = node.getBoundingClientRect();
        return x + width / 2;
      };
      let positions: { middle: number; left: number; right: number; visible: boolean } | undefined;
      const record = () => {
        if (positions || document.documentElement.lang !== 'en') return;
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
        positions = { middle, left: Math.min(...stops), right: Math.max(...stops), visible };
      };
      const changes = new MutationObserver(record);
      changes.observe(element, { attributes: true, attributeFilter: ['style'] });
      const start = document.startViewTransition;
      let captureError: unknown;
      document.startViewTransition = (options) => {
        document.startViewTransition = start;
        const transition = start.call(document, options);
        void transition.ready.then(record).catch((error: unknown) => {
          captureError = error;
        });
        return transition;
      };
      return () => {
        if (captureError) throw captureError;
        record();
        if (positions) changes.disconnect();
        return positions;
      };
    }, languageControl);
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
