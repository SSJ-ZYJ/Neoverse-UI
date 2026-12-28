import type { Locator } from '@playwright/test';
import { adapters, disableWebGL, expect, test } from '../../support/e2e';
import { expectGlassRim } from '../../support/material';

test.describe('transient feedback', () => {
  for (const adapter of adapters) {
    test(`${adapter.name}: dark feedback lifts both glass rims without WebGL or a fixed outline`, {
      tag: ['@chromium-materials', '@desktop-baseline'],
    }, async ({ page }) => {
      await disableWebGL(page);
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
      await page.goto(adapter.url('light', 'status-feedback'));
      await page.locator('[data-toast-open="compact"]').press('Enter');
      const dismiss = page.locator('.ui-toast__dismiss');
      await dismiss.focus();
      const plates = [page.locator('.ui-toast__surface'), dismiss];
      for (const theme of ['light', 'dark', 'system']) {
        await page.locator('html').evaluate((root, value) => {
          root.setAttribute('data-theme', value);
        }, theme);
        for (const plate of plates) {
          await expectGlassRim(plate, '::before');
          await expect(plate).toHaveCSS('backdrop-filter', /blur\(18px\)/);
          await expect(plate).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
          const { opacity, standard } = await plate.evaluate((el) => ({
            opacity: Number(getComputedStyle(el, '::before').opacity),
            standard: Number(
              getComputedStyle(el).getPropertyValue(
                '--neoverse-material-glass-elevated-edge-refraction-opacity',
              ),
            ),
          }));
          if (theme === 'light') expect(opacity).toBeCloseTo(standard);
          else expect(opacity).toBeGreaterThan(standard);
        }
      }
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
      });
      for (const plate of plates) {
        await expect(plate).toHaveCSS('backdrop-filter', 'none');
        expect(await plate.evaluate((el) => getComputedStyle(el, '::before').display)).toBe('none');
      }
    });

    test(`${adapter.name}: repeated feedback keeps its surface and gets a full delay after focus leaves`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(adapter.url('light', 'status-feedback'));
      const trigger = page.locator('[data-toast-open="compact"]');
      await expect(trigger).toBeVisible();
      await page.clock.install({ time: 0 });
      await page.clock.pauseAt(1000);
      await trigger.press('Enter');
      const surface = page.locator('.ui-toast__surface');
      await expect(surface).toBeVisible();
      const original = await surface.elementHandle();
      await page.clock.fastForward(3999);
      await trigger.press('Enter');
      await page.clock.fastForward(3999);
      await expect(surface).toBeVisible();
      expect(await surface.evaluate((node, first) => node === first, original)).toBe(true);
      const dismiss = page.locator('.ui-toast').getByRole('button');
      await dismiss.focus();
      await trigger.evaluate((button: HTMLButtonElement) => button.click());
      await page.clock.fastForward(5000);
      await expect(dismiss).toBeFocused();
      await trigger.focus();
      await page.clock.fastForward(3999);
      await expect(surface).toBeVisible();
      await page.clock.fastForward(1);
      await expect(surface).toBeHidden();
    });

    test(`${adapter.name}: a single centered toast action works with keyboard and touch without enlarging the pill`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
      await page.goto(adapter.url('light', 'status-feedback'));
      const trigger = page.locator('[data-toast-open="action-only"]');
      await trigger.press('Enter');
      const toast = page.locator('.ui-toast[role="status"]');
      const action = toast.getByRole('button');
      await expect(action).toHaveCount(1);
      await expect(action).toHaveAccessibleName(/\S/);
      await expect(toast.locator('.ui-toast__indicator, .ui-toast__dismiss')).toHaveCount(0);
      const geometry = await action.evaluate((button) => {
        const surface = button.closest('.ui-toast__surface');
        if (!surface) throw new Error('Missing toast surface');
        const pill = surface.getBoundingClientRect();
        const target = button.getBoundingClientRect();
        return {
          left: target.left - pill.left,
          right: pill.right - target.right,
          width: target.width,
          height: target.height,
          pillHeight: pill.height,
          touch: matchMedia('(pointer: coarse)').matches,
        };
      });
      expect(geometry.left).toBeCloseTo(geometry.right, 0);
      expect(geometry.pillHeight).toBeLessThan(44);
      await action.focus();
      await page.keyboard.press('Space');
      await expect(page.locator('[data-toast-details]')).toBeVisible();
      await expect(toast).toBeHidden();
      if (geometry.touch) {
        expect(geometry.width).toBeGreaterThanOrEqual(44);
        expect(geometry.height).toBeGreaterThanOrEqual(44);
        await page.locator('html').evaluate((root) => {
          root.style.fontSize = '12px';
        });
        await trigger.press('Enter');
        await expect(page.locator('[data-toast-details]')).toBeHidden();
        const compact = await action.boundingBox();
        if (!compact) throw new Error('Missing toast action at the smaller font size');
        expect(Math.min(compact.width, compact.height)).toBeGreaterThanOrEqual(44);
        await action.tap({ position: { x: compact.width / 2, y: 1 } });
        await expect(page.locator('[data-toast-details]')).toBeVisible();
        await expect(toast).toBeHidden();
      }
    });

    test(`${adapter.name}: closing feedback retains the announced text during its exit`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light', 'status-feedback'));
      await page.locator('[data-toast-open="compact"]').press('Enter');
      const surface = page.locator('.ui-toast__surface');
      await expect(surface).toBeVisible();
      const message = await surface.textContent();
      expect(message?.trim()).toBeTruthy();
      const exitMessage = await surface.evaluate((element) => {
        const close = element.parentElement?.querySelector('button');
        if (!close) throw new Error('Missing dismiss button');
        const { promise, resolve } = Promise.withResolvers<string | null>();
        const observer = new MutationObserver(() => {
          if (!element.classList.contains('nv-vanish')) return;
          observer.disconnect();
          resolve(element.textContent);
        });
        observer.observe(element, { attributeFilter: ['class'] });
        close.click();
        return promise;
      });
      expect(exitMessage).toBe(message);
      await expect(surface).toBeHidden();
    });

    for (const theme of ['light', 'dark'] as const) {
      test(`${adapter.name}: feedback stays compact, exposes its action and top-right dismiss button, and fits long notifications / ${theme}`, async ({
        page,
      }) => {
        const readDismissGeometry = (toast: Locator) =>
          toast.evaluate((element) => {
            const surface = element.querySelector<HTMLElement>('.ui-toast__surface');
            const dismiss = element.querySelector<HTMLElement>('.ui-toast__dismiss');
            if (!surface || !dismiss) throw new Error('Missing toast surface or dismiss button');
            const message = element.querySelector<HTMLElement>('.ui-toast__message');
            const action = element.querySelector<HTMLElement>('[data-toast-action]');
            const toastRect = surface.getBoundingClientRect();
            const dismissRect = dismiss.getBoundingClientRect();
            const messageRect = message?.getBoundingClientRect() ?? null;
            const actionRect = action?.getBoundingClientRect() ?? null;
            const style = getComputedStyle(dismiss);
            const alphaMatch =
              style.backgroundColor.match(/\/\s*([\d.]+)\s*\)/) ??
              style.backgroundColor.match(/^rgba\(.*,\s*([\d.]+)\s*\)/);
            return {
              hasIcon: dismiss.querySelector('svg') !== null,
              width: dismissRect.width,
              height: dismissRect.height,
              radius: Number.parseFloat(style.borderTopLeftRadius),
              alpha: alphaMatch?.[1] === undefined ? 1 : Number(alphaMatch[1]),
              topOutset: toastRect.top - dismissRect.top,
              rightOutset: dismissRect.right - toastRect.right,
              messageRight: messageRect?.right ?? null,
              actionRight: actionRect?.right ?? null,
              dismissLeft: dismissRect.left,
              toastHeight: toastRect.height,
            };
          });

        await page.goto(adapter.url(theme, 'status-feedback'));
        const fixture = page.locator(
          adapter.name === 'Vue' ? '#status-feedback-toast' : '[data-react-adapter="UiToast"]',
        );
        await fixture.locator('[data-toast-open="compact"]').click();
        const toast = page.locator('.ui-toast[role="status"]');
        const surface = toast.locator('.ui-toast__surface');
        const compactDismissButton = toast.getByRole('button', { name: 'Dismiss notification' });
        await expect(toast.getByRole('button')).toHaveCount(1);
        await expect(compactDismissButton).toBeVisible();
        await expect(surface).toHaveCSS('backdrop-filter', /blur\(18px\)/);
        await expect(compactDismissButton).toHaveCSS('backdrop-filter', /blur\(18px\)/);
        const { alpha, width, height } = await surface.evaluate((element) => {
          const { backgroundColor } = getComputedStyle(element);
          const match =
            backgroundColor.match(/\/\s*([\d.]+)\s*\)/) ??
            backgroundColor.match(/^rgba\(.*,\s*([\d.]+)\s*\)/);
          const rect = element.getBoundingClientRect();
          return {
            alpha: match?.[1] === undefined ? 1 : Number(match[1]),
            width: rect.width,
            height: rect.height,
          };
        });
        expect(alpha).toBeCloseTo(0.2);
        expect(width).toBeLessThan(230);
        expect(height).toBeLessThanOrEqual(42);
        const compactDismiss = await readDismissGeometry(toast);
        expect(compactDismiss.hasIcon).toBe(true);
        expect(compactDismiss.alpha).toBeCloseTo(0.2);
        expect(compactDismiss.width).toBeGreaterThanOrEqual(24);
        expect(compactDismiss.height).toBeCloseTo(compactDismiss.width, 0);
        expect(compactDismiss.radius).toBeGreaterThanOrEqual(compactDismiss.width / 2);
        expect(compactDismiss.topOutset).toBeGreaterThan(0);
        expect(compactDismiss.topOutset).toBeLessThan(compactDismiss.width / 2);
        expect(compactDismiss.rightOutset).toBeGreaterThan(0);
        expect(compactDismiss.rightOutset).toBeLessThan(compactDismiss.width / 2);
        expect(compactDismiss.topOutset).toBeCloseTo(compactDismiss.rightOutset, 1);
        expect(compactDismiss.messageRight ?? 0).toBeLessThanOrEqual(compactDismiss.dismissLeft);
        await compactDismissButton.click();
        await expect(toast).toBeHidden();

        await fixture.locator('[data-toast-open="action"]').click();
        const action = toast.locator('[data-toast-action]');
        const actionDismissButton = toast.getByRole('button', { name: 'Dismiss notification' });
        await expect(action).toBeVisible();
        await expect(actionDismissButton).toBeVisible();
        await expect(toast.getByRole('button')).toHaveCount(2);
        const actionDismiss = await readDismissGeometry(toast);
        expect(actionDismiss.hasIcon).toBe(true);
        expect(actionDismiss.width).toBeCloseTo(compactDismiss.width, 0);
        expect(actionDismiss.height).toBeCloseTo(compactDismiss.height, 0);
        expect(actionDismiss.radius).toBeGreaterThanOrEqual(actionDismiss.width / 2);
        expect(actionDismiss.topOutset).toBeGreaterThan(0);
        expect(actionDismiss.topOutset).toBeLessThan(actionDismiss.width / 2);
        expect(actionDismiss.rightOutset).toBeGreaterThan(0);
        expect(actionDismiss.rightOutset).toBeLessThan(actionDismiss.width / 2);
        expect(actionDismiss.topOutset).toBeCloseTo(actionDismiss.rightOutset, 1);
        expect(actionDismiss.topOutset).toBeCloseTo(compactDismiss.topOutset, 1);
        expect(actionDismiss.actionRight ?? 0).toBeLessThanOrEqual(actionDismiss.dismissLeft);
        await actionDismissButton.click();
        await expect(toast).toBeHidden();
        await expect(fixture.locator('[data-toast-details]')).toBeHidden();

        await fixture.locator('[data-toast-open="action"]').click();
        await action.click();
        await expect(fixture.locator('[data-toast-details]')).toBeVisible();
        await expect(toast).toBeHidden();

        await fixture.locator('[data-toast-open="notification"]').click();
        const notificationDismissButton = toast.getByRole('button', {
          name: 'Dismiss notification',
        });
        await expect(notificationDismissButton).toBeVisible();
        const notification = await toast.evaluate((el) => {
          const { left, right, height: h } = el.getBoundingClientRect();
          return { left, right, height: h, viewport: document.documentElement.clientWidth };
        });
        expect(notification.height).toBeGreaterThan(height);
        expect(notification.left > 0 && notification.right < notification.viewport).toBe(true);
        const notificationDismiss = await readDismissGeometry(toast);
        expect(notificationDismiss.hasIcon).toBe(true);
        expect(notificationDismiss.width).toBeCloseTo(compactDismiss.width, 0);
        expect(notificationDismiss.height).toBeCloseTo(compactDismiss.height, 0);
        expect(notificationDismiss.radius).toBeGreaterThanOrEqual(notificationDismiss.width / 2);
        expect(notificationDismiss.topOutset).toBeGreaterThan(0);
        expect(notificationDismiss.topOutset).toBeLessThan(notificationDismiss.width / 2);
        expect(notificationDismiss.rightOutset).toBeGreaterThan(0);
        expect(notificationDismiss.rightOutset).toBeLessThan(notificationDismiss.width / 2);
        expect(notificationDismiss.topOutset).toBeCloseTo(notificationDismiss.rightOutset, 1);
        expect(notificationDismiss.topOutset).toBeCloseTo(actionDismiss.topOutset, 1);
        expect(notificationDismiss.messageRight ?? 0).toBeLessThanOrEqual(
          notificationDismiss.dismissLeft,
        );
        await notificationDismissButton.click();
        await expect(toast).toBeHidden();
      });
    }

    test(`${adapter.name}: system dark mode keeps toast info accent and action legible`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.goto(adapter.url('dark', 'status-feedback'));
      await page.evaluate(() => {
        document.documentElement.removeAttribute('data-theme');
      });
      const fixture = page.locator(
        adapter.name === 'Vue' ? '#status-feedback-toast' : '[data-react-adapter="UiToast"]',
      );
      await fixture.locator('[data-toast-open="action"]').click();
      const toast = page.locator('.ui-toast[role="status"]');
      const action = toast.locator('[data-toast-action]');
      await expect(action).toBeVisible();
      const { actionLuminance, infoAccentLuminance, actionMatchesProseLink } = await toast.evaluate(
        (element) => {
          // A detached DOM canvas works even when OffscreenCanvas is unavailable.
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 1;
          const context = canvas.getContext('2d');
          if (!context) throw new Error('A 2D canvas context is required');
          const resolveRgba = (color: string) => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
            return Array.from(context.getImageData(0, 0, 1, 1).data);
          };
          const readLuminance = (color: string) => {
            const [r = 0, g = 0, b = 0] = resolveRgba(color);
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const actionEl = element.querySelector<HTMLElement>('[data-toast-action]');
          if (!actionEl) throw new Error('Missing toast action');
          const rootStyle = getComputedStyle(document.documentElement);
          const infoText = rootStyle.getPropertyValue('--neoverse-effect-status-info-text').trim();
          const proseLinkColor = rootStyle
            .getPropertyValue('--neoverse-prose-link-foreground')
            .trim();
          const actionStyle = getComputedStyle(actionEl);
          return {
            actionLuminance: readLuminance(actionStyle.color),
            infoAccentLuminance: readLuminance(infoText),
            actionMatchesProseLink:
              actionEl.classList.contains('ui-button') ||
              (resolveRgba(actionStyle.color).join(',') === resolveRgba(proseLinkColor).join(',') &&
                actionStyle.backgroundImage.includes('linear-gradient')),
          };
        },
      );
      expect(actionLuminance).toBeGreaterThan(120);
      expect(infoAccentLuminance).toBeGreaterThan(120);
      expect(actionMatchesProseLink).toBe(true);
      await toast.getByRole('button', { name: 'Dismiss notification' }).click();
      await expect(toast).toBeHidden();
    });
  }
});
