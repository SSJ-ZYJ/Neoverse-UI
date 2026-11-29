import { expect, test } from '../../support/e2e';

test.describe('motion hierarchy and distinct surfaces', () => {
  test('distinct surface transitions cross-composite without enter delay gaps and run inline on the page stage', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en#foundation-motion-page', {
      waitUntil: 'domcontentloaded',
    });

    if (mobile) await page.getByRole('button', { name: 'Open Explorer' }).click();
    const navSection = page.locator(
      '[data-playground-navigation] section[aria-labelledby="explorer-family-motion"]',
    );
    await expect(navSection).toBeVisible();
    await expect(navSection.locator('a[href="#foundation-motion-page"]')).toBeVisible();
    if (mobile) await page.keyboard.press('Escape');

    const root = page.locator('#foundation-motion-page');
    await root
      .locator('[data-motion-page-background]')
      .getByRole('radio', { name: 'Distinct' })
      .click();
    await root.locator('[data-motion-page-variant="fade"]').click();

    const stage = root.locator('[data-motion-page-stage]');
    await expect(stage.locator('[data-page-background="surface"]')).toBeVisible();

    if (
      !mobile &&
      (await page.evaluate(() => typeof document.startViewTransition === 'function'))
    ) {
      const [surfaceFrame] = await Promise.all([
        page.waitForFunction(() => {
          const doc = document.documentElement;
          if (doc.getAttribute('data-neoverse-page-transition') !== 'glide') return;
          const incoming = getComputedStyle(doc, '::view-transition-new(nv-page)');
          const outgoing = getComputedStyle(doc, '::view-transition-old(nv-page)');
          return {
            backgroundMode: doc.getAttribute('data-neoverse-page-background'),
            incomingDelay: incoming.animationDelay,
            outgoingAnimation: outgoing.animationName,
          };
        }),
        root.locator('[data-motion-page-variant="glide"]').click(),
      ]);
      expect(await surfaceFrame.jsonValue()).toMatchObject({
        backgroundMode: 'surface',
        incomingDelay: '0s',
        outgoingAnimation: 'nv-page-surface-glide-out',
      });
    }

    await root
      .locator('[data-motion-page-category]')
      .getByRole('radio', { name: 'Particle dissolve' })
      .click();
    await expect(root.locator('[data-motion-page-dissolve]')).toBeVisible();
    await expect(root.locator('[data-motion-page-stage]')).toHaveCount(0);
  });
});
