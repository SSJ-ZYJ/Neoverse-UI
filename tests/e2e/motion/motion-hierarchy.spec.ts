import { expect, test } from '../../support/e2e';
import { expectSelectionRebound, requireViewTransition } from '../../support/motion';
import { compactToolbar, switchToChinese, usesDrawers } from '../../support/playground';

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

  test('without snapshots a language group moves together and can reverse before settling', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(document, 'startViewTransition', { value: undefined });
    });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/frame?theme=light&lang=zh#foundation-motion-playground');
    const stage = page.locator('[data-motion-width-stage]');
    await expect(stage).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const result = await stage.evaluate(async (group) => {
      const target = group.querySelector<HTMLElement>('[data-motion-width-target]');
      const toggle = document.querySelector<HTMLButtonElement>('[data-motion-locale]');
      if (!target || !toggle) throw new Error('Missing language controls');
      const width = () => target.getBoundingClientRect().width;
      const change = async () => {
        toggle.click();
        const frame = Promise.withResolvers<number>();
        requestAnimationFrame(frame.resolve);
        await frame.promise;
        const animation = target
          .getAnimations()
          .find(
            (entry) =>
              entry.effect instanceof KeyframeEffect &&
              entry.effect.getKeyframes().some((frame) => 'width' in frame),
          );
        if (!animation?.effect) throw new Error('Translated box skipped width motion');
        animation.pause();
        return animation;
      };
      const start = width();
      const forward = await change();
      forward.currentTime = Number(forward.effect?.getComputedTiming().endTime) / 3;
      const middle = width();
      const labels = Array.from(group.querySelectorAll('.ui-navigation-item__label'), (label) => {
        const style = getComputedStyle(label);
        return [style.whiteSpace, style.textOverflow, style.opacity];
      });
      const backward = await change();
      backward.currentTime = 0;
      const reversed = width();
      backward.finish();
      await backward.finished;
      return { start, middle, reversed, end: width(), labels };
    });
    expect(result.labels.length).toBeGreaterThan(0);
    for (const label of result.labels) expect(label).toEqual(['nowrap', 'clip', '1']);
    expect(result.middle).toBeGreaterThan(result.start + 1);
    expect(Math.abs(result.reversed - result.middle)).toBeLessThan(1);
    expect(Math.abs(result.end - result.start)).toBeLessThan(1);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('[data-motion-locale]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    expect(
      await stage.evaluate((group) =>
        Array.from(group.children).some((element) =>
          element
            .getAnimations()
            .some(
              (entry) =>
                entry.effect instanceof KeyframeEffect &&
                entry.effect.getKeyframes().some((frame) => 'width' in frame),
            ),
        ),
      ),
    ).toBe(false);
  });

  test('translated controls stay on one line through the last width change in either direction', async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?lang=zh&theme=light&fps=0#foundation-motion-page');
    const category = page.locator('[data-motion-page-category]');
    await expect(category).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const locale of ['en', 'zh-CN']) {
      const trigger =
        testInfo.project.name === 'mobile'
          ? page.locator('[data-playground-theme-control="cycle"] + button')
          : page
              .locator('[data-neoverse-layout-handoff="toolbar-language"] [role="radio"]')
              .nth(locale === 'en' ? 0 : 1);
      const result = await trigger.evaluate(async (button, lang) => {
        const groups = Array.from(
          document.querySelectorAll<HTMLElement>(
            '[data-playground-material-control="segments"], #foundation-motion-page [data-variant="text"]',
          ),
        ).filter((group) => group.offsetWidth);
        const labels = groups.flatMap((group) =>
          Array.from(group.querySelectorAll<HTMLElement>('.ui-segmented-control__label')),
        );
        const range = document.createRange();
        const wrapped = new Set<string>();
        const initial = groups.map((group) => group.offsetHeight);
        let heightChanged = false;
        if (!(button instanceof HTMLButtonElement)) throw new Error('Missing language toggle');
        button.click();
        do {
          await new Promise(requestAnimationFrame);
          if (groups.some((group, i) => group.offsetHeight !== initial[i])) heightChanged = true;
          for (const label of labels) {
            range.selectNodeContents(label);
            const rects = range.getClientRects();
            const first = rects[0];
            if (first && Array.from(rects).some((rect) => rect.top >= first.bottom)) {
              wrapped.add(label.textContent);
            }
          }
        } while (
          document.documentElement.lang !== lang ||
          groups.some((group) =>
            group
              .getAnimations({ subtree: true })
              .some(
                ({ effect }) =>
                  effect instanceof KeyframeEffect &&
                  effect.getKeyframes().some((key) => 'width' in key),
              ),
          )
        );
        return {
          wrapped: [...wrapped],
          heightChanged,
          clipped: labels
            .filter((label) => label.scrollWidth > label.clientWidth + 1)
            .map((label) => label.textContent),
        };
      }, locale);
      expect(result).toEqual({ wrapped: [], heightChanged: false, clipped: [] });
    }
  });

  test('system palette changes use live colors and stop immediately for reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
    await page.goto('/?theme=system&fps=0#foundation-motion-playground');
    await expect(page.locator('[data-motion-theme-reveal]')).toBeVisible();
    const root = page.locator('html');
    const color = () =>
      root.evaluate((node) =>
        getComputedStyle(node).getPropertyValue('--neoverse-color-surface-canvas'),
      );
    const light = await color();
    await page.emulateMedia({ colorScheme: 'dark' });
    const intermediate = await root.evaluate((node) => {
      const transition = node
        .getAnimations()
        .find(
          (entry) =>
            entry instanceof CSSTransition &&
            entry.transitionProperty === '--neoverse-color-surface-canvas',
        );
      if (!transition?.effect) throw new Error('The canvas palette jumped to its destination');
      transition.pause();
      transition.currentTime = Number(transition.effect.getTiming().duration) / 3;
      return getComputedStyle(node).getPropertyValue('--neoverse-color-surface-canvas');
    });
    expect(intermediate).not.toBe(light);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(root).toHaveCSS('transition-duration', '0s');
    await expect.poll(color).not.toBe(intermediate);
    expect(await color()).not.toBe(light);
    await page.emulateMedia({ colorScheme: 'light' });
    await expect.poll(color).toBe(light);
    await expect(root).toHaveCSS('transition-duration', '0s');
  });

  for (const [route, role, marker] of [
    ['controls-segmented-control', 'radiogroup', '.ui-segmented-control__slider'],
    ['data-display-tabs', 'tablist', '.ui-tabs__indicator'],
  ] as const) {
    test(`${role} keeps the selection aligned while labels shrink and grow`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(`/?lang=en&theme=light&fps=0#${route}`);
      const group = page.locator(`#${route}`).getByRole(role);
      const indicator = group.locator(marker);
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      await page.evaluate(() => document.fonts.ready);
      const buttons = group.getByRole(role === 'tablist' ? 'tab' : 'radio');
      await buttons.last().click();
      const mobile = compactToolbar(page);
      for (const lang of ['zh-CN', 'en']) {
        const measurement = await group.evaluateHandle((root, selector) => {
          const selected = root.querySelector('[aria-checked="true"], [aria-selected="true"]');
          const plate = root.querySelector(selector);
          if (!selected || !plate) throw new Error('Missing selection');
          const result = Promise.withResolvers<number>();
          const sample = () => {
            const widths = Array.from(root.querySelectorAll('button')).flatMap((button) =>
              button.getAnimations().filter(({ effect }) => {
                return effect instanceof KeyframeEffect && effect.getKeyframes()[0]?.width;
              }),
            );
            if (!widths.length) return;
            document.removeEventListener('neoverse-motion-start', sample);
            for (const motion of widths) {
              motion.pause();
              motion.currentTime = Number(motion.effect?.getTiming().duration) / 3;
            }
            // Read at layout delivery, before a delayed glide can catch up.
            const observer = new ResizeObserver(() => {
              observer.disconnect();
              const item = selected.getBoundingClientRect();
              const rect = plate.getBoundingClientRect();
              result.resolve(
                Math.max(Math.abs(item.left - rect.left), Math.abs(item.right - rect.right)),
              );
              for (const motion of widths) motion.finish();
            });
            observer.observe(selected);
          };
          document.addEventListener('neoverse-motion-start', sample);
          return () => result.promise;
        }, marker);
        if (lang === 'zh-CN') await switchToChinese(page, mobile);
        else {
          const toggle = mobile
            ? page.locator('[data-playground-theme-control="cycle"] + button')
            : page
                .locator('[data-neoverse-layout-handoff="toolbar-language"] [role="radio"]')
                .first();
          await toggle.click();
        }
        expect(await measurement.evaluate((read) => read())).toBeLessThanOrEqual(1);
        await measurement.dispose();
        await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-appearance-motion');
      }
      await expectSelectionRebound(indicator, () => buttons.last().press('Home'), 'x', 'translate');
    });
  }

  test('the active marker follows a translated control without a second flight', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?lang=en&material=solid&fps=0#controls-surface');
    const surface = page.locator('#controls-surface .ui-control-surface');
    await expect(surface.locator('.ui-control-surface__indicator')).toHaveAttribute(
      'data-ready',
      'true',
    );
    await page.evaluate(() => document.fonts.ready);
    const [offset] = await Promise.all([
      surface.evaluate(async (group) => {
        const link = group.querySelector('.ui-navigation-item--active');
        const marker = link?.querySelector('.ui-navigation-item__indicator');
        const indicator = group.querySelector('.ui-control-surface__indicator');
        if (!link || !marker || !indicator) throw new Error('Missing active destination');
        const measured = Promise.withResolvers<number>();
        const onResize = () => {
          const width = link
            .getAnimations()
            .find(
              (entry) =>
                entry.effect instanceof KeyframeEffect &&
                entry.effect.getKeyframes().some((frame) => 'width' in frame),
            );
          if (!width?.effect) return;
          document.removeEventListener('neoverse-motion-start', onResize);
          width.pause();
          width.currentTime = Number(width.effect.getTiming().duration) / 2;
          const observer = new ResizeObserver(() => {
            observer.disconnect();
            measured.resolve(
              Math.abs(
                marker.getBoundingClientRect().left - indicator.getBoundingClientRect().left,
              ),
            );
            width.finish();
          });
          observer.observe(link);
        };
        document.addEventListener('neoverse-motion-start', onResize);
        return measured.promise;
      }),
      switchToChinese(page, compactToolbar(page)),
    ]);
    expect(offset).toBeLessThan(1);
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
