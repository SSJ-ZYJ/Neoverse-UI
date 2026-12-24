import type { Locator } from '@playwright/test';
import { measureContrast } from '../../support/contrast';
import { expect, sampleControlMotion, test, withPointerDrag } from '../../support/e2e';
import { requireViewTransition } from '../../support/motion';
import { compactToolbar } from '../../support/playground';

test.describe('segmented control', () => {
  test('segmented control supports keyboard selection and skips disabled values', async ({
    page,
  }) => {
    await page.goto('/react-fixture?theme=light&lang=en&contract-fixtures=1');
    const group = page.locator('[data-react-adapter="UiSegmentedControl"]');
    const radios = group.getByRole('radio');

    await radios.first().focus();
    await radios.first().press('ArrowRight');
    await expect(radios.nth(2)).toBeFocused();
    await expect(radios.nth(2)).toHaveAttribute('aria-checked', 'true');
    await radios.nth(2).press('Home');
    await expect(radios.first()).toHaveAttribute('aria-checked', 'true');
    await radios.first().press('End');
    await expect(radios.nth(2)).toHaveAttribute('aria-checked', 'true');
    await radios.nth(2).press('ArrowRight');
    await expect(radios.first()).toHaveAttribute('aria-checked', 'true');
  });

  test('React segmented control keeps its selection and tab stop after a rejected update', async ({
    page,
  }) => {
    await page.goto('/react-fixture?theme=light&lang=en&contract-fixtures=1');
    const group = page.locator('[data-react-adapter="UiSegmentedControl"]');
    const radios = group.getByRole('radio');

    await page.locator('[data-parity-reject]').click();
    await radios.nth(2).click();
    await expect(radios.first()).toHaveAttribute('aria-checked', 'true');
    await expect(radios.nth(2)).toHaveAttribute('aria-checked', 'false');
    await expect(radios.nth(2)).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(radios.first()).toHaveAttribute('tabindex', '0');
    await expect(radios.nth(2)).toHaveAttribute('tabindex', '-1');

    await page.locator('[data-parity-disabled]').click();
    for (const radio of await radios.all()) await expect(radio).toBeDisabled();
    await page.locator('[data-parity-disabled]').click();
    await page.locator('[data-parity-options]').click();
    await expect(
      page.locator('[data-parity-uncontrolled]').getByRole('radio', { checked: true }),
    ).toHaveText('C');
  });

  test('Vue segmented control selects with pointer and keyboard and returns focus to the selection', async ({
    page,
  }) => {
    await page.goto('/frame?theme=light&lang=en#controls');
    const group = page.locator('#controls-segmented-control .ui-segmented-control').first();
    const radios = group.getByRole('radio');

    await expect(radios.first()).toHaveAttribute('aria-checked', 'true');
    await expect(radios.nth(1)).toBeDisabled();
    await radios.nth(2).click();
    await expect(radios.nth(2)).toHaveAttribute('aria-checked', 'true');
    await expect(radios.first()).toHaveAttribute('aria-checked', 'false');
    await expect(radios.nth(2)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(radios.nth(2)).toHaveAttribute('tabindex', '0');
    await expect(radios.first()).toHaveAttribute('tabindex', '-1');
    await page.keyboard.press('Shift+Tab');
    await expect(radios.nth(2)).toBeFocused();

    await radios.nth(2).press('ArrowRight');
    await expect(radios.first()).toBeFocused();
    await expect(radios.first()).toHaveAttribute('aria-checked', 'true');
  });

  const visibleBox = async (locator: Locator) => {
    const box = await locator.boundingBox();
    if (!box) throw new Error(`No visible box for ${locator}`);
    return box;
  };

  for (const framework of ['Vue', 'React'] as const) {
    const url =
      framework === 'Vue'
        ? '/frame?theme=light&lang=en#controls'
        : '/react-fixture?theme=light&lang=en&contract-fixtures=1';
    const selector =
      framework === 'Vue'
        ? '#controls-segmented-control [data-contract-state="default"] .ui-segmented-control'
        : '[data-react-adapter="UiSegmentedControl"]';

    test(`segmented control previews a held choice without committing canceled input in ${framework}`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(url);
      const group = page.locator(selector);
      const first = group.getByRole('radio').first();
      const last = group.getByRole('radio').last();
      const thumb = group.locator('.ui-segmented-control__slider');
      const touch = testInfo.project.use.hasTouch ? await page.context().newCDPSession(page) : null;
      await page.evaluate(() => document.fonts.ready);
      await last.scrollIntoViewIfNeeded();
      await expect(thumb).toHaveAttribute('data-ready', 'true');
      const destination = await visibleBox(last);
      const center = destination.x + destination.width / 2;
      const distanceTo = async (option: Locator) => {
        const plate = await visibleBox(thumb);
        const button = await visibleBox(option);
        return Math.abs(plate.x + plate.width / 2 - button.x - button.width / 2);
      };

      const press = async () => {
        if (touch) {
          await touch.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [{ x: center, y: destination.y + destination.height / 2 }],
          });
        } else {
          await last.hover();
          await page.mouse.down();
        }
      };
      const frames = await sampleControlMotion(thumb, press, 'translate');
      for (const frame of frames) expect(frame.distortion).toBeLessThan(0.01);
      await expect.poll(() => distanceTo(last)).toBeLessThan(2);
      await expect
        .poll(async () => {
          const box = await visibleBox(thumb);
          return Math.abs(box.width / destination.width - box.height / destination.height);
        })
        .toBeLessThan(0.02);
      await expect(last).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect
        .poll(() => thumb.evaluate((node) => getComputedStyle(node, '::after').backgroundColor))
        .not.toBe('rgba(0, 0, 0, 0)');
      await expect(first).toBeChecked();
      await expect(last).not.toBeChecked();
      if (touch) {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
        await touch.detach();
      } else {
        await page.mouse.move(center, destination.y + destination.height + 18);
        await page.mouse.up();
      }
      await expect.poll(() => distanceTo(first)).toBeLessThan(2);
      await expect(first).toBeChecked();

      if (testInfo.project.use.hasTouch) await last.tap();
      else await last.click();
      await expect(last).toBeChecked();
      await expect.poll(() => distanceTo(last)).toBeLessThan(2);
      await expect
        .poll(async () => Math.abs((await visibleBox(thumb)).width - destination.width))
        .toBeLessThan(1);

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(thumb).toHaveCSS('transition-duration', '0s');
      await last.press('Home');
      await expect(first).toBeChecked();
      await expect.poll(() => distanceTo(first)).toBeLessThan(2);
    });

    test(`segmented control follows a horizontal drag and commits only on release in ${framework}`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(url);
      const group = page.locator(selector);
      const radios = group.getByRole('radio');
      const first = radios.first();
      const disabled = radios.nth(1);
      const last = radios.last();
      const thumb = group.locator('.ui-segmented-control__slider');
      await page.evaluate(() => document.fonts.ready);
      await last.scrollIntoViewIfNeeded();
      await expect(thumb).toHaveAttribute('data-ready', 'true');

      const start = await visibleBox(first);
      const end = await visibleBox(last);
      if (hasTouch) {
        const box = await visibleBox(disabled);
        await page.touchscreen.tap(box.x + box.width - 2, box.y + box.height / 2);
        await expect(first).toBeChecked();
      }
      const x0 = start.x + start.width / 2;
      const x1 = end.x + end.width / 2;
      const y = start.y + start.height / 2;
      const middle = (x0 + x1) / 2;
      const nearLast = x0 * 0.2 + x1 * 0.8;
      const distanceFrom = async (x: number) => {
        const box = await visibleBox(thumb);
        return Math.abs(box.x + box.width / 2 - x);
      };
      const centerOf = async (option: Locator) => {
        const box = await visibleBox(option);
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };

      await withPointerDrag(page, hasTouch, async (pointer) => {
        await pointer.start({ x: x0, y });
        await pointer.move({ x: middle, y }, 3);
        await expect.poll(() => distanceFrom(middle)).toBeLessThan(2);
        await expect(first).toBeChecked();
        await expect(disabled).not.toBeChecked();
        await pointer.move({ x: x1 + 16, y });
        await expect.poll(() => distanceFrom(x1)).toBeLessThan(2);
        if (!hasTouch) await pointer.move({ x: nearLast, y: y + start.height + 18 });
        await pointer.end(hasTouch);
        await expect.poll(() => distanceFrom(x0)).toBeLessThan(2);
        await expect(first).toBeChecked();

        await pointer.start({ x: x0, y });
        await pointer.move({ x: nearLast, y }, 3);
        await expect.poll(() => distanceFrom(nearLast)).toBeLessThan(2);
        await expect(first).toBeChecked();
        await pointer.end();
        await expect(last).toBeChecked();
        await expect.poll(async () => distanceFrom((await centerOf(last)).x)).toBeLessThan(2);

        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(last).toBeFocused();
        await expect(last).toHaveCSS('outline-style', 'none');
        const selected = await centerOf(last);
        const target = await centerOf(first);
        const rest = await thumb.evaluate((node) => getComputedStyle(node).backgroundColor);
        await pointer.start(selected);
        await expect(thumb).not.toHaveCSS('background-color', rest);
        await expect(thumb).toHaveCSS('scale', 'none');
        await expect(thumb).toHaveCSS('transition-duration', '0s');
        await pointer.move({ x: target.x, y: selected.y }, 4);
        await expect.poll(() => distanceFrom(target.x)).toBeLessThan(2);
        await expect(last).toBeChecked();
        await pointer.end();
        await expect(first).toBeChecked();
        await expect.poll(async () => distanceFrom((await centerOf(first)).x)).toBeLessThan(2);

        if (hasTouch) {
          // The coarse-pointer hit area extends above the painted button.
          const edge = (await visibleBox(first)).y - 2;
          await pointer.start({ x: target.x, y: edge });
          await pointer.move({ x: selected.x, y: edge });
          await expect.poll(() => distanceFrom(selected.x)).toBeLessThan(2);
          await pointer.end();
          await expect(last).toBeChecked();

          await pointer.start(selected);
          await pointer.move(target);
          await pointer.move({ x: target.x, y: edge - 16 });
          await pointer.end();
          await expect.poll(() => distanceFrom(selected.x)).toBeLessThan(2);
          await expect(last).toBeChecked();
        }
      });
    });

    test(`segmented control presents named theme icons and equal-width language labels in ${framework}`, async ({
      page,
    }) => {
      await page.goto(url);
      const scope = page.locator(
        framework === 'Vue' ? '#controls-segmented-control' : '[data-react-parity-fixture]',
      );
      const icons =
        framework === 'Vue'
          ? scope.locator('[data-segmented-example="icon"]')
          : page.locator('[data-react-theme-control]');
      const system = icons.getByRole('radio', { name: 'System' });
      const light = icons.getByRole('radio', { name: 'Light' });
      const dark = icons.getByRole('radio', { name: 'Dark' });
      await expect(system.locator('svg')).toBeVisible();
      await expect(light.locator('svg')).toBeVisible();
      await expect(dark.locator('svg')).toBeVisible();
      await expect(dark).toHaveText('');
      await light.press('ArrowRight');
      await expect(dark).toBeFocused();
      await expect(dark).toBeChecked();
      await dark.press('ArrowRight');
      await expect(system).toBeChecked();

      const languages = scope.locator('[data-segmented-example="language"]');
      for (const well of [icons, languages]) {
        const thumb = well.locator('.ui-segmented-control__slider');
        await expect(well).toHaveCSS('border-top-left-radius', '9999px');
        await expect(thumb).toHaveCSS('border-top-left-radius', '9999px');
        await expect(thumb.locator('..')).toHaveCSS('overflow-x', 'hidden');
      }
      const english = languages.getByRole('radio', { name: 'English' });
      const chinese = languages.getByRole('radio', { name: '中文' });
      await expect(english).toHaveText('EN');
      const englishBox = await visibleBox(english);
      const chineseBox = await visibleBox(chinese);
      expect(englishBox.width).toBeCloseTo(chineseBox.width);
      await chinese.click();
      await expect(chinese).toBeChecked();
    });

    test(`segmented thumbs keep their proportions and center on press in ${framework}`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(url);
      const icons = page.locator(
        framework === 'Vue'
          ? '#controls-segmented-control [data-segmented-example="icon"]'
          : '[data-react-theme-control]',
      );
      const rounded = page.locator(
        framework === 'Vue'
          ? '#controls-segmented-control .ui-segmented-control--rounded'
          : '[data-parity-uncontrolled]',
      );
      const touch = testInfo.project.use.hasTouch ? await page.context().newCDPSession(page) : null;

      const verifyUniformPress = async (well: Locator) => {
        const active = well.getByRole('radio', { checked: true });
        const thumb = well.locator('.ui-segmented-control__slider');
        await page.evaluate(() => document.fonts.ready);
        await active.scrollIntoViewIfNeeded();
        await expect(thumb).toHaveAttribute('data-ready', 'true');
        const original = await visibleBox(thumb);
        const target = await visibleBox(active);
        const cx = target.x + target.width / 2;
        const cy = target.y + target.height / 2;

        if (touch) {
          await touch.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [{ x: cx, y: cy }],
          });
        } else {
          await active.hover();
          await page.mouse.down();
        }
        await expect(thumb).toHaveAttribute('data-pressed', '');
        await expect
          .poll(async () => {
            const [box, button] = await Promise.all([visibleBox(thumb), visibleBox(active)]);
            const ratioX = box.width / original.width;
            const ratioY = box.height / original.height;
            const offsetX = Math.abs(box.x + box.width / 2 - (button.x + button.width / 2));
            const offsetY = Math.abs(box.y + box.height / 2 - (button.y + button.height / 2));
            return (
              ratioX < 1 &&
              ratioX > 0.94 &&
              Math.abs(ratioX - ratioY) < 0.02 &&
              offsetX < 1 &&
              offsetY < 1
            );
          })
          .toBe(true);

        if (touch) {
          await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else {
          await page.mouse.up();
        }
      };

      await verifyUniformPress(page.locator(selector));
      await verifyUniformPress(icons);
      await verifyUniformPress(rounded);
      await touch?.detach();
    });
  }

  for (const theme of ['light', 'dark'] as const) {
    test(`segmented control keyboard focus keeps the primary focus ring in ${theme}`, async ({
      page,
    }) => {
      await page.goto(`/frame?theme=${theme}&lang=en#controls-segmented-control`, {
        waitUntil: 'domcontentloaded',
      });
      const group = page.locator('#controls-segmented-control .ui-segmented-control').first();
      const selected = group.getByRole('radio', { checked: true }).first();
      await selected.focus();

      const { outlineColor, expected } = await selected.evaluate((element) => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--neoverse-color-focus-ring)';
        document.body.append(probe);
        const expected = getComputedStyle(probe).color;
        probe.remove();
        return { outlineColor: getComputedStyle(element).outlineColor, expected };
      });
      expect(outlineColor).toBe(expected);
    });

    test(`segmented control preserves the Aurora Glass well and pill/rounded geometry in ${theme}`, async ({
      page,
      browserName,
    }, testInfo) => {
      await page.goto(`/frame?theme=${theme}&lang=en#controls`, {
        waitUntil: 'domcontentloaded',
      });
      const gallery = page.locator('#controls');
      const pill = gallery
        .locator('[role="radiogroup"][data-shape="pill"][data-surface="auto"]')
        .first();
      const rounded = gallery
        .locator('[role="radiogroup"][data-shape="rounded"][data-surface="auto"]')
        .first();
      await expect(pill).toBeVisible();
      await expect(rounded).toBeVisible();

      const pillMetrics = await pill.evaluate((element) => {
        const style = getComputedStyle(element);
        const slider = element.querySelector<HTMLElement>('.ui-segmented-control__slider');
        const option = element.querySelector<HTMLElement>('.ui-segmented-control__option');
        const sliderStyle = slider ? getComputedStyle(slider) : null;
        return {
          radius: Number.parseFloat(style.borderTopLeftRadius),
          bg: style.backgroundColor,
          backdrop: style.backdropFilter,
          optionRadius: option
            ? Number.parseFloat(getComputedStyle(option).borderTopLeftRadius)
            : 0,
          sliderRadius: sliderStyle ? Number.parseFloat(sliderStyle.borderTopLeftRadius) : 0,
          sliderBgColor: sliderStyle?.backgroundColor ?? '',
          sliderBgImage: sliderStyle?.backgroundImage ?? '',
          sliderBgOrigin: sliderStyle?.backgroundOrigin ?? '',
          sliderBgRepeat: sliderStyle?.backgroundRepeat ?? '',
          sliderBackdrop: sliderStyle?.backdropFilter ?? '',
          sliderBoxShadow: sliderStyle?.boxShadow ?? '',
        };
      });
      expect(pillMetrics.radius).toBeGreaterThanOrEqual(999);
      expect(pillMetrics.optionRadius).toBeGreaterThanOrEqual(999);
      expect(pillMetrics.sliderRadius).toBeGreaterThanOrEqual(999);
      expect(pillMetrics.bg).toContain('/ 0.15');
      expect(pillMetrics.backdrop).toContain('blur(12px)');
      expect(pillMetrics.sliderBackdrop).toContain('blur(12px)');
      expect(pillMetrics.sliderBackdrop).toContain('saturate(1.32)');
      expect(pillMetrics.sliderBgColor).not.toBe('rgb(255, 255, 255)');
      expect(pillMetrics.sliderBgImage).toContain('linear-gradient');
      expect(pillMetrics.sliderBgOrigin).toContain('border-box');
      expect(pillMetrics.sliderBgRepeat).toContain('no-repeat');
      if (theme === 'dark') expect(pillMetrics.sliderBoxShadow).toContain('inset');
      else expect(pillMetrics.sliderBoxShadow).toBe('none');

      const roundedMetrics = await rounded.evaluate((element) => {
        const style = getComputedStyle(element);
        const slider = element.querySelector<HTMLElement>('.ui-segmented-control__slider');
        const option = element.querySelector<HTMLElement>('.ui-segmented-control__option');
        const sliderStyle = slider ? getComputedStyle(slider) : null;
        return {
          radius: Number.parseFloat(style.borderTopLeftRadius),
          boundary: Number.parseFloat(style.borderTopWidth),
          padding: Number.parseFloat(style.paddingTop),
          optionRadius: option
            ? Number.parseFloat(getComputedStyle(option).borderTopLeftRadius)
            : 0,
          sliderRadius: sliderStyle ? Number.parseFloat(sliderStyle.borderTopLeftRadius) : 0,
          sliderBoxShadow: sliderStyle?.boxShadow ?? '',
        };
      });
      expect(roundedMetrics.radius).toBeCloseTo(12, 0);
      expect(roundedMetrics.sliderRadius).toBeCloseTo(
        roundedMetrics.radius - roundedMetrics.boundary - roundedMetrics.padding,
        2,
      );
      expect(roundedMetrics.optionRadius).toBe(roundedMetrics.sliderRadius);
      expect(roundedMetrics.sliderBoxShadow).toBe(pillMetrics.sliderBoxShadow);

      const activeOption = pill.getByRole('radio', { checked: true });
      const slider = pill.locator('.ui-segmented-control__slider');
      if (theme === 'light') {
        await expect(slider).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
        await pill.evaluate((el) =>
          el.style.setProperty('--neoverse-control-segmented-active-border', 'red'),
        );
        await expect(slider).toHaveCSS('border-top-color', 'rgb(255, 0, 0)');
      } else {
        await pill.evaluate((element) => {
          if (!element.parentElement) throw new Error('Missing segmented control backdrop');
          element.parentElement.style.backgroundColor = 'white';
          element.setAttribute('data-contrast-segmented', '');
        });
        const [sample] = await page.evaluate(measureContrast, [
          {
            text: '[data-contrast-segmented] [aria-checked="true"]',
            plate: '[data-contrast-segmented] .ui-segmented-control__slider',
          },
        ]);
        expect(sample?.ratio).toBeGreaterThanOrEqual(4.5);
      }

      if (!testInfo.project.use.hasTouch) {
        await activeOption.hover();
        await expect(slider).not.toHaveCSS('background-color', pillMetrics.sliderBgColor);
        if (theme === 'dark') {
          await expect(slider).toHaveCSS('background-image', pillMetrics.sliderBgImage);
        }
      }

      if (theme === 'dark' && browserName === 'chromium') {
        const client = await page.context().newCDPSession(page);
        await client.send('Emulation.setEmulatedMedia', {
          features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
        });
        await expect(slider).toHaveCSS('backdrop-filter', 'none');
        await expect(slider).toHaveCSS('background-color', /^(?:rgb\(|color\(srgb )[^/)]*\)$/);
      }
    });
  }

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
