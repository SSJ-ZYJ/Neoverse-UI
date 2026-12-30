import type { Locator } from '@playwright/test';
import { measureContrast } from '../../support/contrast';
import { colorPixels, expect, sampleControlMotion, test, withPointerDrag } from '../../support/e2e';
import { cornerSupport } from '../../support/material';
import { expectDragAt, expectSelectionRebound } from '../../support/motion';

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
      // The thumb lengthens in flight, but pressing without motion stays uniform.
      expect(frames[0]?.distortion).toBeLessThan(0.01);
      expect(frames[1]?.distortion).toBeGreaterThan(0.05);
      expect(frames[1]?.distortion).toBeLessThan(0.6);
      expect(frames.at(-1)?.distortion).toBeLessThan(0.01);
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
        const initialWidth = await first.evaluate((node) => (node as HTMLElement).offsetWidth);
        await expectDragAt(thumb, () => pointer.move({ x: middle, y }, 3), middle);
        expect(await thumb.evaluate((node) => (node as HTMLElement).offsetWidth)).toBe(
          initialWidth,
        );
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
        await expectSelectionRebound(thumb, pointer.end, 'x', 'translate');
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

    test(`segmented labels yield to centered icons without losing the active radio in ${framework}`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(url);
      const group = page.locator('[data-segmented-example="icon-label"]');
      const radios = group.getByRole('radio');
      const first = radios.first();
      const last = radios.last();
      const labels = group.locator('.ui-segmented-control__label');
      const thumb = group.locator('.ui-segmented-control__slider');
      const width = (size: number) =>
        group.evaluate((node, size) => {
          node.style.inlineSize = `${size}px`;
        }, size);
      const aligned = async (option: Locator) => {
        await expect(option).toBeChecked();
        await expect
          .poll(async () => {
            const [a, b] = await Promise.all([visibleBox(thumb), visibleBox(option)]);
            return Math.max(Math.abs(a.x - b.x), Math.abs(a.width - b.width));
          })
          .toBeLessThan(1);
      };
      await width(216);
      await page.evaluate(() => document.fonts.ready);
      await group.scrollIntoViewIfNeeded();
      await aligned(last);
      const names = await labels.allTextContents();
      expect(names).toHaveLength(2);
      for (const [index, radio] of (await radios.all()).entries()) {
        await expect(labels.nth(index)).toBeVisible();
        const icon = await visibleBox(radio.locator('svg'));
        const text = await visibleBox(labels.nth(index));
        expect(icon.x + icon.width).toBeLessThan(text.x);
      }

      await width(110);
      for (const [index, radio] of (await radios.all()).entries()) {
        await expect(radio).toHaveAccessibleName(names[index] ?? '');
        await expect(labels.nth(index)).toBeHidden();
        const icon = await visibleBox(radio.locator('svg'));
        const box = await visibleBox(radio);
        expect(Math.abs(icon.x + icon.width / 2 - box.x - box.width / 2)).toBeLessThan(1);
      }
      await aligned(last);
      await last.press('ArrowLeft');
      await expect(first).toBeFocused();
      await expect(first).toHaveAttribute('data-segmented-origin', 'light');
      await aligned(first);
      await expect(last).not.toHaveAttribute('data-segmented-origin');
      const center = async (radio: Locator) => {
        const box = await visibleBox(radio);
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      await withPointerDrag(page, hasTouch, async (pointer) => {
        await pointer.start(await center(first));
        await pointer.move(await center(last));
        await expect(first).toBeChecked();
        await pointer.end();
      });
      await expect(last).toHaveAttribute('data-segmented-origin', 'dark');
      await aligned(last);

      await width(216);
      await expect(labels.first()).toBeVisible();
      await group.evaluate((node) => {
        node.ownerDocument.documentElement.style.fontSize = '200%';
      });
      await expect(labels.first()).toBeHidden();
      await expect(labels.last()).toBeHidden();
      await aligned(last);
      const left = await visibleBox(first);
      const right = await visibleBox(last);
      expect(Math.abs(left.width - right.width)).toBeLessThan(1);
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
        await expect(thumb).toHaveCSS('scale', '0.95');
        await expect
          .poll(async () => {
            const [box, button] = await Promise.all([visibleBox(thumb), visibleBox(active)]);
            const ratioX = box.width / original.width;
            const ratioY = box.height / original.height;
            const offsetX = Math.abs(box.x + box.width / 2 - (button.x + button.width / 2));
            const offsetY = Math.abs(box.y + box.height / 2 - (button.y + button.height / 2));
            return (
              Math.abs(ratioX - 0.95) < 0.01 &&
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
        await expect(thumb).toHaveCSS('scale', 'none');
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
      const [well, selection] = await colorPixels(page, [
        pillMetrics.bg,
        pillMetrics.sliderBgColor,
      ]);
      expect(Number(well?.[3]) / 255).toBeCloseTo(0.1, 2);
      expect(Number(selection?.[3]) / 255).toBeCloseTo(0.22, 2);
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
      const { continuous } = await cornerSupport(page);
      expect(roundedMetrics.radius).toBeCloseTo(continuous ? 16 : 12, 0);
      expect(roundedMetrics.sliderRadius).toBeCloseTo(
        roundedMetrics.radius - roundedMetrics.boundary - roundedMetrics.padding,
        2,
      );
      expect(roundedMetrics.optionRadius).toBe(roundedMetrics.sliderRadius);
      expect(roundedMetrics.sliderBoxShadow).toBe(pillMetrics.sliderBoxShadow);

      const activeOption = pill.getByRole('radio', { checked: true });
      const slider = pill.locator('.ui-segmented-control__slider');
      await expect(slider).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
      if (theme === 'light') {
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
});
