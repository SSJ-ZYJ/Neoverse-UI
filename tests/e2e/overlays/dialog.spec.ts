import { adapters, canHover, expect, test } from '../../support/e2e';
import { usesDrawers } from '../../support/playground';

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
    test(`${adapter.name}: Escape leaves the dialog input focused during IME composition`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      await page.goto(adapter.url('light', 'overlays'));
      const trigger = page.locator('[data-dialog-open-form]');
      await trigger.press('Enter');
      const dialog = page.locator('dialog.ui-dialog[open]');
      const input = dialog.getByRole('textbox');
      await input.focus();
      const allowed = await input.evaluate((field) => {
        field.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
        return field.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'Escape',
            isComposing: true,
            bubbles: true,
            cancelable: true,
          }),
        );
      });
      expect(allowed).toBe(true);
      await expect(dialog).toBeVisible();
      await expect(input).toBeFocused();
      await input.dispatchEvent('compositionend');
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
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
