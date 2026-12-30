import { expect, sampleControlMotion, test, withPointerDrag } from '../../support/e2e';
import { expectDragAt, expectSelectionRebound } from '../../support/motion';

test.describe('tabs', () => {
  test('compact tabs fit their labels in auto grid columns and centered flex rows', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/frame?theme=light&material=solid&lang=en#data-display');
    await page.evaluate(() => document.fonts.ready);
    for (const variant of ['standard', 'pill']) {
      const sample = page.locator(`[data-tabs-sample="${variant}"]`);
      const sizes = await sample.evaluate((tabs) => {
        const host = document.createElement('div');
        host.style.cssText = 'position:fixed;inset:0 auto auto 0;width:32rem';
        const clone = tabs.cloneNode(true) as HTMLElement;
        host.append(clone);
        document.body.append(host);
        const list = clone.querySelector<HTMLElement>('[role="tablist"]');
        if (!list) throw new Error('Missing tab list');
        const rows = ['grid', 'flex'].map((display) => {
          host.style.display = display;
          host.style.gridTemplateColumns = 'auto 1fr';
          host.style.justifyContent = 'center';
          return {
            display,
            width: list.clientWidth,
            overflow: list.scrollWidth - list.clientWidth,
            spare: host.clientWidth - clone.offsetWidth,
          };
        });
        host.remove();
        return rows;
      });
      for (const row of sizes) {
        const context = `${variant} in ${row.display}`;
        expect(row.width, context).toBeGreaterThan(0);
        expect(row.overflow, context).toBeLessThanOrEqual(1);
        expect(row.spare, context).toBeGreaterThan(0);
      }
    }
  });

  for (const adapter of ['Vue', 'React'] as const) {
    for (const locale of ['en', 'zh']) {
      test(`${adapter}: ${locale} activity filters fit a narrow row and name external results`, async ({
        page,
        hasTouch,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(
          adapter === 'Vue'
            ? `/frame?theme=light&material=solid&lang=${locale}#data-display`
            : `/react-fixture?material=solid&lang=${locale}`,
        );
        const sample = page.locator('[data-contract-activity-tabs]');
        const list = sample.getByRole('tablist');
        const tabs = list.getByRole('tab');
        const panel = sample.getByRole('tabpanel');
        const marker = list.locator('.ui-tabs__indicator');
        await expect(marker).toHaveAttribute('data-ready', 'true');
        await expect(tabs).toHaveCount(4);
        await expect(panel).toHaveCount(1);
        await expect(sample.locator('.ui-tabs').getByRole('tabpanel')).toHaveCount(0);
        await page.evaluate(() => document.fonts.ready);
        // Reproduce the activity page's two 16px gutters, not the gallery's nested padding.
        await sample.evaluate((element) => {
          element.style.maxWidth = 'none';
          element.style.width = 'calc(100vw - 32px)';
          element.style.justifySelf = 'center';
        });
        const assertSelected = async (index: number) => {
          const tab = tabs.nth(index);
          await expect(tab).toHaveAttribute('aria-selected', 'true');
          await expect(panel).toHaveAccessibleName(await tab.innerText());
          await expect(tab).toHaveAttribute(
            'aria-controls',
            await panel.evaluate((node) => node.id),
          );
          await expect
            .poll(async () => {
              const [button, plate] = await Promise.all([tab.boundingBox(), marker.boundingBox()]);
              if (!button || !plate) return Infinity;
              return Math.max(Math.abs(button.x - plate.x), Math.abs(button.width - plate.width));
            })
            .toBeLessThanOrEqual(1);
        };
        await assertSelected(0);
        const overflow = () => list.evaluate((node) => node.scrollWidth - node.clientWidth);
        for (const [width, scale] of [
          [320, 1],
          [375, 1],
          [390, 1],
          [390, 1.2],
        ] as const) {
          await page.setViewportSize({ width, height: 844 });
          await sample.evaluate((node, size) => {
            node.style.setProperty('--neoverse-tabs-tab-font-size', `${size * 0.875}rem`);
          }, scale);
          await list.scrollIntoViewIfNeeded();
          const row = await list.boundingBox();
          if (!row) throw new Error('Missing activity tab row');
          expect(row.width).toBeCloseTo(width - 32, 0);
          await expect.poll(overflow).toBe(0);
          await expect(tabs.last()).toBeInViewport({ ratio: 1 });
          if (hasTouch) {
            for (const edge of ['left', 'right']) {
              for (const index of [1, 2, 3, 0]) {
                const box = await tabs.nth(index).boundingBox();
                if (!box) throw new Error('Missing filter');
                const x = box.x + (edge === 'left' ? 2 : box.width - 2);
                await page.touchscreen.tap(x, box.y + box.height / 2);
                await assertSelected(index);
              }
            }
          } else {
            await tabs.first().press('End');
            await assertSelected(3);
            await tabs.last().press('Home');
            await assertSelected(0);
          }
          expect((await list.boundingBox())?.width).toBe(row.width);
          expect(await overflow()).toBe(0);
        }

        await sample.evaluate((node) => {
          node.style.setProperty('--neoverse-tabs-tab-font-size', '2.25rem');
        });
        await expect.poll(overflow).toBeGreaterThan(0);
        await tabs.first().focus();
        const scroll = await page.evaluate(() => window.scrollY);
        await page.keyboard.press('End');
        await assertSelected(3);
        await expect(tabs.last()).toBeFocused();
        await expect(tabs.last()).toHaveCSS('outline-style', 'solid');
        await expect(tabs.last()).toBeInViewport({ ratio: 0.99 });
        expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
      });
    }

    test(`${adapter}: dark Glass pill tabs share the segmented selection plate and keep keyboard focus visible`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      await page.goto(
        adapter === 'Vue'
          ? '/frame?theme=dark&material=glass&lang=en#data-display'
          : '/react-fixture?theme=dark&material=glass&lang=en',
      );
      const list = page.locator('[data-tabs-sample="pill"]').getByRole('tablist');
      const indicator = list.locator('.ui-tabs__indicator');
      const selected = list.getByRole('tab', { selected: true });
      await expect(indicator).toHaveAttribute('data-ready', 'true');

      for (const theme of ['dark', 'system']) {
        await page
          .locator('html')
          .evaluate((root, value) => root.setAttribute('data-theme', value), theme);
        await expect(list).toHaveCSS('color-scheme', 'dark');
        await expect(indicator).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
        await expect(indicator).toHaveCSS('box-shadow', /inset/);
        await expect(indicator).toHaveCSS('background-image', /gradient/);
        await expect(indicator).toHaveCSS('backdrop-filter', /blur\(12px\).*brightness\(0\.34\)/);
        if (adapter === 'React') {
          const segmentedSlider = page.locator('.ui-segmented-control__slider').first();
          const platePaint = await segmentedSlider.evaluate((element) => {
            const style = getComputedStyle(element);
            return {
              backgroundColor: style.backgroundColor,
              backgroundImage: style.backgroundImage,
              backdropFilter: style.backdropFilter,
              boxShadow: style.boxShadow,
              borderTopColor: style.borderTopColor,
            };
          });
          for (const [property, value] of Object.entries(platePaint)) {
            await expect(indicator).toHaveCSS(
              property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
              value,
            );
          }
        }
      }

      await selected.focus();
      await expect(selected).toHaveCSS('outline-style', 'solid');

      await page.emulateMedia({ forcedColors: 'active' });
      await expect(indicator).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    });

    test(`${adapter}: panels update immediately and keyboard focus stays in view`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(
        adapter === 'Vue'
          ? '/frame?theme=dark&lang=en#data-display'
          : '/react-fixture?theme=dark&lang=en',
      );
      const root = page.locator('[data-tabs-sample="standard"]').first();
      const list = root.getByRole('tablist');
      const tabs = list.getByRole('tab');
      const last = tabs.last();
      const indicator = list.locator('.ui-tabs__indicator');
      // The webfont can resize the first tab and start a separate layout transition.
      await last.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await last.scrollIntoViewIfNeeded();
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      await indicator.evaluate((node) =>
        Promise.allSettled(node.getAnimations().map((motion) => motion.finished)),
      );

      await page.addStyleTag({
        content:
          '[data-tabs-sample="standard"]:has([role="tab"]:last-child[aria-selected="true"]) [role="tabpanel"] { min-height: 15rem; }',
      });
      const flight = await sampleControlMotion(
        indicator,
        () => last.click(),
        'translate',
        [0, 0.05, 0.1, 0.15, 0.25, 1],
      );
      // A narrower destination must not pinch the plate before its leading edge extends.
      const [initial, , , , extended, settled] = flight;
      if (!initial || !extended || !settled) throw new Error('Missing tab flight');
      expect(settled.width).toBeLessThan(initial.width);
      expect(extended.width).toBeGreaterThan(initial.width);
      for (const frame of flight.slice(1, 4)) {
        expect(frame.width).toBeGreaterThan(initial.width - 0.5);
      }
      await expect(last).toHaveAttribute('aria-selected', 'true');
      const panelPaint = await root.getByRole('tabpanel').evaluate((node) => {
        const child = node.firstElementChild;
        return {
          childAnimation: child ? getComputedStyle(child).animationName : 'none',
          panelOpacity: getComputedStyle(node).opacity,
        };
      });
      expect(panelPaint).toEqual({ childAnimation: 'none', panelOpacity: '1' });
      const gap = await root.evaluate((element) => {
        const panel = element.querySelector('[role="tabpanel"]');
        if (!panel) throw new Error('Missing panel');
        return element.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom;
      });
      expect(Math.abs(gap)).toBeLessThan(1);
      await list.evaluate((element) => {
        element.style.width = '12rem';
      });
      await tabs.first().click();
      await list.evaluate((element) => {
        element.scrollLeft = 0;
      });
      await tabs.first().focus();
      await list.evaluate(async (element) => {
        // Finish the fixture's preceding layout transitions before sampling scroll.
        const pending = document.getAnimations().filter((animation) => {
          const effect = animation.effect;
          return (
            effect instanceof KeyframeEffect && effect.getKeyframes().some((key) => key.height)
          );
        });
        await Promise.allSettled(pending.map((animation) => animation.finished));
        element.scrollIntoView({ block: 'center', behavior: 'instant' });
      });
      const scrollY = await page.evaluate(() => window.scrollY);
      await page.keyboard.press('ArrowLeft');
      await expect(last).toBeFocused();
      await expect(last).toHaveAttribute('aria-selected', 'true');
      await expect(last).toBeInViewport({ ratio: 0.95 });
      expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
    });

    test(`${adapter}: underline presses thicken only the marker and respect disabled edges`, async ({
      page,
      hasTouch,
    }) => {
      await page.goto(
        adapter === 'Vue'
          ? '/frame?theme=dark&lang=en#data-display'
          : '/react-fixture?theme=dark&lang=en',
      );
      const list = page.locator('[data-tabs-sample="underline"]').getByRole('tablist');
      const marker = list.locator('.ui-tabs__indicator');
      const selected = list.getByRole('tab').first();
      await selected.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.fonts.ready);
      await expect(marker).toHaveAttribute('data-ready', 'true');
      await expect.poll(() => list.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      const edgeGap = (edge: 'left' | 'right') =>
        marker.evaluate((node, side) => {
          const track = node.parentElement;
          if (!track) throw new Error('Missing tab list');
          return Math.abs(node.getBoundingClientRect()[side] - track.getBoundingClientRect()[side]);
        }, edge);
      await expect.poll(() => edgeGap('left')).toBeLessThan(1);
      const thickness = () => marker.evaluate((node) => node.getBoundingClientRect().height);
      const rest = await thickness();
      await withPointerDrag(page, hasTouch, async (pointer) => {
        const box = await selected.boundingBox();
        if (!box) throw new Error('The selected tab must be visible');
        await pointer.start({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
        await expect.poll(thickness).toBeGreaterThan(rest);
        await expect(marker).toHaveCSS('scale', 'none');
        await expect(selected).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await pointer.end();
        await expect.poll(thickness).toBe(rest);
        if (hasTouch) {
          const disabled = await list.getByRole('tab').nth(1).boundingBox();
          if (!disabled) throw new Error('The disabled tab must be visible');
          for (const x of [disabled.x + 2, disabled.x + disabled.width - 2]) {
            await page.touchscreen.tap(x, disabled.y + disabled.height / 2);
            await expect(selected).toHaveAttribute('aria-selected', 'true');
          }
        }
      });
      await selected.press('End');
      await expect.poll(() => edgeGap('right')).toBeLessThan(1);
    });

    test(`${adapter}: tabs follow a horizontal drag and snap to the nearest tab on release`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(
        adapter === 'Vue'
          ? '/frame?theme=light&lang=en#data-display'
          : '/react-fixture?theme=light&lang=en',
      );
      const tabs = page.locator(
        adapter === 'Vue'
          ? '#data-display [data-tabs-sample="standard"]'
          : '[data-tabs-sample="standard"]',
      );
      const list = tabs.getByRole('tablist');
      const indicator = list.locator('.ui-tabs__indicator');
      const first = list.getByRole('tab').first();
      const last = list.getByRole('tab').last();
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      await page.evaluate(() => document.fonts.ready);
      await last.scrollIntoViewIfNeeded();

      const centerOf = async (locator: typeof first) => {
        const box = await locator.boundingBox();
        if (!box) throw new Error('The tab must be visible');
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      const distanceFrom = async (x: number) => {
        const box = await indicator.boundingBox();
        if (!box) throw new Error('The tab indicator must be visible');
        return Math.abs(box.x + box.width / 2 - x);
      };
      const start = await centerOf(first);
      const end = await centerOf(last);
      const middle = start.x + (end.x - start.x) / 2;
      await expect.poll(() => distanceFrom(start.x)).toBeLessThan(1.5);

      const rest = await indicator.evaluate((node) => getComputedStyle(node).backgroundColor);
      await withPointerDrag(page, hasTouch, async (pointer) => {
        await pointer.start(start);
        await expect(indicator).not.toHaveCSS('background-color', rest);
        const size = (element: typeof indicator) =>
          element.evaluate((node) => ({
            layout: (node as HTMLElement).offsetWidth,
            painted: node.getBoundingClientRect().width,
          }));
        const initial = await size(first);
        await expectDragAt(indicator, () => pointer.move({ x: middle, y: start.y }, 4), middle);
        const halfway = await size(indicator);
        const nearLast = start.x + (end.x - start.x) * 0.8;
        await expectDragAt(indicator, () => pointer.move({ x: nearLast, y: start.y }, 3), nearLast);
        const held = await size(indicator);
        // The plate still interpolates unequal labels without resizing its layout box.
        expect(held.layout).toBe(initial.layout);
        expect(halfway.layout).toBe(initial.layout);
        const lastWidth = await last.evaluate((node) => node.getBoundingClientRect().width);
        await expect(indicator).toHaveCSS('scale', '0.95');
        const interpolated = (initial.painted * 0.2 + lastWidth * 0.8) * 0.95;
        expect(held.painted).toBeLessThan(interpolated * 1.2 + 1);
        await expect
          .poll(async () => Math.abs((await size(indicator)).painted - interpolated))
          .toBeLessThan(1.5);
        await expect.poll(() => distanceFrom(nearLast)).toBeLessThan(1.5);
        await expect(indicator).not.toHaveCSS('background-color', rest);
        await expect(first).toHaveAttribute('aria-selected', 'true');
        await expectSelectionRebound(indicator, pointer.end, 'x', 'translate');
        await expect(last).toHaveAttribute('aria-selected', 'true');
        await expect(first).not.toHaveAttribute('aria-selected', 'true');
        await expect.poll(() => distanceFrom(end.x)).toBeLessThan(1.5);
        await expect(tabs.getByRole('tabpanel')).toHaveText(/activity/);
        await expect(last).toBeFocused();
        await expect(last).toHaveCSS('outline-style', 'none');

        const listBox = await list.boundingBox();
        if (!listBox) throw new Error('The tab list must be visible');
        // Starting on an inactive tab must not leave a second pressed plate behind.
        await pointer.start(start);
        await expect(first).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await pointer.move({ x: nearLast, y: start.y }, 4);
        await expect.poll(() => distanceFrom(nearLast)).toBeLessThan(1.5);
        await expect(first).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(indicator).not.toHaveCSS('background-color', rest);
        await pointer.end();
        await expect.poll(() => distanceFrom(end.x)).toBeLessThan(1.5);

        await pointer.start(end);
        await pointer.move({ x: start.x, y: end.y }, 4);
        await expect.poll(() => distanceFrom(start.x)).toBeLessThan(1.5);
        await pointer.move({ x: start.x, y: listBox.y + listBox.height + 18 });
        await pointer.end();
        await expect(last).toHaveAttribute('aria-selected', 'true');
        await expect(first).not.toHaveAttribute('aria-selected', 'true');
        await expect.poll(() => distanceFrom(end.x)).toBeLessThan(1.5);

        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(indicator).toHaveCSS('transition-duration', '0s');
        await pointer.start(end);
        await expect(indicator).toHaveCSS('scale', 'none');
        await pointer.move({ x: start.x, y: end.y }, 5);
        await expect.poll(() => distanceFrom(start.x)).toBeLessThan(1.5);
        await expect(last).toHaveAttribute('aria-selected', 'true');
        await pointer.end();
        await expect(first).toHaveAttribute('aria-selected', 'true');
        await expect.poll(() => distanceFrom(start.x)).toBeLessThan(1.5);
        await first.press('ArrowRight');
        await expect(last).toBeFocused();
        await expect(last).toHaveCSS('outline-style', 'solid');
      });
    });
  }
});
