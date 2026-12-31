import type { Page } from '@playwright/test';
import {
  adapters,
  expect,
  expectTabAfterModalEscape,
  test,
  withPointerDrag,
} from '../../support/e2e';
import { observeGlassMasks } from '../../support/material';

async function imagePreview(page: Page, url: string, reducedMotion: 'no-preference' | 'reduce') {
  await page.emulateMedia({ reducedMotion });
  await page.goto(url);
  const trigger = page.locator('[data-contract-image-preview-trigger]');
  await trigger.locator('img').evaluate((element: HTMLImageElement) => element.decode());
  const dialog = page.locator('dialog.ui-image-preview');
  const image = dialog.getByRole('img');
  const zoom = dialog.getByRole('button', { name: 'Zoom in' });
  const close = dialog.getByRole('button', { name: 'Close preview' });
  return { trigger, dialog, image, zoom, close };
}

const occluder = 'data-neoverse-glass-occluder';

async function coldPreview(page: Page, url: string) {
  const response = Promise.withResolvers<boolean>();
  await page.route('**/*?preview-full', async (route) => {
    if (await response.promise) await route.continue();
    else await route.abort();
  });
  const preview = await imagePreview(
    page,
    url.replace('?', '?preview-fixture=1&'),
    'no-preference',
  );
  // The entering photo can overlap the zoom controls from a low thumbnail.
  await preview.trigger.locator('img').evaluate((image) => {
    image.scrollIntoView({ block: 'end', behavior: 'instant' });
  });
  await preview.trigger.click();
  await expect(preview.dialog).toBeVisible();
  const stage = preview.dialog.getByRole('application');
  await expect(stage).toHaveAttribute('aria-busy', 'true');
  return { ...preview, stage, release: response.resolve };
}

for (const adapter of adapters) {
  const url =
    adapter.name === 'Vue' ? '/?theme=light&lang=en#overlays-image-preview' : adapter.url('light');

  test(`${adapter.name}: a delayed photo opens from the visible thumbnail and zoom interrupts its flight`, async ({
    page,
  }) => {
    const { trigger, dialog, image, zoom, close, stage, release } = await coldPreview(page, url);
    const origin = trigger.locator('img');
    await expect(dialog).toHaveAttribute(occluder, 'topmost');
    await expect(origin).toHaveCSS('opacity', '1');
    await expect(close).toBeEnabled();
    await dialog.locator('img').evaluate((element) => {
      const animate = element.animate.bind(element);
      element.animate = (...args) => {
        const animation = animate(...args);
        animation.pause();
        animation.currentTime = 0;
        return animation;
      };
    });
    const thumb = await origin.boundingBox();
    release(true);
    await expect(stage).not.toHaveAttribute('aria-busy', 'true');
    await expect(origin).toHaveCSS('opacity', '0');
    const photo = await image.boundingBox();
    if (!photo || !thumb) throw new Error('The live photo and its thumbnail must have bounds');
    expect(Math.abs(photo.width - thumb.width)).toBeLessThan(2);
    expect(Math.abs(photo.x - thumb.x)).toBeLessThan(2);
    expect(Math.abs(photo.y + photo.height / 2 - thumb.y - thumb.height / 2)).toBeLessThan(2);
    await zoom.click();
    await expect(image).toHaveCSS('transform', 'matrix(1.5, 0, 0, 1.5, 0, 0)');
    await close.click();
    await expect(dialog).toHaveAttribute('data-neoverse-closing', '');
    await expect(dialog).toHaveAttribute(occluder, 'topmost');
    await image.evaluate((element) => {
      for (const motion of element.getAnimations()) motion.finish();
    });
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(origin).toHaveCSS('opacity', '1');
  });

  for (const action of ['close', 'switch', 'unmount', 'error']) {
    test(`${adapter.name}: a delayed image cannot take over the preview after ${action} @desktop-baseline`, async ({
      page,
    }) => {
      const { dialog, trigger, image, stage, close, release } = await coldPreview(page, url);
      const pending = await dialog.locator('img').evaluateHandle((element) => element);
      if (action === 'error') {
        release(false);
        await expect(stage).not.toHaveAttribute('aria-busy', 'true');
        await expect(dialog).toHaveAttribute(occluder, 'topmost');
        await expect(trigger.locator('img')).toHaveCSS('opacity', '1');
        await close.click();
      } else if (action === 'close') {
        await page.keyboard.press('Escape');
      } else {
        // An owner update can replace the source or remove the modal while the page is inert.
        const command = action === 'switch' ? 'switch' : 'remove';
        await page.locator(`[data-contract-image-preview-${command}]`).dispatchEvent('click');
        if (action === 'switch') {
          await expect(trigger.locator('img')).toHaveCSS('opacity', '0');
          await expect(image).not.toHaveAttribute('src', /preview-full/);
        } else {
          await expect(dialog).toHaveCount(0);
        }
      }
      if (action !== 'switch') await expect(dialog).toBeHidden();
      if (action !== 'error') {
        release(true);
        await pending.evaluate((element) => element.dispatchEvent(new Event('load')));
      }
      if (action === 'switch') {
        await expect(image).not.toHaveAttribute('src', /preview-full/);
        await expect(dialog).toHaveAttribute(occluder, 'topmost');
        await close.click();
      }
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(trigger.locator('img')).toHaveCSS('opacity', '1');
      await expect(page.locator(`dialog.ui-image-preview[${occluder}]`)).toHaveCount(0);
    });
  }

  test(`${adapter.name}: the preview shields page rims but retains its local toolbar edge @chromium-materials @desktop-baseline`, async ({
    page,
  }) => {
    const covered = await observeGlassMasks(page);
    const { dialog, trigger, zoom, close } = await imagePreview(
      page,
      url.replace('?', '?preview-fixture=1&'),
      'no-preference',
    );
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    await trigger.scrollIntoViewIfNeeded();
    await expect(page.locator('[data-contract-image-preview-header]')).toBeVisible();
    await expect(page.locator('[data-contract-image-preview-card]')).toBeInViewport();
    await expect.poll(covered).toBe(false);
    await trigger.click();
    await expect.poll(covered).toBe(true);
    const toolbar = dialog.locator('.ui-image-preview__toolbar');
    await expect(toolbar).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await expect(toolbar).toHaveCSS('box-shadow', 'none');
    const edge = await toolbar.evaluate((node) => {
      const rim = getComputedStyle(node, '::before');
      return {
        display: rim.display,
        filter: rim.backdropFilter,
        mask: rim.maskComposite,
        shadow: getComputedStyle(node, '::after').boxShadow,
      };
    });
    expect(edge).toEqual({
      display: 'block',
      filter: expect.stringContaining('brightness('),
      mask: expect.stringContaining('subtract'),
      shadow: expect.stringMatching(/^(?!.*inset).*px/),
    });
    await zoom.click();
    await expect(dialog.locator('.ui-image-preview__zoom')).toHaveText('150%');
    expect(await covered()).toBe(true);
    await close.click();
    await expect(dialog).toBeHidden();
    await expect.poll(covered).toBe(false);
  });

  test(`${adapter.name}: image preview eases in, zooms with press feedback, and eases out`, async ({
    page,
  }) => {
    const { trigger, dialog, image, zoom, close } = await imagePreview(page, url, 'no-preference');
    // No visible origin: the standalone modal keeps the centered fallback.
    await trigger.locator('img').evaluate((element: HTMLElement) => {
      element.style.visibility = 'hidden';
    });
    const transitions = await dialog.evaluateHandle((element) => {
      const effects: string[] = [];
      element.addEventListener('transitionstart', (event) => {
        if (!(event instanceof TransitionEvent)) return;
        if (event.target === toolbar && event.propertyName === 'opacity') {
          effects.push('fade in');
        } else if (event.target instanceof HTMLImageElement) {
          if (event.propertyName === 'scale') effects.push('scale in');
          if (event.propertyName === 'transform') effects.push('zoom');
        }
      });
      const image = element.querySelector('img');
      const toolbar = element.querySelector('.ui-image-preview__toolbar');
      new MutationObserver(() => {
        if (!element.matches(':modal[data-neoverse-closing]')) return;
        for (const [target, property, effect] of [
          [toolbar, 'opacity', 'fade out'],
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
    await expect(dialog.locator('.ui-image-preview__toolbar')).toHaveCSS('opacity', '1');
    await expect(image).toHaveCSS('scale', '1');
    expect(await transitions.jsonValue()).toEqual(expect.arrayContaining(['fade in', 'scale in']));

    await page.evaluate(() => document.fonts.ready);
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

  test(`${adapter.name}: the photo crosses from its thumbnail and returns with a Glass toolbar`, async ({
    page,
  }) => {
    const themedUrl = url.replace('theme=light', 'theme=dark');
    const { trigger, dialog, image, zoom, close } = await imagePreview(
      page,
      themedUrl,
      'no-preference',
    );
    const origin = trigger.locator('img');
    const card = page.locator('[data-contract-image-preview-card]');
    const radius = await card.evaluate((node) => getComputedStyle(node).borderRadius);
    await expect(origin).toHaveCSS('border-radius', radius);
    expect(await origin.boundingBox()).toEqual(await trigger.boundingBox());
    await expect(dialog).not.toHaveAttribute(occluder, 'topmost');
    const measured = await origin.evaluateHandle((element) => {
      const result: { opening?: DOMRect; closing?: DOMRect; origin: Element } = {
        origin: element,
      };
      element.closest('button')?.addEventListener(
        'click',
        () => {
          result.opening = element.getBoundingClientRect();
        },
        { capture: true, once: true },
      );
      return result;
    });
    // Sample the actual flight at fixed progress rather than relying on machine frame rate.
    await dialog.locator('img').evaluate((element: HTMLElement, state) => {
      const animate = element.animate.bind(element);
      element.animate = (...args) => {
        if (state.origin.hasAttribute('data-neoverse-image-preview-origin') && state.opening) {
          state.closing = state.origin.getBoundingClientRect();
        }
        const animation = animate(...args);
        animation.pause();
        animation.currentTime = 0;
        return animation;
      };
    }, measured);
    await trigger.click();
    const toolbar = dialog.locator('.ui-image-preview__toolbar');
    await expect(origin).toHaveCSS('opacity', '0');
    await expect(dialog).toHaveCSS('opacity', '1');
    await expect(toolbar.locator('..')).toHaveCSS('transition-duration', '0s');
    await expect(toolbar).toHaveCSS('transition-property', /opacity/);
    await expect(toolbar).toHaveCSS('background-color', /0\.68|68%/);
    await expect(toolbar).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    const lift = await toolbar.evaluate((element) => {
      const base = getComputedStyle(element).getPropertyValue(
        '--neoverse-surface-glass-elevated-edge-opacity',
      );
      return Number(getComputedStyle(element, '::before').opacity) - Number(base);
    });
    expect(lift).toBeGreaterThan(0);

    async function sample(edge: 'start' | 'middle' | 'finish') {
      return image.evaluate((element, point) => {
        const motion = element
          .getAnimations()
          .find((candidate) => !(candidate instanceof CSSTransition));
        if (!motion) throw new Error('The live image must animate');
        const end = Number(motion.effect?.getComputedTiming().endTime ?? 0);
        motion.currentTime = point === 'start' ? 0 : point === 'middle' ? end / 2 : end;
        const rect = element.getBoundingClientRect();
        return {
          width: rect.width,
          centerX: (rect.left + rect.right) / 2,
          centerY: (rect.top + rect.bottom) / 2,
        };
      }, edge);
    }
    const thumb = await measured.evaluate((result) => {
      const { opening } = result;
      return (
        opening && { x: opening.x, y: opening.y, width: opening.width, height: opening.height }
      );
    });
    if (!thumb) throw new Error('The thumbnail must remain in layout');
    const start = await sample('start');
    const middle = await sample('middle');
    const finish = await sample('finish');
    expect(Math.abs(start.centerX - (thumb.x + thumb.width / 2))).toBeLessThan(2);
    expect(Math.abs(start.centerY - (thumb.y + thumb.height / 2))).toBeLessThan(2);
    expect(middle.width).toBeGreaterThan(start.width);
    expect(middle.width).toBeLessThan(finish.width);
    await image.evaluate((element) => {
      for (const motion of element.getAnimations()) motion.finish();
    });

    await zoom.click();
    await expect(image).toHaveCSS('transform', 'matrix(1.5, 0, 0, 1.5, 0, 0)');
    await close.click();
    await expect(dialog).toHaveAttribute(occluder, 'topmost');
    const closingStart = await sample('start');
    const closingFinish = await sample('finish');
    expect(closingStart.width).toBeGreaterThan(finish.width);
    const closingThumb = await measured.evaluate(
      ({ closing }) =>
        closing && { x: (closing.left + closing.right) / 2, y: (closing.top + closing.bottom) / 2 },
    );
    if (!closingThumb) throw new Error('The thumbnail must remain available on close');
    expect(Math.abs(closingFinish.centerX - closingThumb.x)).toBeLessThan(2);
    expect(Math.abs(closingFinish.centerY - closingThumb.y)).toBeLessThan(2);
    await image.evaluate((element) => {
      for (const motion of element.getAnimations()) motion.finish();
    });
    await expect(dialog).toBeHidden();
    await expect(origin).toHaveCSS('opacity', '1');
    await expect(trigger).toBeFocused();
  });

  test(`${adapter.name}: returning to a thumbnail keeps it still below sticky chrome`, async ({
    page,
    hasTouch,
  }) => {
    const { trigger, dialog, image, close } = await imagePreview(page, url, 'no-preference');
    const root = page.locator('html');
    const overflow = await root.evaluate((element) => getComputedStyle(element).overflowY);
    const position = () =>
      trigger.evaluate((element) => ({ scrollY, top: element.getBoundingClientRect().top }));
    // Wait for the specimen's entrance transform before measuring the thumbnail.
    await trigger.evaluate(async (element) => {
      await document.fonts.ready;
      for (let node: Element | null = element; node; node = node.parentElement) {
        const motions = node.getAnimations().filter((motion) => motion.playState === 'running');
        await Promise.allSettled(
          motions
            .filter((motion) => motion.effect?.getComputedTiming().iterations !== Infinity)
            .map((motion) => motion.finished),
        );
      }
      element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    });
    const headerBottom = await trigger.locator('img').evaluate((origin) => {
      const rect = origin.getBoundingClientRect();
      const bar = document.createElement('header');
      bar.id = 'preview-header';
      bar.className = 'ui-surface material-role-panel';
      bar.style.cssText = `position:fixed;left:0;right:0;top:0;height:${Math.round(rect.top + rect.height * 0.45)}px;z-index:20`;
      document.body.append(bar);
      return bar.getBoundingClientRect().bottom;
    });
    await dialog.locator('img').evaluate((element: HTMLElement) => {
      const animate = element.animate.bind(element);
      element.animate = (...args) => {
        const animation = animate(...args);
        animation.pause();
        return animation;
      };
    });
    const visibleTopAt = (point: 'start' | 'end') =>
      image.evaluate((element: HTMLElement, edge) => {
        const motion = element
          .getAnimations()
          .find((candidate) => !(candidate instanceof CSSTransition));
        if (!motion) throw new Error('The live image must animate');
        const end = Number(motion.effect?.getComputedTiming().endTime ?? 0);
        motion.currentTime = edge === 'start' ? 0 : end;
        const rect = element.getBoundingClientRect();
        const match = getComputedStyle(element).clipPath.match(/inset\(([\d.-]+)px/);
        const inset = Number.parseFloat(match?.[1] ?? '0');
        const sy = rect.height / Math.max(1, element.offsetHeight);
        return rect.top + inset * sy;
      }, point);
    const header = page.locator('#preview-header');
    await expect(header).toHaveCSS('backdrop-filter', /blur\(/);
    const before = await position();
    await trigger.click({ position: { x: 24, y: 120 }, force: true });
    await expect(root).toHaveCSS('overflow-y', 'hidden');
    await expect(header).toHaveCSS('backdrop-filter', /blur\(/);
    expect(await visibleTopAt('start')).toBeGreaterThanOrEqual(headerBottom - 1);
    await image.evaluate((element) => {
      for (const motion of element.getAnimations()) motion.finish();
    });
    await close.click();
    await expect(dialog).toHaveAttribute('data-neoverse-closing', '');
    await page.mouse.wheel(0, 400);
    if (hasTouch) {
      const toolbar = await dialog.locator('.ui-image-preview__toolbar').boundingBox();
      if (!toolbar) throw new Error('The toolbar must remain in layout during return');
      const x = toolbar.x + toolbar.width / 2;
      const y = toolbar.y + toolbar.height / 2;
      await withPointerDrag(page, true, async (drag) => {
        await drag.start({ x, y });
        await drag.move({ x, y: y - 150 });
        await drag.end();
      });
    }
    await expect(root).toHaveCSS('overflow-y', 'hidden');
    expect(await visibleTopAt('end')).toBeGreaterThanOrEqual(headerBottom - 1);
    await expect(header).toHaveCSS('backdrop-filter', /blur\(/);
    expect(await position()).toEqual(before);
    await image.evaluate((element) => {
      for (const motion of element.getAnimations()) motion.finish();
    });
    await expect(dialog).toBeHidden();
    await expect(root).toHaveCSS('overflow-y', overflow);
    await expect(header).toHaveCSS('backdrop-filter', /blur\(/);
    expect(await position()).toEqual(before);
    // The Vue shell already owns a document lock; the React fixture scrolls the document.
    if (adapter.name === 'React') {
      await page.mouse.wheel(0, 400);
      await expect.poll(async () => (await position()).scrollY).toBeGreaterThan(before.scrollY);
    }
  });

  test(`${adapter.name}: interrupting a return or removing the preview preserves other scroll locks`, async ({
    page,
  }) => {
    const { trigger, dialog, image, close } = await imagePreview(page, url, 'no-preference');
    const root = page.locator('html');
    const overflow = await root.evaluate((element) => getComputedStyle(element).overflowY);
    await trigger.click();
    await expect(dialog).not.toHaveAttribute('data-neoverse-image-preview-moving', '');
    await image.evaluate((element: HTMLElement) => {
      const animate = element.animate.bind(element);
      element.animate = (...args) => {
        const animation = animate(...args);
        animation.pause();
        return animation;
      };
    });
    await close.click();
    await expect(dialog).toHaveAttribute('data-neoverse-closing', '');
    await trigger.dispatchEvent('click');
    await expect(dialog).not.toHaveAttribute('data-neoverse-closing', '');
    await expect(dialog).toHaveAttribute(occluder, 'topmost');
    await close.click();
    await expect(dialog).toHaveAttribute('data-neoverse-closing', '');
    await page.setViewportSize({ width: 480, height: 720 });
    await expect(dialog).toBeHidden();
    await expect(dialog).not.toHaveAttribute(occluder, 'topmost');
    await expect(root).toHaveCSS('overflow-y', overflow);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await trigger.click();
    await expect(root).toHaveCSS('overflow-y', 'hidden');
    const other = await page.evaluateHandle(() => {
      const modal = document.createElement('dialog');
      modal.className = 'ui-dialog';
      document.body.append(modal);
      modal.showModal();
      return modal;
    });
    await dialog.evaluate((element) => element.remove());
    await expect(root).toHaveCSS('overflow-y', 'hidden');
    await other.evaluate((modal) => modal.close());
    await expect(root).toHaveCSS('overflow-y', overflow);
  });

  test(`${adapter.name}: the toolbar follows a theme change without dropping its Glass blur`, async ({
    page,
  }) => {
    const { trigger, dialog } = await imagePreview(page, url, 'reduce');
    await trigger.press('Enter');
    const toolbar = dialog.locator('.ui-image-preview__toolbar');
    await expect(toolbar).toHaveCSS('backdrop-filter', /blur\(/);
    await page.locator('html').evaluate((element) => {
      element.dataset.theme = 'light';
    });
    const light = await toolbar.evaluate((element) => {
      const style = getComputedStyle(element);
      return { fill: style.backgroundColor, ink: style.color };
    });
    await page.locator('html').evaluate((element) => {
      element.dataset.theme = 'dark';
    });
    await expect(toolbar).not.toHaveCSS('background-color', light.fill);
    await expect(toolbar).not.toHaveCSS('color', light.ink);
    await expect(toolbar).toHaveCSS('backdrop-filter', /blur\(/);
  });

  test(`${adapter.name}: a zoomed photo reaches the bottom edge and can be dragged beside the toolbar`, async ({
    page,
    hasTouch,
  }) => {
    const { trigger, dialog, image } = await imagePreview(page, url, 'reduce');
    await trigger.press('Enter');
    const stage = dialog.getByRole('application');
    expect(await stage.boundingBox()).toEqual(await dialog.boundingBox());
    for (let i = 0; i < 6; i++) await page.keyboard.press('+');
    // Bring the landscape photo down to the bottom even on a portrait screen.
    await page.keyboard.press('Shift+ArrowDown');
    await page.keyboard.press('Shift+ArrowDown');
    const toolbar = await dialog.locator('.ui-image-preview__toolbar').boundingBox();
    if (!toolbar) throw new Error('The toolbar must be visible above the photo');
    const x = toolbar.x - 24;
    const y = toolbar.y + toolbar.height / 2;
    const hit = await image.evaluate((el) => document.elementFromPoint(32, innerHeight - 2) === el);
    expect(hit).toBe(true);
    const top = await image.evaluate((img) => img.getBoundingClientRect().top);
    await withPointerDrag(page, hasTouch, async (drag) => {
      await drag.start({ x, y });
      await drag.move({ x, y: y - 60 });
      await drag.end();
    });
    await expect.poll(async () => (await image.boundingBox())?.y).toBeCloseTo(top - 60, 0);
  });

  test(`${adapter.name}: reset restores the original scale, and tapping outside the image dismisses the preview`, async ({
    page,
  }) => {
    const { trigger, dialog, image, zoom } = await imagePreview(page, url, 'reduce');
    await trigger.press('Enter');
    await zoom.click();
    await expect(image).toHaveCSS('transform', 'matrix(1.5, 0, 0, 1.5, 0, 0)');
    await image.click();
    await expect(dialog).toBeVisible();
    const photo = await image.boundingBox();
    if (!photo) throw new Error('The photo must be laid out');
    const cx = photo.x + photo.width / 2;
    const cy = photo.y + photo.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 32, cy + 24, { steps: 5 });
    await page.mouse.up();
    await expect(image).toHaveCSS('transform', 'matrix(1.5, 0, 0, 1.5, 32, 24)');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: 'Reset zoom' }).click();
    await expect(image).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
    await dialog.getByRole('application').click({ position: { x: 2, y: 2 } });
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test(`${adapter.name}: pointer interactions clear preview rings without losing keyboard access`, async ({
    page,
  }) => {
    const { trigger, dialog, image, zoom, close } = await imagePreview(page, url, 'reduce');
    await trigger.press('Enter');
    await expect(dialog).toBeVisible();
    await zoom.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(zoom).toBeFocused();
    await expect(zoom).toHaveCSS('outline-style', 'solid');

    await zoom.click();
    await expect(zoom).toHaveCSS('outline-style', 'none');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(zoom).toBeFocused();
    await expect(zoom).toHaveCSS('outline-style', 'solid');

    await image.click();
    await expect(zoom).toHaveCSS('outline-style', 'none');
    await close.click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'none');

    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(trigger).toBeFocused();
    await expect(trigger).not.toHaveCSS('outline-style', 'none');
  });

  test(`${adapter.name}: Escape restores preview focus even when a click does not focus the thumbnail button`, async ({
    page,
  }) => {
    const { trigger, dialog } = await imagePreview(page, url, 'reduce');
    // Exercise WebKit's lack of native mouse focus on the other engines too.
    await trigger.evaluate((button) => {
      button.addEventListener('mousedown', (event) => event.preventDefault(), { once: true });
    });
    await trigger.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'none');

    await page.keyboard.press('Tab');
    await expect(trigger).not.toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(trigger).toBeFocused();
    await expect(trigger).not.toHaveCSS('outline-style', 'none');

    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).not.toHaveCSS('outline-style', 'none');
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
    await image.hover();
    await page.mouse.wheel(0, -120);
    await expect(dialog.locator('.ui-image-preview__zoom')).not.toHaveText('100%');
    await page.keyboard.press('0');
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
