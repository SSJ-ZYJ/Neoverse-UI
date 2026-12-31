import type { Locator } from '@playwright/test';
import { expect, test } from '../../support/e2e';
import { cornerSupport } from '../../support/material';

async function centeredLayer(layer: Locator) {
  await expect(layer).toBeVisible();
  const bounds = await layer.evaluate((element) => {
    const avatar = element.closest('.ui-avatar');
    if (!avatar) throw new Error('Missing avatar');
    const frame = avatar.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    return {
      x: Math.abs(rect.left + rect.width / 2 - (frame.left + frame.width / 2)),
      y: Math.abs(rect.top + rect.height / 2 - (frame.top + frame.height / 2)),
      width: rect.width,
      height: rect.height,
      diameter: frame.width,
      innerSize: avatar.clientWidth,
    };
  });
  expect(bounds.x).toBeLessThan(1);
  expect(bounds.y).toBeLessThan(1);
  return bounds;
}

async function expectFallbacks(row: Locator) {
  const initials = row.locator('.ui-avatar__fallback');
  const icon = row.locator('.ui-avatar__icon');
  await expect(initials).toHaveText('SH');
  await expect(initials).toHaveCSS('opacity', '1');
  await expect(icon).toHaveCSS('opacity', '1');
  for (const layer of [initials, icon.locator('svg')]) {
    const { x, y, width, height, diameter } = await centeredLayer(layer);
    // Even the corner farthest from the center must fit inside the circle.
    expect(Math.hypot(x + width / 2, y + height / 2)).toBeLessThanOrEqual(diameter / 2);
  }
}

for (const [adapter, url] of [
  ['Vue', '/frame?theme=light&lang=en#data-display'],
  ['React', '/react-fixture?theme=light&lang=en'],
] as const) {
  test(`${adapter}: avatar announces identity and displays initial fallback`, async ({ page }) => {
    await page.goto(url);
    const gallery = adapter === 'Vue' ? page.locator('#data-display') : page;
    const rounded = gallery.locator('[data-avatar-rounded]');
    const circle = gallery.locator('[data-avatar-sample]');
    await expect(rounded).toHaveRole('img');
    await expect(rounded).toHaveAttribute('aria-label', 'Shenshijun');
    await expect(rounded.locator('.ui-avatar__fallback')).toHaveText('SSJ');
    await expect(circle).toHaveClass(/ui-avatar--circle/);
    await expect(circle).toHaveCSS('border-radius', '9999px');
    await expect(rounded).toHaveClass(/ui-avatar--rounded/);
    const { continuous } = await cornerSupport(page);
    await expect(rounded).toHaveCSS('border-radius', continuous ? '12px' : '8px');
    const small = gallery.locator('[data-avatar-cjk]');
    await expect(small).toHaveAccessibleName('林晓月');
    await expect(small.locator('.ui-avatar__fallback')).toHaveText('林晓');
    const clearance = await small.evaluate((element) => {
      const text = element.querySelector('.ui-avatar__fallback');
      if (!text) throw new Error('Missing initials');
      const circle = element.getBoundingClientRect();
      const line = text.getBoundingClientRect();
      // Reserve two full em squares even on runners without a CJK font.
      const width = Math.max(line.width, 2 * Number.parseFloat(getComputedStyle(text).fontSize));
      return (circle.width - Math.hypot(width, line.height)) / 2;
    });
    expect(clearance).toBeGreaterThanOrEqual(2);
    const iconAvatar = gallery.locator('[data-avatar-icon]').first();
    await expect(iconAvatar.locator('.ui-avatar__fallback')).toHaveCount(0);
    await expect(iconAvatar).toHaveAttribute('aria-label', 'Anonymous');
    await centeredLayer(iconAvatar.locator('.ui-avatar__icon svg'));
  });

  for (const material of ['glass', 'frosted']) {
    test(`${adapter}: ${material} avatars keep fallbacks centered until photos load or fail`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const release = Promise.withResolvers<void>();
      await page.route(/\?avatar-(load|fail)$/, async (route) => {
        await release.promise;
        if (route.request().url().endsWith('?avatar-fail')) await route.abort();
        else await route.continue();
      });
      await page.goto(url.replace('?', `?material=${material}&avatar-fixture=1&`), {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.locator('html')).toHaveAttribute('data-neoverse-material', material);
      const loaded = page.locator('[data-avatar-photo="load"]');
      const failed = page.locator('[data-avatar-photo="fail"]');
      try {
        for (const row of [loaded, failed]) {
          await row.scrollIntoViewIfNeeded();
          const photos = row.locator('img');
          await expect(photos).toHaveCount(2);
          for (const photo of await photos.all()) await expect(photo).toHaveCSS('opacity', '0');
          await expectFallbacks(row);
        }
      } finally {
        release.resolve();
      }
      await expect(failed.locator('img')).toHaveCount(0);
      await expectFallbacks(failed);
      const photos = loaded.locator('img');
      await expect(photos).toHaveCount(2);
      for (const photo of await photos.all()) {
        await expect(photo).toHaveCSS('opacity', '1');
        await photo.evaluate((image: HTMLImageElement) => image.decode());
        const { width, height, innerSize } = await centeredLayer(photo);
        expect(width).toBeCloseTo(innerSize, 0);
        expect(height).toBeCloseTo(innerSize, 0);
      }
      await expect(loaded.locator('.ui-avatar__fallback')).toHaveCSS('opacity', '0');
      await expect(loaded.locator('.ui-avatar__icon')).toHaveCSS('opacity', '0');
    });
  }
}
