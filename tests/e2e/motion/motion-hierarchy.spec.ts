import { expect, test } from '../../support/e2e';
import { requireViewTransition } from '../../support/motion';
import { usesDrawers } from '../../support/playground';

test.describe('motion hierarchy and distinct surfaces', () => {
  test('distinct surface transitions cross-composite without enter delay gaps and run inline on the page stage', async ({
    page,
  }) => {
    const drawer = usesDrawers(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en#foundation-motion-page', {
      waitUntil: 'domcontentloaded',
    });

    if (drawer) await page.locator('[data-playground-nav-trigger]').click();
    const navSection = page.locator(
      '[data-playground-navigation] section[aria-labelledby="explorer-family-motion"]',
    );
    await expect(navSection).toBeVisible();
    await expect(navSection.locator('a[href="#foundation-motion-page"]')).toBeVisible();
    if (drawer) await page.keyboard.press('Escape');

    await requireViewTransition(page, 'mask');

    const root = page.locator('#foundation-motion-page');
    await root
      .locator('[data-motion-page-background]')
      .getByRole('radio', { name: 'Distinct' })
      .click();
    const stage = root.locator('[data-motion-page-stage]');
    const card = stage.locator('[data-motion-page-card]');
    for (const variant of ['fade', 'glide', 'curtain']) {
      const button = root.locator(`[data-motion-page-variant="${variant}"]`);
      const previous = await card.getAttribute('data-motion-page-card');
      await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-view-transitioning');
      const [frame] = await Promise.all([
        page.waitForFunction((preset) => {
          const doc = document.documentElement;
          if (doc.dataset.neoversePageTransition !== preset) return;
          const incoming = getComputedStyle(doc, '::view-transition-new(nv-page)');
          if (incoming.animationName === 'none') return;
          const outgoing = getComputedStyle(doc, '::view-transition-old(nv-page)');
          const animation = document
            .getAnimations()
            .find(
              (entry) =>
                entry instanceof CSSAnimation && entry.animationName === outgoing.animationName,
            );
          if (outgoing.animationName !== 'none' && !(animation?.effect instanceof KeyframeEffect))
            return;
          const frames =
            animation?.effect instanceof KeyframeEffect ? animation.effect.getKeyframes() : [];
          return {
            background: doc.dataset.neoversePageBackground,
            delay: Number.parseFloat(incoming.animationDelay),
            minimumOpacity: Math.min(
              Number(outgoing.opacity),
              ...frames.map((key) => Number(key.opacity ?? 1)),
            ),
            moves: frames.some((key) => key.transform && key.transform !== 'none'),
          };
        }, variant),
        button.click(),
      ]);
      const result = await frame.jsonValue();
      await expect(card).not.toHaveAttribute('data-motion-page-card', previous ?? '');
      expect(result?.background).toBe('surface');
      if (variant === 'curtain') {
        expect(result?.minimumOpacity).toBeGreaterThan(0);
        expect(result?.minimumOpacity).toBeLessThan(1);
      } else {
        expect(result).toMatchObject({ delay: 0, minimumOpacity: 1, moves: variant === 'glide' });
      }
    }
    await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-view-transitioning');
    await expect(stage.locator('[data-page-background="surface"]')).toBeVisible();

    await root
      .locator('[data-motion-page-category]')
      .getByRole('radio', { name: 'Particle dissolve' })
      .click();
    await expect(root.locator('[data-motion-page-dissolve]')).toBeVisible();
    await expect(root.locator('[data-motion-page-stage]')).toHaveCount(0);
  });

  test('without animated masks the theme fades and the curtain glides to the next page', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(CSS, 'registerProperty', { value: undefined });
    });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en&fps=0#foundation-motion-playground');
    await requireViewTransition(page, 'snapshot');
    const root = page.locator('html');
    await Promise.all([
      page.waitForFunction(() =>
        document
          .getAnimations()
          .some(
            (entry) =>
              entry instanceof CSSAnimation && entry.animationName === 'nv-appearance-fade',
          ),
      ),
      page.locator('[data-motion-theme-reveal]').click(),
    ]);
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(root).not.toHaveAttribute('data-neoverse-appearance-motion');

    await page.goto('/frame?theme=light&lang=en#foundation-motion-page');
    const stage = page.locator('[data-motion-page-stage]');
    const card = stage.locator('[data-motion-page-card]');
    const previous = await card.getAttribute('data-motion-page-card');
    await Promise.all([
      page.waitForFunction(() =>
        document
          .getAnimations()
          .some(
            (entry) => entry instanceof CSSAnimation && entry.animationName === 'nv-page-glide-in',
          ),
      ),
      page.locator('[data-motion-page-variant="curtain"]').click(),
    ]);
    await expect(card).not.toHaveAttribute('data-motion-page-card', previous ?? '');
    await expect(root).not.toHaveAttribute('data-neoverse-view-transitioning');
    await expect(stage).not.toHaveAttribute('data-neoverse-page-target');
  });

  test('without snapshots each page preset animates the new surface and releases it', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(document, 'startViewTransition', { value: undefined });
    });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/frame?theme=light&lang=en#foundation-motion-page');
    const root = page.locator('#foundation-motion-page');
    await root.locator('[data-motion-page-background] [role="radio"]').last().click();
    const stage = root.locator('[data-motion-page-stage]');
    const card = stage.locator('[data-motion-page-card]');
    await expect(card).toHaveAttribute('data-page-background', 'surface');
    // A height change uses resize choreography instead of the preset's entrance.
    await stage.evaluate((node) => {
      node.style.height = `${node.getBoundingClientRect().height}px`;
    });
    for (const variant of ['fade', 'glide', 'curtain']) {
      const previous = await card.getAttribute('data-motion-page-card');
      const [animation] = await Promise.all([
        page.waitForFunction(() => {
          const stage = document.querySelector('[data-motion-page-stage]');
          return stage?.getAnimations().find((entry) => !(entry instanceof CSSTransition));
        }),
        root.locator(`[data-motion-page-variant="${variant}"]`).click(),
      ]);
      const [start, end] = await animation.evaluate(async (entry) => {
        if (!(entry?.effect instanceof KeyframeEffect)) throw new Error('Missing entrance effect');
        const frames = entry.effect.getKeyframes();
        await entry.finished;
        return [frames[0], frames.at(-1)];
      });
      if (variant === 'curtain') {
        expect(start?.clipPath).toContain('100%');
        expect(end?.clipPath).not.toContain('100%');
      } else {
        expect(Number(start?.opacity)).toBe(0);
        expect(Number(end?.opacity)).toBe(1);
        if (variant === 'glide') expect(start?.transform).not.toBe(end?.transform);
      }
      await expect(card).not.toHaveAttribute('data-motion-page-card', previous ?? '');
      await expect(stage).toBeVisible();
      await expect(stage).toHaveCSS('clip-path', 'none');
      await expect(stage).toHaveCSS('opacity', '1');
      await expect(stage).toHaveCSS('transform', 'none');
    }
  });

  test('motion token track animations move the curve cursor via WAAPI transform without SVG geometry repaints', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=dark&material=glass&lang=en&fps=0#foundation-motion', {
      waitUntil: 'domcontentloaded',
    });
    const card = page.locator('[data-motion-token="easings-accelerate"]');
    await card.waitFor({ state: 'visible' });
    await page.waitForTimeout(900);
    await card.click();

    const cursor = card.locator('.motion-token-card__cursor');
    const puck = card.locator('.motion-token-card__puck');
    await expect(cursor).toBeVisible();
    // Geometry attributes stay fixed at the origin; only transform animates.
    await expect(cursor).toHaveAttribute('cx', '8');
    await expect(cursor).toHaveAttribute('cy', '56');

    await expect
      .poll(async () =>
        cursor.evaluate((el) => {
          const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform);
          return [Number(matrix.e.toFixed(1)), Number(matrix.f.toFixed(1))];
        }),
      )
      .toEqual([64, -48]);
    await expect
      .poll(() =>
        puck.evaluate((el) => {
          const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform);
          return Math.round(matrix.e);
        }),
      )
      .toBeGreaterThan(50);
  });
});
