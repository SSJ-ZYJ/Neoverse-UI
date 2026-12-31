import type { Locator, Page } from '@playwright/test';
import {
  adapters,
  canHover,
  disablePopoverApi,
  expect,
  expectPanelClosed,
  expectPanelOpen,
  test,
} from '../../support/e2e';
import { captureOpticalFrames } from '../../support/glass-capture';
import { expectGlassRim, observeGlassMasks } from '../../support/material';
import { usesDrawers } from '../../support/playground';

for (const adapter of adapters) {
  for (const layer of ['popover', 'document']) {
    test(`${adapter.name}: the dark ${layer} tooltip has a single contour around its pointer`, {
      tag: ['@chromium-materials', '@desktop-baseline'],
    }, async ({ page }) => {
      if (layer === 'document') await disablePopoverApi(page);
      await page.goto(adapter.url('dark', 'status-feedback'));
      const trigger = page.locator('[data-contract-tooltip-trigger="export"]');
      await trigger.scrollIntoViewIfNeeded();
      await trigger.focus();
      const tooltip = page.locator('[data-neoverse-anchored-tooltip]');
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toHaveCSS('backdrop-filter', 'none');
      const body = await tooltip.evaluate((el) => getComputedStyle(el, '::before').backdropFilter);
      expect(body).toContain('blur(12px)');
      const label = tooltip.locator('.ui-tooltip-surface__content');
      const rim = await label.evaluate((el) => {
        const { backdropFilter, content, clipPath, maskImage, opacity } = getComputedStyle(
          el,
          '::before',
        );
        return { backdropFilter, content, clipPath, maskImage, opacity };
      });
      expect(rim.backdropFilter).toContain('brightness(');
      expect(rim.content).not.toBe('none');
      expect(rim.clipPath).toContain('evenodd');
      expect(rim.maskImage).toContain('linear-gradient');
      expect(Number(rim.opacity)).toBeGreaterThan(0);
    });
  }
}

test.describe('modal dialogs', () => {
  test('a Light Glass dialog preserves shell blur without moving its actions', async ({ page }) => {
    const persistent = !usesDrawers(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&material=glass&lang=zh#overlays-dialog');
    const inspector = page.locator('#design-lab-inspector');
    const stageSegment = page.locator('[data-design-lab-workspace] .ui-segmented-control').first();
    const trigger = page.locator('[data-dialog-open-scrollable]');
    if (persistent) await expect(inspector).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    const stageFilter = await stageSegment.evaluate((el) => getComputedStyle(el).backdropFilter);
    await trigger.press('Enter');

    const dialog = page.locator('dialog.ui-dialog[open]');
    const footer = dialog.locator('.ui-dialog__footer');
    const cancel = footer.getByRole('button').first();
    if (persistent) {
      await expect(page.locator('.playground-shell[data-persistent]')).toBeVisible();
      await expect(inspector).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    }
    await expect(stageSegment).toHaveCSS('backdrop-filter', stageFilter);
    await expect(dialog).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await expect(page.locator('.ui-dialog__backdrop[data-open="true"]')).toHaveCSS('opacity', '1');
    if (await canHover(page)) {
      const before = await footer.boundingBox();
      await cancel.hover();
      await expect(cancel).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      expect(await footer.boundingBox()).toEqual(before);
    }
    await cancel.click();
    await expect(dialog).toBeHidden();
    if (persistent) await expect(inspector).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    await expect(trigger).toBeFocused();
  });

  for (const adapter of adapters) {
    for (const [overlay, selector] of [
      ['dialog', '[data-dialog-open-scrollable]'],
      ['drawer', '[data-drawer-open]'],
      ['command palette', '[data-contract-command-trigger]'],
    ] as const) {
      test(`${adapter.name}: the ${overlay} scrim masks non-interactive Glass edges`, {
        tag: ['@chromium-materials', '@desktop-baseline'],
      }, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const url =
          overlay === 'command palette' && adapter.name === 'Vue'
            ? '/?theme=light&lang=en#overlays-command'
            : adapter.url('light', 'overlays');
        await page.goto(url);
        const trigger = page.locator(selector);
        await trigger.scrollIntoViewIfNeeded();
        // A decorative plate is absent from elementsFromPoint even under a visible scrim.
        await page.evaluate(() => {
          const plate = document.createElement('div');
          plate.id = 'page-rim';
          plate.className = 'ui-card material-glass-elevated';
          plate.style.cssText = `position:fixed;top:16px;left:16px;width:100px;height:52px;
            pointer-events:none;background-color:#708090;border-radius:20px;z-index:1`;
          document.body.append(plate);
        });
        const plate = page.locator('#page-rim');
        const clip = await plate.boundingBox();
        if (!clip) throw new Error('The decorative plate must be in view');
        const rimVisible = async () => {
          const { pixels } = await captureOpticalFrames(page, clip);
          const visible = await pixels.evaluate(({ litPixels, unlitPixels }) =>
            litPixels.some((value, index) => Math.abs(value - (unlitPixels[index] ?? 0)) > 3),
          );
          await pixels.dispose();
          return visible;
        };
        const modal = page.getByRole('dialog');
        await expect.poll(rimVisible).toBe(true);
        await trigger.press('Enter');
        await expect(modal).toBeVisible();
        await expect.poll(rimVisible).toBe(false);
        await expect(plate).toHaveCSS('backdrop-filter', /blur\(/);
        await page.keyboard.press('Escape');
        await expect(modal).toBeHidden();
        await expect.poll(rimVisible).toBe(true);
      });
    }

    test(`${adapter.name}: a stationary checklist masks page rims until dismissal`, {
      tag: ['@chromium-materials', '@desktop-baseline'],
    }, async ({ page }) => {
      const covered = await observeGlassMasks(page, '[data-dialog-open-form]');
      await page.setViewportSize({ width: 800, height: 640 });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light', 'overlays'));
      await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
      const trigger = page.locator('[data-dialog-open-scrollable]');
      await trigger.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await expect.poll(covered).toBe(false);

      await trigger.press('Enter');
      const dialog = page.locator('dialog.ui-dialog[open]');
      await expect(dialog).toHaveCSS('opacity', '1');
      await expect.poll(covered).toBe(true);
      await expectGlassPanel(dialog);
      await expectGlassRim(dialog.locator('[data-dialog-confirm]'));

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect.poll(covered).toBe(false);
    });

    test(`${adapter.name}: dialog examples have equally sized triggers that fit the viewport`, async ({
      page,
    }) => {
      const vue = adapter.name === 'Vue';
      await page.goto(
        vue ? '/?theme=dark&lang=zh&fps=0#overlays-dialog' : adapter.url('dark', 'overlays'),
      );
      const specimen = page.locator(vue ? '#overlays-dialog' : '[data-react-adapter="UiDialog"]');
      const triggers = specimen.locator(
        '[data-dialog-open], [data-dialog-open-form], [data-dialog-open-destructive], [data-dialog-open-scrollable], [data-dialog-open-details]',
      );
      await expect(triggers).toHaveCount(5);
      await expect(triggers.first()).toBeVisible();
      const { boxes, viewportWidth } = await triggers.evaluateAll((buttons) => ({
        boxes: buttons.map((button) => {
          const { width, height, left, right } = button.getBoundingClientRect();
          return { width, height, left, right };
        }),
        viewportWidth: document.documentElement.clientWidth,
      }));
      const [first] = boxes;
      if (!first) throw new Error('No visible dialog triggers');
      for (const box of boxes) {
        expect(box.width).toBeCloseTo(first.width, 0);
        expect(box.height).toBeCloseTo(first.height, 0);
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(viewportWidth);
      }
    });

    test(`${adapter.name}: Escape closes the modal and restores focus`, async ({ page }) => {
      await page.goto(adapter.url('light', 'overlays'));
      const trigger =
        adapter.name === 'Vue'
          ? page.locator('#overlays-dialog [data-dialog-open]')
          : page.locator('[data-react-adapter="UiDialog"] [data-dialog-open]');
      // WebKit does not move focus to a button on pointer activation, so a
      // clicked trigger never owned focus for the dialog to return. Keyboard
      // activation exercises the return-to-invoker contract on every engine.
      await trigger.focus();
      await trigger.press('Enter');
      const dialog = page.locator('dialog.ui-dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute('aria-labelledby', /dialog-title|title/);
      await expect(dialog.locator('header').getByRole('button')).toHaveCount(0);
      await expect(dialog.locator('footer')).toBeVisible();
      const title = dialog.locator('.ui-dialog__title');
      await expect(title).toHaveCSS('font-size', '18px');
      await title.evaluate((element) =>
        element.style.setProperty('--neoverse-typography-title-md-size', '26px'),
      );
      await expect(title).toHaveCSS('font-size', '26px');
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test(`${adapter.name}: a portaled modal keeps its invocation paint through exit`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light', 'overlays'));
      const source = page.locator(
        adapter.name === 'Vue' ? '#overlays-dialog' : '[data-react-adapter="UiDialog"]',
      );
      await source.evaluate((element) => element.setAttribute('data-neoverse-material', 'frosted'));
      const trigger = source.locator('[data-dialog-open]');
      await trigger.press('Enter');
      const dialog = page.locator('dialog.ui-dialog');
      const scrim = page.locator('.ui-dialog__backdrop[data-open="true"]');
      await expect(dialog).toHaveCSS('backdrop-filter', /blur\(36px\)/);
      await expect(scrim).toHaveCSS('opacity', '1');
      const frostedScrim = await scrim.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      );
      await source.evaluate((element) => element.setAttribute('data-neoverse-material', 'solid'));
      await expect(dialog).toHaveCSS('backdrop-filter', 'none');
      await expect(scrim).not.toHaveCSS('background-color', frostedScrim);
      await expect.poll(() => scrim.evaluate((element) => element.getAnimations().length)).toBe(0);
      const scrimFill = await scrim.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      );
      await scrim.evaluate((element) => {
        const observer = new MutationObserver(() => {
          if (element.hasAttribute('data-open')) return;
          element.setAttribute('data-test-exit-fill', getComputedStyle(element).backgroundColor);
          observer.disconnect();
        });
        observer.observe(element, { attributeFilter: ['data-open'] });
      });
      await page.keyboard.press('Escape');
      await expect(page.locator('.ui-dialog__backdrop[data-test-exit-fill]')).toHaveAttribute(
        'data-test-exit-fill',
        scrimFill,
      );
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test(`${adapter.name}: a second dialog and its backdrop move together without retiming the first`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light', 'overlays'));
      await page.addStyleTag({
        content: `
          .workspace-motion {
            --neoverse-motion-enter-duration: 310ms;
            --neoverse-motion-enter-easing: ease-out;
            --neoverse-motion-exit-duration: 190ms;
            --neoverse-motion-exit-easing: ease-in;
          }
          @media (max-width: 38rem) {
            .workspace-motion { --neoverse-motion-enter-duration: 370ms; }
            .workspace-panel { --neoverse-motion-from-translate: 0 17px; }
          }`,
      });
      const trigger = page.locator('[data-dialog-open-details]');
      const workspace = page.locator('[data-dialog-workspace]');
      const panel = page.locator('dialog.workspace-panel');
      const mask = page.locator('.workspace-motion .ui-dialog__backdrop');
      const first = page.locator('dialog[open]:not(.workspace-panel)');
      const root = page.locator('html');
      const duration = '--neoverse-motion-enter-duration';
      const original = await root.evaluate(
        (node, key) => getComputedStyle(node).getPropertyValue(key),
        duration,
      );
      await trigger.press('Enter');
      await expect(first).toHaveCSS('opacity', '1');
      const firstDuration = await first.evaluate(
        (node) => getComputedStyle(node).transitionDuration,
      );
      await workspace.press('Enter');
      await expect(panel).toBeFocused();
      const narrow = await page.evaluate(() => matchMedia('(max-width: 38rem)').matches);
      for (const part of [panel, mask]) {
        await expect(part).toHaveCSS('transition-duration', narrow ? /^0\.37s/ : /^0\.31s/);
        await expect(part).toHaveCSS('transition-timing-function', /^ease-out/);
      }
      await expect(first).toHaveCSS('transition-duration', firstDuration);
      await expect(root).toHaveCSS(duration, original);
      await expect(mask).toHaveCSS('translate', 'none');
      await expect(mask).toHaveCSS('opacity', '1');
      await mask.click({ position: { x: 5, y: 5 } });
      await expect(workspace).toBeFocused();
      for (const part of [panel, mask]) {
        await expect(part).toHaveCSS('transition-duration', /^0\.19s/);
        await expect(part).toHaveCSS('transition-timing-function', /^ease-in/);
      }
      if (narrow) await expect(panel).toHaveCSS('translate', '0px 17px');
      await expect(mask).toBeHidden();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await workspace.press('Enter');
      await expect(panel).toBeFocused();
      for (const part of [panel, mask]) {
        await expect(part).toHaveCSS('transition-duration', /^0\.001s/);
      }
      await panel.locator('header').getByRole('button').click();
      await expect(workspace).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    });

    test(`${adapter.name}: readers close a scrolling dialog beside a wrapped title and return to the trigger`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(adapter.url('light', 'overlays'));
      const trigger = page.locator('[data-dialog-open-details]');
      const dialog = page.locator('dialog.ui-dialog[open]');
      const close = dialog.locator('header').getByRole('button');
      await trigger.press('Enter');
      await expect(close).toHaveAccessibleName(/\S/);
      await expect(dialog.locator('footer')).toHaveCount(0);
      const title = dialog.getByRole('heading');
      const titleBox = await title.evaluate((element) => {
        element.style.setProperty('--neoverse-typography-title-md-size', '28px');
        const { right, height } = element.getBoundingClientRect();
        return { right, height, overflow: element.scrollWidth - element.clientWidth };
      });
      const before = await close.boundingBox();
      if (!before) throw new Error('Missing title close button');
      expect(titleBox.height).toBeGreaterThan(28);
      expect(titleBox.right).toBeLessThanOrEqual(before.x);
      expect(titleBox.overflow).toBeLessThanOrEqual(1);
      const scroll = await dialog.locator('.ui-dialog__body').evaluate((body) => {
        body.scrollTop = body.scrollHeight;
        return body.scrollTop;
      });
      expect(scroll).toBeGreaterThan(0);
      await expect(close).toBeInViewport({ ratio: 1 });
      expect(await close.boundingBox()).toEqual(before);
      await close.press('Enter');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await trigger.press('Enter');
      await close.click();
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  }
});

async function popoverParts(page: Page, adapterName: string) {
  const shell =
    adapterName === 'Vue'
      ? page.locator('#overlays-popover [data-overlay-popover]')
      : page.locator('[data-react-adapter="UiPopover"]');
  const trigger = shell.locator('.ui-popover__trigger');
  return { shell, trigger, panel: shell.locator('.ui-popover__content') };
}

async function menuParts(page: Page, adapterName: string) {
  const shell =
    adapterName === 'Vue'
      ? page.locator('#overlays-popover [data-overlay-dropdown]')
      : page.locator('[data-react-adapter="UiDropdownMenu"]');
  const trigger = shell.locator('.ui-dropdown-menu__trigger');
  return { shell, trigger, panel: shell.locator('.ui-dropdown-menu__panel') };
}

async function expectGlassPanel(panel: Locator) {
  await expect(panel).toHaveCSS('backdrop-filter', /blur\(18px\)/);
  await expect(panel).toHaveCSS('box-shadow', /^(?!.*inset).*px/);
  const edge = await panel.evaluate((node) => {
    const rim = getComputedStyle(node, '::before');
    return {
      display: rim.display,
      filter: rim.backdropFilter,
      mask: rim.maskComposite,
      secondShadow: getComputedStyle(node, '::after').boxShadow,
    };
  });
  expect(edge).toEqual({
    display: 'block',
    filter: expect.stringContaining('brightness('),
    mask: expect.stringContaining('subtract'),
    secondShadow: 'none',
  });
}

async function readPanelFillAlpha(panel: Locator): Promise<number> {
  return panel.evaluate((element) => {
    const color = getComputedStyle(element).backgroundColor;
    return Number(color.match(/(?:\/\s*|rgba\([^)]*,\s*)([\d.]+)\)$/)?.[1] ?? 1);
  });
}

test.describe('overlays', () => {
  test('a hidden label and surrounding line height do not enlarge toolbar triggers', async ({
    page,
  }) => {
    await page.goto('/frame?theme=light&material=glass&lang=en#overlays-popover');
    const { trigger } = await popoverParts(page, 'Vue');
    const sizes = await trigger.evaluate((button) => {
      const host = button.parentElement as HTMLElement;
      host.style.lineHeight = '3';
      const before = button.getBoundingClientRect();
      const label = document.createElement('span');
      label.className = 'sr-only';
      label.textContent = 'Details';
      button.prepend(label);
      const after = button.getBoundingClientRect();
      return [after.width - before.width, host.getBoundingClientRect().height - after.height];
    });
    expect(sizes).toEqual([0, 0]);
  });
  for (const adapter of adapters) {
    for (const mode of ['native', 'fallback'] as const) {
      test(`${adapter.name}: popover returns focus after Escape and yields to a menu / ${mode}`, async ({
        page,
      }) => {
        if (mode === 'fallback') await disablePopoverApi(page);
        await page.goto(adapter.url('light', 'overlays'));
        const popover = await popoverParts(page, adapter.name);

        await popover.trigger.click();
        await expectPanelOpen(popover.panel);
        await expectGlassPanel(popover.panel);
        await expect(popover.trigger).toHaveAttribute('aria-expanded', 'true');

        await page.keyboard.press('Escape');
        await expectPanelClosed(popover.panel, popover.trigger);
        await expect(popover.trigger).toBeFocused();
        await expect(popover.trigger).toHaveAttribute('data-neoverse-focus-origin', 'pointer');

        const menu = await menuParts(page, adapter.name);
        await popover.trigger.click();
        await expectPanelOpen(popover.panel);
        await menu.trigger.click();
        await expect(popover.panel).toBeHidden();
        await expectPanelOpen(menu.panel);

        await page.mouse.click(5, 5);
        await expectPanelClosed(menu.panel, menu.trigger);
      });

      test(`${adapter.name}: dropdown moves focus through its menu, returns on Escape and releases on Tab / ${mode}`, async ({
        page,
      }) => {
        if (mode === 'fallback') await disablePopoverApi(page);
        await page.goto(adapter.url('light', 'overlays'));
        const { trigger, panel } = await menuParts(page, adapter.name);

        await trigger.click();
        await expectPanelOpen(panel);
        const openItem = panel.getByRole('menuitem', { name: 'Open' });
        await expect(openItem).toBeFocused();
        await expect(openItem).toHaveAttribute('data-neoverse-focus-origin', 'pointer');
        await page.keyboard.press('ArrowDown');
        const archiveItem = panel.getByRole('menuitem', { name: 'Archive' });
        await expect(archiveItem).toBeFocused();
        await expect(archiveItem).not.toHaveAttribute('data-neoverse-focus-origin');
        await page.keyboard.press('ArrowDown');
        await expect(panel.getByRole('menuitem', { name: 'Remove' })).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(panel.getByRole('menuitem', { name: 'Open' })).toBeFocused();
        await page.keyboard.press('End');
        await expect(panel.getByRole('menuitem', { name: 'Remove' })).toBeFocused();
        await page.keyboard.press('Escape');
        await expectPanelClosed(panel, trigger);
        await expect(trigger).toBeFocused();
        await expect(trigger).not.toHaveAttribute('data-neoverse-focus-origin');

        await trigger.click();
        await expectPanelOpen(panel);
        await expect(openItem).toBeFocused();
        await page.keyboard.press('Escape');
        await expectPanelClosed(panel, trigger);
        await expect(trigger).toBeFocused();
        await expect(trigger).toHaveAttribute('data-neoverse-focus-origin', 'pointer');

        await trigger.press('Enter');
        await expectPanelOpen(panel);
        await expect(openItem).toBeFocused();
        await page.keyboard.press('Tab');
        await expectPanelClosed(panel, trigger);
        expect(
          await panel.evaluate((menu) => menu.contains(menu.ownerDocument.activeElement)),
        ).toBe(false);
      });
    }

    test(`${adapter.name}: a disabled trigger closes its panel and keeps ARIA aligned`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light', 'overlays'));
      const controlled = page.locator('[data-overlay-controlled-popover]');
      const controlledTrigger = controlled.locator('.ui-popover__trigger');
      const controlledPanel = controlled.locator('.ui-popover__content');
      const menu = await menuParts(page, adapter.name);
      const togglePopover = page.locator('[data-overlay-toggle-disabled]');
      const toggleMenu = page.locator('[data-overlay-toggle-menu-disabled]');

      await controlledTrigger.click();
      await expectPanelOpen(controlledPanel);
      await togglePopover.evaluate((button: HTMLElement) => button.click());
      await expect(controlledTrigger).toBeDisabled();
      await expectPanelClosed(controlledPanel, controlledTrigger);

      await togglePopover.evaluate((button: HTMLElement) => button.click());
      await expect(controlledTrigger).toBeEnabled();

      await page.locator('[data-overlay-unmount]').click();
      await expect(controlled).toHaveCount(0);

      await menu.trigger.click();
      await expectPanelOpen(menu.panel);
      await toggleMenu.evaluate((button: HTMLElement) => button.click());
      await expect(menu.trigger).toBeDisabled();
      await expectPanelClosed(menu.panel, menu.trigger);
      await expect(menu.panel.locator('.ui-dropdown-menu__item').first()).not.toBeFocused();
    });

    test(`${adapter.name}: a controlled popover rejects dismissal and unmounts cleanly`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light', 'overlays'));
      const shell = page.locator('[data-overlay-controlled-popover]');
      const trigger = shell.locator('.ui-popover__trigger');
      const panel = shell.locator('.ui-popover__content');
      const attempts = page.locator('[data-overlay-controlled] [data-overlay-dismiss-attempts]');

      await trigger.click();
      await expectPanelOpen(panel);
      await page.keyboard.press('Escape');
      await expect(attempts).toHaveText('1');
      await expectPanelOpen(panel);
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(trigger).toBeFocused();

      await page
        .locator('[data-overlay-unmount]')
        .evaluate((button: HTMLElement) => button.click());
      await expect(shell).toHaveCount(0);
    });

    test(`${adapter.name}: the panel follows a moving anchor`, async ({ page }) => {
      await page.setViewportSize({ width: 1000, height: 700 });
      await page.goto(adapter.url('light', 'overlays'));
      const shell = page.locator('[data-overlay-controlled-popover]');
      const trigger = shell.locator('.ui-popover__trigger');
      const panel = shell.locator('.ui-popover__content');

      await shell.evaluate((element) => {
        Object.assign((element as HTMLElement).style, {
          position: 'fixed',
          left: '100px',
          top: '180px',
          zIndex: '2147483647',
        });
      });
      await page.evaluate(() => document.fonts.ready);
      await trigger.click();
      await expectPanelOpen(panel);

      const offset = () =>
        panel.evaluate((el) => {
          const anchor = el.parentElement?.querySelector('.ui-popover__trigger');
          if (!anchor) throw new Error('The overlay trigger is missing');
          return Math.abs(el.getBoundingClientRect().left - anchor.getBoundingClientRect().left);
        });
      await expect.poll(offset).toBeLessThan(2);

      await shell.evaluate((element) => {
        (element as HTMLElement).style.transform = 'translate(120px, 50px)';
      });
      await expect
        .poll(() => trigger.evaluate((element) => element.getBoundingClientRect().left))
        .toBeGreaterThan(210);
      await expect.poll(offset).toBeLessThan(2);
    });
  }

  for (const theme of ['light', 'dark'] as const) {
    test(`tooltip variants stay distinct on a solid ${theme} backdrop`, async ({ page }) => {
      await page.goto(`/frame?theme=${theme}&lang=en#status-feedback`);

      for (const context of ['neutral', 'reduced']) {
        const stage = page.locator(`#status-feedback [data-qa-stage="${context}"]`);
        const tooltips = stage.getByRole('tooltip');
        await expect(tooltips).toHaveCount(2);
        for (const tooltip of await tooltips.all()) {
          await expect(tooltip).toBeVisible();
          await expect(tooltip).not.toBeEmpty();
        }
        const surfaces = await stage.evaluate((element) => {
          const hasShape = CSS.supports('clip-path', 'shape(from 0 0, line to 100% 100%, close)');
          const canvas = document.createElement('canvas').getContext('2d', {
            willReadFrequently: true,
          });
          if (!canvas) throw new Error('A 2D canvas context is required');
          const composite = (color: string) => {
            canvas.fillStyle = color;
            canvas.fillRect(0, 0, 1, 1);
            const [red = 0, green = 0, blue = 0] = canvas.getImageData(0, 0, 1, 1).data;
            return { tone: 0.2126 * red + 0.7152 * green + 0.0722 * blue, blue: blue - red };
          };
          return Array.from(element.querySelectorAll('[role="tooltip"]'), (tooltip) => {
            const plate = getComputedStyle(tooltip, hasShape ? '::before' : null);
            canvas.clearRect(0, 0, 1, 1);
            composite(getComputedStyle(document.body).backgroundColor);
            const background = composite(getComputedStyle(element).backgroundColor);
            const surface = composite(plate.backgroundColor);
            return {
              toneDifference: surface.tone - background.tone,
              blueShift: surface.blue - background.blue,
              backdropFilter: plate.backdropFilter,
            };
          });
        });
        const [neutral, accent] = surfaces;
        if (!neutral || !accent) throw new Error('Both tooltip variants are required');
        const direction = theme === 'light' ? -1 : 1;
        expect(neutral.toneDifference * direction, context).toBeGreaterThanOrEqual(11);
        expect(neutral.blueShift, context).toBeGreaterThanOrEqual(16);
        const accentSeparation = (accent.toneDifference - neutral.toneDifference) * direction;
        expect(accentSeparation, context).toBeGreaterThanOrEqual(3);
        for (const { backdropFilter } of surfaces) {
          if (context === 'neutral') {
            expect(backdropFilter).toContain('blur(12px)');
          } else {
            expect(backdropFilter).toBe('none');
          }
        }
      }
    });
  }

  for (const adapter of adapters) {
    test(`${adapter.name}: destructive confirmation is red while ordinary confirmation stays blue`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      for (const theme of ['light', 'dark'] as const) {
        await page.goto(adapter.url(theme, 'overlays'));
        const dialog = page.locator('dialog.ui-dialog');
        const confirm = dialog.locator('[data-dialog-confirm]');
        const redMinusBlue = () =>
          confirm.evaluate((button) => {
            const paint = getComputedStyle(button).backgroundImage;
            const channels = paint.match(
              /(?:color\(srgb |rgba?\()([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/,
            );
            if (channels === null) throw new Error(`Expected a colored fill, received ${paint}`);
            return Number(channels[1]) - Number(channels[3]);
          });

        await page.locator('[data-dialog-open-form]').click();
        await expect(confirm).toBeVisible();
        expect(await redMinusBlue()).toBeLessThan(0);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();

        await page.locator('[data-dialog-open-destructive]').click();
        await expect(confirm).toBeVisible();
        expect(await redMinusBlue()).toBeGreaterThan(0);
      }
    });

    test(`${adapter.name}: unified overlay typography, elevated rim, dimmed scrim and scenarios`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light', 'overlays'));
      await page.locator('[data-overlay-rich-dropdown] .ui-dropdown-menu__trigger').click();
      const richPanel = page.locator('[data-overlay-rich-dropdown] .ui-dropdown-menu__panel');
      await expectPanelOpen(richPanel);
      await expectGlassPanel(richPanel);
      const richItem = richPanel.locator('.ui-dropdown-menu__item').first();
      await expect(richItem).toHaveCSS('font-size', '14px');
      await expect(richPanel.locator('.ui-dropdown-menu__shortcut').first()).toBeVisible();
      const overlayFillAlpha = await readPanelFillAlpha(richPanel);
      await page.keyboard.press('Escape');

      await page.locator('[data-context-menu-keyboard]').click();
      const ctxPanel = page.locator('.ui-context-menu');
      await expect(ctxPanel).toBeVisible();
      const ctxItem = ctxPanel.locator('.ui-context-menu__item').first();
      await expect(ctxItem).toHaveCSS('font-size', '14px');
      await ctxPanel.locator('.ui-context-menu__item').filter({ hasText: 'Theme' }).hover();
      const submenu = page.locator('.ui-context-menu__submenu');
      await expect(submenu).toBeVisible();
      await expectGlassPanel(ctxPanel);
      await expectGlassPanel(submenu);
      const isSameShadow =
        (await submenu.evaluate((e) => getComputedStyle(e).boxShadow)) ===
        (await ctxPanel.evaluate((e) => getComputedStyle(e).boxShadow));
      expect(isSameShadow).toBe(true);
      await page.keyboard.press('Tab');
      await expect(ctxPanel).toBeHidden();
      await expect(submenu).toBeHidden();

      await page.locator('[data-dialog-open-form]').click();
      const dialog = page.locator('dialog.ui-dialog');
      await expect(dialog).toBeVisible();
      const dialogFillAlpha = await readPanelFillAlpha(dialog);
      expect(dialogFillAlpha).toBeGreaterThan(overlayFillAlpha);
      expect(dialogFillAlpha).toBeLessThan(1);
      await expectGlassPanel(dialog);
      expect(await dialog.evaluate((e) => e.matches(':modal'))).toBe(false);
      await expect(dialog.locator('input')).not.toBeFocused();
      expect(
        await dialog.evaluate((el) => {
          const probe = document.createElement('div');
          Object.assign(probe.style, { position: 'fixed', inset: '0', zIndex: '2147483647' });
          document.body.append(probe);
          const r = el.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          probe.remove();
          return hit === probe;
        }),
      ).toBe(true);
      await page.keyboard.press('Tab');
      await expect(dialog.locator('input')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      await page.locator('[data-dialog-open-destructive]').click();
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute('role', 'alertdialog');
      await expect(dialog).toHaveAttribute('data-size', 'sm');
      const scrim = page.locator('.ui-dialog__backdrop');
      await expect(scrim).toHaveCSS('opacity', '1');
      await expect.poll(() => readPanelFillAlpha(scrim)).toBeCloseTo(0.32);
      await page.mouse.click(10, 10);
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });
  }
});
