import type { Page } from '@playwright/test';
import { adapters, expect, expectTabAfterModalEscape, test } from '../../support/e2e';

async function imagePreview(page: Page, url: string, reducedMotion: 'no-preference' | 'reduce') {
  await page.emulateMedia({ reducedMotion });
  await page.goto(url);
  const trigger = page.locator('[data-contract-image-preview-trigger]');
  const dialog = page.locator('dialog.ui-image-preview');
  const image = dialog.getByRole('img');
  const zoom = dialog.getByRole('button', { name: 'Zoom in' });
  const close = dialog.getByRole('button', { name: 'Close preview' });
  return { trigger, dialog, image, zoom, close };
}

for (const adapter of adapters) {
  const url =
    adapter.name === 'Vue' ? '/?theme=light&lang=en#overlays-image-preview' : adapter.url('light');

  test(`${adapter.name}: image preview eases in, zooms with press feedback, and eases out`, async ({
    page,
  }) => {
    const { trigger, dialog, image, zoom, close } = await imagePreview(page, url, 'no-preference');
    const transitions = await dialog.evaluateHandle((element) => {
      const effects: string[] = [];
      element.addEventListener('transitionstart', (event) => {
        if (!(event instanceof TransitionEvent)) return;
        if (event.target === element && event.propertyName === 'opacity') {
          effects.push('fade in');
        } else if (event.target instanceof HTMLImageElement) {
          if (event.propertyName === 'scale') effects.push('scale in');
          if (event.propertyName === 'transform') effects.push('zoom');
        }
      });
      const image = element.querySelector('img');
      new MutationObserver(() => {
        if (!element.matches(':modal[data-neoverse-closing]')) return;
        for (const [target, property, effect] of [
          [element, 'opacity', 'fade out'],
          [image, 'scale', 'scale out'],
        ] as const) {
          const transitioning = target
            ?.getAnimations()
            .some(
              (animation) =>
                animation instanceof CSSTransition && animation.transitionProperty === property,
            );
          if (transitioning) effects.push(effect);
        }
      }).observe(element, { attributeFilter: ['data-neoverse-closing'] });
      return effects;
    });

    await trigger.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCSS('opacity', '1');
    await expect(image).toHaveCSS('scale', '1');
    expect(await transitions.jsonValue()).toEqual(expect.arrayContaining(['fade in', 'scale in']));

    const hitArea = await zoom.boundingBox();
    if (hitArea === null) throw new Error('The zoom button must be laid out');
    await page.mouse.move(hitArea.x + hitArea.width / 2, hitArea.y + hitArea.height / 2);
    await page.mouse.down();
    const glyph = zoom.locator('svg');
    await expect(glyph).toHaveCSS('scale', '0.97');
    expect(await zoom.boundingBox()).toEqual(hitArea);
    await page.mouse.up();
    await expect(glyph).toHaveCSS('scale', 'none');
    await expect(image).toHaveCSS('transform', 'matrix(1.5, 0, 0, 1.5, 0, 0)');
    expect(await transitions.jsonValue()).toContain('zoom');

    await close.click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    expect(await transitions.jsonValue()).toEqual(
      expect.arrayContaining(['fade out', 'scale out']),
    );

    await trigger.press('Enter');
    await expect(image).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test(`${adapter.name}: Tab after Escape moves past the image preview trigger`, async ({
    page,
  }) => {
    const { trigger, dialog } = await imagePreview(page, url, 'no-preference');
    await expectTabAfterModalEscape(trigger, dialog, dialog, 'Tab');
  });

  test(`${adapter.name}: reduced motion keeps preview actions and skips transitions`, async ({
    page,
  }) => {
    const { trigger, dialog, image, zoom } = await imagePreview(page, url, 'reduce');
    await trigger.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCSS('transition-property', 'none');
    await expect(image).toHaveCSS('transition-property', 'none');
    const hitArea = await zoom.boundingBox();
    if (hitArea === null) throw new Error('The zoom button must be laid out');
    await page.mouse.move(hitArea.x + hitArea.width / 2, hitArea.y + hitArea.height / 2);
    await page.mouse.down();
    await expect(zoom).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(zoom.locator('svg')).toHaveCSS('scale', 'none');
    await page.mouse.up();
    await expect(image).toHaveCSS('transform', 'matrix(1.5, 0, 0, 1.5, 0, 0)');
    await page.keyboard.press('0');
    await expect(image).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test(`${adapter.name}: dragging a zoomed preview moves the image without easing`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { trigger, image } = await imagePreview(page, url, 'no-preference');
    await trigger.press('Enter');
    await expect(image).toHaveCSS('scale', '1');
    await page.keyboard.press('+');
    await page.keyboard.press('+');
    await expect(image).toHaveCSS('transform', 'matrix(2, 0, 0, 2, 0, 0)');
    const transitions = await image.evaluateHandle((element) => {
      const properties: string[] = [];
      element.addEventListener('transitionrun', (event) => {
        if (event instanceof TransitionEvent) properties.push(event.propertyName);
      });
      return properties;
    });

    await page.mouse.move(195, 422);
    await page.mouse.down();
    await page.mouse.move(235, 422);
    await expect(image).toHaveCSS('transform', 'matrix(2, 0, 0, 2, 40, 0)');
    expect(await transitions.jsonValue()).not.toContain('transform');
    await page.mouse.up();
  });
}
