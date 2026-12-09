import { expect, test } from '../../support/e2e';

test.describe('declarative motion', () => {
  test('Vue declarative motion reveals scroll sections, replays stagger, toggles collapse, and morphs covers', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en#foundation-motion-declarative', {
      waitUntil: 'domcontentloaded',
    });

    const stage = page.locator('[data-contract-declarative-motion]');
    await expect(stage).toBeVisible();

    const firstReveal = stage.locator('[data-declarative-reveal-first]');
    await expect(firstReveal).toHaveAttribute('data-neoverse-reveal', /entering|visible/);

    const scroller = stage.locator('[data-declarative-scroll-root]');
    await scroller.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    const glassReveal = stage.locator('[data-declarative-reveal-glass]');
    await expect(glassReveal).toHaveAttribute('data-neoverse-reveal', /entering|visible/);

    const toggle = stage.locator('[data-declarative-collapse-toggle]');
    const panel = stage.locator('[data-declarative-collapse-panel]');
    await expect(panel).toBeHidden();
    await toggle.click();
    await expect(panel).toBeVisible();
    await toggle.click();
    await expect(panel).toBeHidden();

    const firstCard = stage.locator('[data-declarative-morph-card="orbit"]');
    await firstCard.click();
    const back = stage.locator('[data-declarative-morph-back]');
    await expect(back).toBeVisible();
    await expect(back).toBeFocused();
    await back.click();
    await expect(firstCard).toBeVisible();
  });

  test('React declarative motion adapters render visibly and toggle collapse without SSR hiding @desktop-baseline', async ({
    page,
  }) => {
    await page.goto('/react-fixture?theme=light&lang=en', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-contract-declarative-reveal]')).toBeVisible();
    await expect(page.locator('[data-contract-declarative-stagger]')).toBeVisible();

    const collapseBox = page.locator('[data-contract-declarative-collapse]');
    const toggle = collapseBox.locator('[data-declarative-collapse-toggle]');
    const panel = collapseBox.locator('[data-declarative-collapse-panel]');
    await expect(panel).toBeHidden();
    await toggle.click();
    await expect(panel).toBeVisible();
    await toggle.click();
    await expect(panel).toBeHidden();
  });
});
