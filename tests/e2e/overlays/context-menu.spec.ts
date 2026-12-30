import type { Locator, Page } from '@playwright/test';
import {
  adapters,
  canHover,
  disablePopoverApi,
  expect,
  openContextMenuAtZone,
  sampleOverlayMotion,
  test,
} from '../../support/e2e';
import { cornerSupport, expectCorners, setRound } from '../../support/material';

type SubmenuLog = { count: number };
function motionLog(page: Page): Promise<SubmenuLog | undefined> {
  return page.evaluate(
    () => (window as Window & { __submenuMotions?: SubmenuLog }).__submenuMotions,
  );
}
async function recordSubmenuMotion(page: Page): Promise<void> {
  await page.evaluate(() => {
    const log: SubmenuLog = { count: 0 };
    (window as Window & { __submenuMotions?: SubmenuLog }).__submenuMotions = log;
    document.addEventListener(
      'transitionstart',
      (e) => {
        if (
          e.target instanceof Element &&
          e.target.matches('.ui-context-menu__submenu') &&
          (e as TransitionEvent).propertyName === 'opacity'
        )
          log.count += 1;
      },
      true,
    );
  });
}

async function resetSubmenuMotion(page: Page): Promise<void> {
  await page.evaluate(() => {
    const log = (window as Window & { __submenuMotions?: SubmenuLog }).__submenuMotions;
    if (log !== undefined) log.count = 0;
  });
}

async function submenuMotionCount(page: Page): Promise<number> {
  return (await motionLog(page))?.count ?? 0;
}

async function expectSubmenuAtRest(page: Page): Promise<void> {
  // CSS transitions are only discoverable after their first style frame. The
  // poll can otherwise report "at rest" while the entrance still paints its
  // starting transform, so measurement samples a moving submenu.
  await page.evaluate(() => {
    const { promise, resolve } = Promise.withResolvers<void>();
    requestAnimationFrame(() => resolve());
    return promise;
  });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const parent = document.querySelector('.ui-context-menu');
        const column = document.querySelector('.ui-context-menu__submenu');
        if (parent === null || column === null) return false;
        const settled = (element: Element) => {
          const style = getComputedStyle(element);
          const scale = style.scale === 'none' ? 1 : Number.parseFloat(style.scale);
          const translate = style.translate === 'none' ? 0 : Number.parseFloat(style.translate);
          return (
            Math.abs(scale - 1) < 0.001 &&
            Math.abs(translate) < 0.1 &&
            Number.parseFloat(style.opacity) > 0.999
          );
        };
        return [parent, column].every(
          (element) =>
            element.getAttribute('data-neoverse-motion-replay') !== 'from' &&
            element
              .getAnimations({ subtree: false })
              .every((animation) => animation.playState !== 'running') &&
            settled(element),
        );
      }),
    )
    .toBe(true);
}

test.describe('context menu', () => {
  for (const adapter of adapters) {
    test(`${adapter.name}: an open context menu and submenu follow their invocation material`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(adapter.url('light', 'overlays'));
      const trigger = page.locator('[data-context-menu-keyboard]');
      const scope = trigger.locator('xpath=..');
      const setMaterial = (mode: string) =>
        scope.evaluate(
          (element, mode) => element.setAttribute('data-neoverse-material', mode),
          mode,
        );
      await setMaterial('solid');
      await trigger.press('Enter');
      const panel = page.locator('.ui-context-menu');
      const submenu = page.locator('.ui-context-menu__submenu');
      await expect(panel.locator('[data-entry-id="copy"]')).toBeFocused();
      await panel.locator('[data-entry-id="theme"]').press('ArrowRight');
      await expect(submenu).toBeVisible();
      await expect(panel).toHaveCSS('backdrop-filter', 'none');
      await expect(submenu).toHaveCSS('backdrop-filter', 'none');
      const { round, shape } = await cornerSupport(page);
      await setRound(scope, true);
      await expectCorners(panel, round);
      await expectCorners(submenu, round);
      await setMaterial('glass');
      await expect(panel).toHaveCSS('backdrop-filter', /blur\(18px\)/);
      await expect(submenu).toHaveCSS('backdrop-filter', /blur\(18px\)/);
      await expectCorners(submenu, round);
      await setRound(scope, false);
      await expectCorners(panel, shape);
      await expectCorners(submenu, shape);
      await setMaterial('frosted');
      await expect(panel).toHaveCSS('backdrop-filter', /blur\(36px\)/);
      await expect(submenu).toHaveCSS('backdrop-filter', /blur\(36px\)/);
      await setMaterial('solid');
      await expect(panel).toHaveCSS('backdrop-filter', 'none');
      await expect(submenu).toHaveCSS('backdrop-filter', 'none');
    });

    test(`${adapter.name}: keyboard opening anchors the menu to the invoking button`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light', 'overlays'));
      const trigger = page.locator('[data-context-menu-keyboard]');
      await trigger.evaluate((element) => element.scrollIntoView({ block: 'center' }));
      await trigger.focus();
      // A point-anchored menu uses the button's bounds at keyboard activation.
      const invocation = await trigger.evaluateHandle((button) => {
        const origin = { left: 0, bottom: 0 };
        button.addEventListener(
          'click',
          () => {
            const rect = button.getBoundingClientRect();
            origin.left = rect.left;
            origin.bottom = rect.bottom;
          },
          { capture: true, once: true },
        );
        return origin;
      });
      const panel = page.locator('.ui-context-menu');
      const entry = await sampleOverlayMotion(panel, () => trigger.press('Enter'));
      const point = await invocation.jsonValue();
      expect(entry.from.x).toBeCloseTo(point.left, 0);
      expect(entry.from.y).toBeCloseTo(point.bottom, 0);
      expect(entry.from.width).toBeCloseTo(0, 0);
      expect(entry.from.height).toBeCloseTo(0, 0);
      await expect(panel.locator('[data-entry-id="copy"]')).toBeFocused();
      await expect(panel).toHaveCSS('opacity', '1');
      await expect(async () => {
        const delta = await panel.evaluate((menu, origin) => {
          const menuRect = menu.getBoundingClientRect();
          return { x: menuRect.left - origin.left, y: menuRect.top - origin.bottom };
        }, invocation);
        expect(Math.abs(delta.x)).toBeLessThan(2);
        expect(delta.y).toBeGreaterThanOrEqual(0);
        expect(delta.y).toBeLessThan(16);
      }).toPass({ timeout: 5000 });
      await invocation.dispose();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    });

    for (const fallback of [false, true]) {
      const mode = fallback ? 'fallback' : 'native';
      const boundedUrl = adapter.url('light', 'overlays').replace('?', '?menu-bounds=1&');

      test(`${adapter.name}: both menu levels avoid reserved edges through resize and motion / ${mode}`, async ({
        page,
      }) => {
        if (fallback) await disablePopoverApi(page);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.setViewportSize({ width: 390, height: 330 });
        await page.goto(boundedUrl);
        const zone = page.locator('[data-context-menu-zone]');
        const panel = page.locator('[data-overlay-context-menu]');
        const column = page.locator('.ui-context-menu__submenu');
        const clearance = page.locator('[data-menu-clearance]');
        const setClearance = (value: number) =>
          clearance.evaluate((input, value) => {
            (input as HTMLInputElement).valueAsNumber = value;
            input.dispatchEvent(new Event('input', { bubbles: true }));
          }, value);
        const bounds = await clearance.evaluateHandle((input) => {
          const state = { overlap: 0, running: true };
          function measure() {
            const bottom = innerHeight - (input as HTMLInputElement).valueAsNumber;
            for (const menu of document.querySelectorAll(
              '[data-overlay-context-menu], .ui-context-menu__submenu',
            )) {
              const rect = menu.getBoundingClientRect();
              if (!rect.height) continue;
              state.overlap = Math.max(
                state.overlap,
                16 - rect.left,
                rect.right - (innerWidth - 32),
                24 - rect.top,
                rect.bottom - bottom,
              );
            }
          }
          function sample() {
            if (!state.running) return;
            measure();
            requestAnimationFrame(sample);
          }
          // Observe the first layout at the new width before JS can reposition the menu.
          window.addEventListener('resize', measure, { once: true });
          sample();
          return state;
        });

        for (const x of [1, 389]) {
          await dispatchContextMenu(zone, { x, y: 329 });
          await expect(panel).toHaveCSS('opacity', '1');
          expect(await panel.evaluate((menu) => menu.scrollHeight > menu.clientHeight)).toBe(true);
          await panel.locator('[data-entry-id="theme"]').press('ArrowRight');
          await expect(column.getByRole('menuitemradio').first()).toBeFocused();
          await expect(column).toHaveCSS('opacity', '1');
          if (x > 1) {
            await setClearance(228);
            await expect.poll(() => column.evaluate((menu) => menu.clientHeight)).toBeLessThan(78);
            await page.setViewportSize({ width: 300, height: 340 });
            await page.keyboard.press('ArrowDown');
            await expect(column.getByRole('menuitemradio').nth(1)).toBeFocused();
            await page.keyboard.press('End');
            await expect(column.getByRole('menuitemradio').last()).toBeFocused();
            await expect.poll(() => column.evaluate((menu) => menu.scrollTop)).toBeGreaterThan(0);
            // Both native and document popovers keep the rim at the viewport edge,
            // even when focus scrolls the last item into a short submenu.
            await expect
              .poll(() =>
                column.evaluate((menu) => {
                  const edge = getComputedStyle(menu, '::before');
                  const [x, y] = edge.translate.split(' ').map(Number.parseFloat);
                  return Math.abs((x || 0) - menu.scrollLeft) + Math.abs((y || 0) - menu.scrollTop);
                }),
              )
              .toBeLessThan(0.5);

            // Expanding a scrolled submenu must not leave a phantom scroll range.
            await setClearance(0);
            await expect
              .poll(() => column.evaluate((menu) => menu.scrollHeight - menu.clientHeight))
              .toBeLessThanOrEqual(1);
            const inset = await column.evaluate((menu) => getComputedStyle(menu).paddingLeft);
            await expect(column).toHaveCSS('padding-right', inset);
          }
          await page.keyboard.press('Escape');
          await expect(column).toBeHidden();
          await expect(panel).toBeHidden();
        }
        const overlap = await bounds.evaluate((state) => {
          state.running = false;
          return state.overlap;
        });
        await bounds.dispose();
        expect(overlap).toBeLessThanOrEqual(0.5);
      });

      test(`${adapter.name}: right-clicks stay local and a peer takes over without restoring old focus / ${mode}`, async ({
        page,
      }) => {
        if (fallback) await disablePopoverApi(page);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(boundedUrl);
        const trigger = page.locator('[data-context-menu-keyboard]');
        const panel = page.locator('[data-overlay-context-menu]');
        const column = page.locator('.ui-context-menu__submenu');
        const peer = page.locator('[data-context-menu-peer-panel]');
        const row = panel.locator('[data-entry-id="copy"]');
        await trigger.press('Enter');
        await expect(row).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
        await trigger.press('Enter');
        await expect(row).toBeFocused();

        const log = await trigger.evaluateHandle((button) => {
          const events: Event[] = [];
          const state = { events, escaped: 0, returned: false };
          document.addEventListener('contextmenu', (event) => events.push(event), true);
          document.addEventListener('contextmenu', () => state.escaped++);
          button.addEventListener('focus', () => {
            state.returned = true;
          });
          return state;
        });
        await row.click({ button: 'right' });
        await expect(panel).toBeVisible();
        await panel.locator('[data-entry-id="theme"]').press('ArrowRight');
        const child = column.getByRole('menuitemradio').first();
        await expect(child).toBeFocused();
        await child.click({ button: 'right' });
        await expect(child).toBeVisible();
        expect(
          await log.evaluate(({ events, escaped }) => ({
            canceled: events.map((event) => event.defaultPrevented),
            escaped,
          })),
        ).toEqual({ canceled: [true, true], escaped: 0 });

        await child.focus();
        await expect(child).toBeFocused();
        const region = page.locator('[data-context-menu-peer]');
        await region.dispatchEvent('pointerdown', { button: 2 });
        expect(await dispatchContextMenu(region, { x: 42, y: 64 })).toBe(false);
        await expect(peer).toBeVisible();
        await expect(panel).toBeHidden();
        await expect(column).toBeHidden();
        expect(await log.evaluate((state) => state.returned)).toBe(false);
        await log.dispose();
        await expect(peer.getByRole('menuitem').first()).not.toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(peer.getByRole('menuitem').first()).toBeFocused();
        expect(
          await dispatchContextMenu(page.locator('[data-menu-clearance]'), { x: 1, y: 1 }),
        ).toBe(true);
        await expect(peer).toBeHidden();
      });

      test(`${adapter.name}: a second right-click slides the open context menu / ${fallback ? 'fallback' : 'native'}`, async ({
        page,
      }) => {
        if (fallback) await disablePopoverApi(page);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.goto(adapter.url('light', 'overlays'));
        const zone = page.locator('[data-context-menu-zone]');
        await zone.scrollIntoViewIfNeeded();
        const bounds = await zone.boundingBox();
        if (bounds === null) throw new Error('Missing context menu zone');
        const panel = await openContextMenuAtZone(page, { x: bounds.width - 28, y: 16 });
        await expect(panel).toHaveCSS('opacity', '1');
        const slide = await panel.evaluateHandle(async (element) => {
          await Promise.allSettled(
            element
              .getAnimations()
              .filter((animation) => animation instanceof CSSTransition)
              .map((animation) => animation.finished),
          );
          const state: { from: number; animation?: Animation } = {
            from: element.getBoundingClientRect().left,
          };
          const animate = element.animate.bind(element);
          element.animate = (keyframes, options) => {
            const animation = animate(keyframes, options);
            if (typeof options === 'object' && options.composite === 'add') {
              animation.pause();
              // The decelerating curve is almost at rest by half its duration.
              animation.currentTime = Number(animation.effect?.getComputedTiming().duration) / 4;
              state.animation = animation;
            }
            return animation;
          };
          return state;
        });
        const invocation = await zone.evaluateHandle((element) => {
          const point = { x: Number.NaN };
          element.addEventListener(
            'contextmenu',
            (event) => {
              point.x = (event as MouseEvent).clientX;
            },
            { capture: true, once: true },
          );
          return point;
        });
        await zone.click({ button: 'right', position: { x: 24, y: 16 } });
        const { x: targetX } = await invocation.jsonValue();
        await invocation.dispose();
        expect(Number.isFinite(targetX)).toBe(true);
        await expect
          .poll(() =>
            slide.evaluate(({ from, animation }, to) => {
              if (!(animation?.effect instanceof KeyframeEffect)) return 'no additive slide';
              const panel = animation.effect.target;
              if (!(panel instanceof HTMLElement)) return 'no panel target';
              const x = panel.getBoundingClientRect().left;
              const opacity = getComputedStyle(panel).opacity;
              if (x < from - 4 && x > to + 8 && opacity === '1') return 'mid-slide';
              return { from, x, to, opacity, time: animation.currentTime };
            }, targetX),
          )
          .toBe('mid-slide');
        await slide.evaluate(({ animation }) => animation?.finish());
        await slide.dispose();
        await expect
          .poll(() =>
            panel.evaluate(
              (element, x) => Math.abs(element.getBoundingClientRect().left - x),
              targetX,
            ),
          )
          .toBeLessThan(2);
        await page.mouse.click(2, 2, { button: 'right' });
        await expect(panel).toBeHidden();
      });
    }
  }

  test('context menu opens at the pointer and supports keyboard entry', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#overlays');
    const panel = await openContextMenuAtZone(page);
    const items = panel.locator('.ui-context-menu__item');

    await expect(panel).toHaveAttribute('role', 'menu');
    await expect(items.first()).not.toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(items.first()).toBeFocused();
    await items.first().press('ArrowDown');
    await expect(items.nth(1)).toBeFocused();
    await items.nth(1).press('End');
    await expect(items.last()).toBeFocused();
    await page.keyboard.press('Home');
    await expect(items.first()).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    expect(await panel.evaluate((element) => element.contains(document.activeElement))).toBe(false);
  });

  test('context menu selection reports the item and closes the panel', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#overlays');
    const panel = await openContextMenuAtZone(page);

    await panel.getByRole('menuitem').first().click();
    await expect(panel).toBeHidden();
    await expect(page.locator('#overlays-context-menu [data-overlay-selection]')).toContainText(
      'copy',
    );
  });

  test('context menu exposes checkable rows, a submenu and a disabled row', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#overlays');
    const panel = await openContextMenuAtZone(page);

    await expect(panel.getByRole('menuitemcheckbox', { name: 'Show details' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(panel.getByRole('menuitem', { name: 'Disabled action' })).toBeDisabled();

    const themeRow = panel.getByRole('menuitem', { name: 'Theme' });
    await expect(themeRow).toHaveAttribute('aria-haspopup', 'menu');
    await themeRow.click();

    const submenu = page.locator('.ui-context-menu__submenu');
    await expect(submenu).toBeVisible();
    await expect(submenu.getByRole('menuitemradio')).toHaveCount(3);
    await expect(submenu.getByRole('menuitemradio', { name: 'system' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(themeRow).toHaveAttribute('aria-expanded', 'true');

    await submenu.getByRole('menuitemradio', { name: 'dark' }).click();
    await expect(panel).toBeHidden();
    await expect(page.locator('[data-context-menu-zone]')).toContainText('Theme: dark');
  });

  for (const adapter of adapters) {
    test(`${adapter.name}: hovering a submenu opener keeps the same highlight as other rows`, async ({
      page,
    }) => {
      test.skip(!(await canHover(page)), 'The hover wash only applies to hover-capable pointers.');
      await page.goto(adapter.url('light', 'overlays'));
      const panel = await openContextMenuAtZone(page);
      const rowHighlight = (row: Locator) =>
        row.evaluate(async (element) => {
          const wash = getComputedStyle(element, '::after');
          void wash.backgroundColor;
          await Promise.all(element.getAnimations({ subtree: true }).map((item) => item.finished));
          return [getComputedStyle(element).backgroundColor, wash.backgroundColor];
        });
      const ordinary = panel.locator('[data-entry-id="copy"]');
      const opener = panel.locator('[data-entry-id="theme"]');
      await ordinary.hover();
      const expected = await rowHighlight(ordinary);
      expect(expected[1]).not.toBe('rgba(0, 0, 0, 0)');

      await opener.hover();
      await expect(opener).toHaveAttribute('aria-expanded', 'true');
      await expectSubmenuAtRest(page);
      await expect(opener).toHaveAttribute('aria-expanded', 'true');
      expect(await rowHighlight(opener)).toEqual(expected);
      await page.locator('.ui-context-menu__submenu [data-entry-id]').first().hover();
      await expect(opener).toHaveAttribute('aria-expanded', 'true');
      expect(await rowHighlight(opener)).toEqual(expected);
    });

    test(`${adapter.name}: a cursor submenu keeps the parent rim behind it and animates on open and switch`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light', 'overlays'));
      const panel = await openContextMenuAtZone(page);
      await recordSubmenuMotion(page);
      const submenu = page.locator('.ui-context-menu__submenu');

      await panel.getByRole('menuitem', { name: 'Theme' }).hover();
      await expect(submenu).toBeVisible();
      await expect(submenu).toHaveAttribute('aria-label', 'Theme');
      // Wait until both reveals finish before measuring the seam and hit targets.
      await expectSubmenuAtRest(page);

      const seam = await page.evaluate(() => {
        const parent = document.querySelector('.ui-context-menu');
        const column = document.querySelector('.ui-context-menu__submenu');
        if (!parent || !column) throw new Error('Both menu levels must be laid out');
        const pr = parent.getBoundingClientRect();
        const cr = column.getBoundingClientRect();
        const onStart = cr.left < pr.left;
        const seamX = onStart ? pr.left + 2 : pr.right - 2;
        const stack = document.elementsFromPoint(seamX, (pr.top + pr.bottom) / 2);
        return {
          overlap: onStart ? cr.right - pr.left : pr.right - cr.left,
          topmost: stack[0]?.className ?? '',
        };
      });
      // The overlapping submenu covers the parent's rim at the seam.
      expect(seam.overlap).toBeGreaterThanOrEqual(3);
      expect(seam.overlap).toBeLessThanOrEqual(6);
      expect(seam.topmost).toContain('ui-context-menu__submenu');
      await expect.poll(() => submenuMotionCount(page)).toBeGreaterThan(0);

      await resetSubmenuMotion(page);
      await panel.getByRole('menuitem', { name: 'Language' }).hover();
      await expect(submenu).toHaveAttribute('aria-label', 'Language');
      await expect.poll(() => submenuMotionCount(page)).toBeGreaterThan(0);
      await expectSubmenuAtRest(page);

      // Activating the already-open row must not restart the entrance.
      await resetSubmenuMotion(page);
      await panel.getByRole('menuitem', { name: 'Language' }).click();
      await expectSubmenuAtRest(page);
      await expect(submenu).toHaveCSS('clip-path', 'none');
      expect(await submenuMotionCount(page)).toBe(0);
    });
  }

  for (const adapter of adapters) {
    test(`${adapter.name}: an open submenu follows a parent positioning correction`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light', 'overlays'));
      const panel = await openContextMenuAtZone(page);
      await panel.getByRole('menuitem', { name: 'Theme' }).hover();
      const submenu = page.locator('.ui-context-menu__submenu');
      await expect(submenu).toBeVisible();
      await expectSubmenuAtRest(page);

      const initialLeft = await panel.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).left),
      );
      // The overlay runtime can correct the parent's CSS position after the
      // column opened. Its painted rim must remain behind the column.
      await panel.evaluate((element, left) => {
        element.style.setProperty('--neoverse-overlay-left', `${left + 14}px`);
      }, initialLeft);
      await expect
        .poll(() => panel.evaluate((element) => element.getBoundingClientRect().left))
        .toBeGreaterThan(initialLeft + 10);
      await expect
        .poll(() =>
          page.evaluate(() => {
            const parent = document.querySelector('.ui-context-menu');
            const column = document.querySelector('.ui-context-menu__submenu');
            if (parent === null || column === null) return false;
            const parentRect = parent.getBoundingClientRect();
            const columnRect = column.getBoundingClientRect();
            const opensLeft = columnRect.left < parentRect.left;
            const overlap = opensLeft
              ? columnRect.right - parentRect.left
              : parentRect.right - columnRect.left;
            return overlap >= 3 && overlap <= 6;
          }),
        )
        .toBe(true);
    });
  }

  test('a touch opens a cursor submenu with an entrance', async ({ page, hasTouch }) => {
    test.skip(!hasTouch, 'Touch input is required');
    await page.goto('/frame?theme=light&lang=en#overlays');
    const zone = page.locator('[data-context-menu-zone]');
    await zone.scrollIntoViewIfNeeded();
    const box = await zone.boundingBox();
    if (box === null) throw new Error('The context menu zone must be laid out');
    await dispatchContextMenu(zone, { x: box.x + 24, y: box.y + 16 });
    const panel = page.locator('.ui-context-menu');
    await expect(panel).toBeVisible();
    await recordSubmenuMotion(page);
    await panel.getByRole('menuitem', { name: 'Theme' }).tap();
    await expect(page.locator('.ui-context-menu__submenu')).toBeVisible();
    await expect.poll(() => submenuMotionCount(page)).toBeGreaterThan(0);
  });

  for (const adapter of adapters) {
    test(`${adapter.name}: a cursor submenu stays visible and animated without the Popover API`, async ({
      page,
      hasTouch,
    }) => {
      await disablePopoverApi(page);
      await page.goto(adapter.url('light', 'overlays'));
      const panel = await openContextMenuAtZone(page);
      await recordSubmenuMotion(page);
      const themeRow = panel.getByRole('menuitem', { name: 'Theme' });
      if (hasTouch) await themeRow.tap();
      else await themeRow.click();
      const submenu = page.locator('.ui-context-menu__submenu');
      await expect(submenu).toBeVisible();
      await expectSubmenuAtRest(page);
      const hit = await themeRow.evaluate((row) => {
        const r = row.getBoundingClientRect();
        const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { clickable: row === h || row.contains(h), obstruction: h?.className };
      });
      expect(hit.clickable, `Theme row is obscured by ${hit.obstruction}`).toBe(true);
      await expect
        .poll(() => submenu.evaluate((element) => Number(getComputedStyle(element).opacity)))
        .toBeGreaterThan(0.9);
      await expect.poll(() => submenuMotionCount(page)).toBeGreaterThan(0);
    });
  }

  test('context menu stays inside the viewport at the bottom-right corner', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#overlays');
    const zone = page.locator('[data-context-menu-zone]');
    await zone.scrollIntoViewIfNeeded();
    const viewport = page.viewportSize();
    if (viewport === null) throw new Error('A viewport is required');
    await dispatchContextMenu(zone, { x: viewport.width - 2, y: viewport.height - 2 });
    const panel = page.locator('.ui-context-menu');
    await expect(panel).toBeVisible();
    const bounds = await panel.boundingBox();
    if (bounds === null) throw new Error('The context menu must be laid out');
    expect(bounds.x >= 0 && bounds.y >= 0).toBe(true);
    expect(
      bounds.x + bounds.width <= viewport.width && bounds.y + bounds.height <= viewport.height,
    ).toBe(true);
  });

  async function dispatchContextMenu(zone: Locator, point: { x: number; y: number }) {
    return zone.evaluate(
      (el, p) =>
        el.dispatchEvent(
          new MouseEvent('contextmenu', {
            button: 2,
            bubbles: true,
            cancelable: true,
            clientX: p.x,
            clientY: p.y,
          }),
        ),
      point,
    );
  }

  test('the page keeps its native menu outside a registered zone', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#overlays');
    const prevented = await page.evaluate(() => {
      const target = document.querySelector('#overlays-context-menu [data-overlay-selection]');
      if (target === null) throw new Error('The selection output is required');
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    });

    expect(prevented).toBe(false);
    await expect(page.locator('.ui-context-menu')).toBeHidden();
  });
});
