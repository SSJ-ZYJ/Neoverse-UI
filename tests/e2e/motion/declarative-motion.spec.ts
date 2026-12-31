import { expect, test } from '../../support/e2e';

test.describe('declarative motion', () => {
  for (const variant of ['standard', 'compact']) {
    test(`${variant} Dock reveals foreground once without fading glass or losing focus`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('/frame?theme=light&lang=en&material=glass#dock');
      const dock = page.locator(`[data-dock-specimen="${variant}"] nav`);
      const line = dock.locator('.ui-control-surface__indicator [data-neoverse-content-reveal]');
      await expect(line).toBeVisible();
      const radio = dock.getByRole('radio').first();
      await radio.focus();
      const sample = await dock.evaluate((root) => {
        const marker = '[data-neoverse-content-reveal]';
        const targets = Array.from(root.querySelectorAll(marker));
        const inner = root.querySelector('[role="radio"] span');
        if (!inner) throw new Error('Missing option label');
        inner.setAttribute('data-neoverse-content-reveal', '');
        const quiet = targets.every((node) => getComputedStyle(node).animationName === 'none');
        root.setAttribute('data-neoverse-motion-content', '');
        root.style.setProperty('--neoverse-motion-enter-duration', '10s');
        root.classList.add('nv-appear');
        const fading = Array.from(root.querySelectorAll('*')).filter(
          (node) => getComputedStyle(node).animationName === 'nv-content-in',
        );
        const result = {
          quiet,
          once: fading.length === targets.length && targets.every((node) => fading.includes(node)),
          links: root.querySelectorAll(`a ${marker}`).length,
          options: root.querySelectorAll(`[role="radio"]${marker}`).length,
          shell: getComputedStyle(root).opacity,
          plate: root.querySelector('.ui-dock__selection')?.closest(marker) !== null,
          group: root.querySelector('[role="radiogroup"]')?.closest(marker) !== null,
        };
        root.classList.remove('nv-appear');
        inner.removeAttribute('data-neoverse-content-reveal');
        return result;
      });
      expect(sample).toEqual({
        quiet: true,
        once: true,
        links: 4,
        options: 2,
        shell: '1',
        plate: false,
        group: false,
      });
      await expect(radio).toBeFocused();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await dock.evaluate((node) => node.classList.add('nv-appear'));
      await radio.press('ArrowRight');
      await expect(dock.getByRole('radio').last()).toBeFocused();
      await expect(dock.getByRole('radio').last()).toBeChecked();
      await expect
        .poll(() =>
          dock.evaluate((node) =>
            Array.from(node.querySelectorAll('[data-neoverse-content-reveal]')).every((item) => {
              const style = getComputedStyle(item);
              return style.opacity === '1' && style.animationName === 'none';
            }),
          ),
        )
        .toBe(true);
      await expect
        .poll(() =>
          line.evaluate((node) => {
            const active = node.closest('nav')?.querySelector('[aria-current="page"]');
            if (!active) throw new Error('Missing active destination');
            const center = (el: Element) => {
              const rect = el.getBoundingClientRect();
              return rect.left + rect.width / 2;
            };
            return Math.abs(center(active) - center(node));
          }),
        )
        .toBeLessThan(1);
    });
  }

  test('outgoing content cannot take focus and fades without dimming its surface @desktop-baseline', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/frame?theme=light&lang=en#motion');
    const toggle = page.locator('[data-motion-presence-toggle]');
    const branch = page.locator('[data-contract-presence-content]');
    const action = branch.getByRole('button', { includeHidden: true });
    const preset = page.locator('[data-motion-presence-specimen="fade"]');
    await page.locator('[data-motion-presence-grid]').evaluate((grid) => {
      grid.style.setProperty('--neoverse-motion-exit-duration', '10s');
    });
    await toggle.click();
    await expect(preset).toHaveAttribute('inert', '');
    await expect(branch).toHaveAttribute('inert', '');
    await action.focus();
    await expect(action).not.toBeFocused();
    const frame = await branch.evaluate((root) => {
      const foreground = root.querySelectorAll('[data-neoverse-content-reveal]');
      const opacity = Array.from(foreground, (node) => {
        const fade = node
          .getAnimations()
          .find((animation) =>
            (animation.effect as KeyframeEffect).getKeyframes().some((key) => 'opacity' in key),
          );
        if (!fade) throw new Error('Expected a foreground fade');
        fade.pause();
        fade.currentTime = Number(fade.effect?.getTiming().duration) / 2;
        return Number(getComputedStyle(node).opacity);
      });
      return { surface: getComputedStyle(root).opacity, opacity };
    });
    expect(frame.surface).toBe('1');
    expect(frame.opacity).toHaveLength(3);
    for (const opacity of frame.opacity) {
      expect(opacity).toBeGreaterThan(0);
      expect(opacity).toBeLessThan(1);
    }
    await toggle.click();
    await expect(branch).not.toHaveAttribute('inert');
    await action.focus();
    await expect(action).toBeFocused();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await toggle.click();
    await expect(branch).toHaveCount(0, { timeout: 1000 });
  });

  for (const adapter of ['Vue', 'React'] as const) {
    test(`${adapter}: native disclosure moves through intermediate heights in both directions`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(
        adapter === 'Vue'
          ? '/frame?theme=dark&lang=en#data-display-disclosure'
          : '/react-fixture?theme=dark&lang=en',
      );
      const disclosure = page.locator('.ui-disclosure').first();
      await disclosure.scrollIntoViewIfNeeded();
      // Hold the real size transition halfway from its first style update.
      // Pseudo-element animations are not exposed by getAnimations() everywhere.
      await disclosure.evaluate((element) =>
        element.style.setProperty('--neoverse-motion-spatial-easing', 'steps(1, jump-both)'),
      );
      const height = () => disclosure.evaluate((element) => element.getBoundingClientRect().height);
      const toggle = () =>
        disclosure.evaluate((element) => {
          element.querySelector('summary')?.click();
          return element.getBoundingClientRect().height;
        });
      const closed = await height();
      const open = await toggle();
      expect(open).toBeGreaterThan(closed);
      expect(await toggle()).toBe(closed);

      await page.emulateMedia({ reducedMotion: 'no-preference' });
      for (const target of [open, closed]) {
        const intermediate = await toggle();
        expect(intermediate).toBeGreaterThan(closed);
        expect(intermediate).toBeLessThan(open);
        await expect.poll(height).toBeCloseTo(target, 1);
      }
      await expect(disclosure.locator('.ui-disclosure__content')).toBeHidden();
    });
  }

  test('Vue declarative motion reveals scroll sections, replays stagger, toggles collapse, and morphs covers', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/playground?theme=light&lang=en#foundation-motion-declarative');

    const stage = page.locator('[data-contract-declarative-motion]');
    await expect(stage).toBeVisible();

    const firstReveal = stage.locator('[data-declarative-reveal-first]');
    await expect(firstReveal).toHaveAttribute('data-neoverse-reveal', 'visible');

    const scroller = stage.locator('[data-declarative-scroll-root]');
    // A section eight times the height of its scroller can never be 15% visible.
    const height = await scroller.evaluate((el) => el.clientHeight);
    await firstReveal.evaluate((el, height) => {
      el.style.minHeight = `${height * 8}px`;
      // The desktop cards fit in one row. Leave enough travel to exit completely.
      el.style.marginBlockEnd = `${height}px`;
      el.style.setProperty('--neoverse-motion-enter-delay', '10s');
      el.tabIndex = -1;
    }, height);
    await scroller.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }));
    const glassReveal = stage.locator('[data-declarative-reveal-glass]');
    await expect(glassReveal).toHaveAttribute('data-neoverse-reveal', /entering|visible/);
    await expect(firstReveal).toHaveAttribute('data-neoverse-reveal', 'pending');
    await expect(firstReveal).toHaveCSS('opacity', '0');
    await scroller.evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(firstReveal).toHaveAttribute('data-neoverse-reveal', 'entering');
    await expect(firstReveal).toHaveCSS('opacity', '0');
    await firstReveal.focus();
    await expect(firstReveal).toBeFocused();
    await expect(firstReveal).toHaveCSS('opacity', '1');
    await expect(firstReveal).toHaveAttribute('data-neoverse-reveal', 'visible');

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
