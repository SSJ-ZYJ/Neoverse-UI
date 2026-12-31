import { expect, test } from '@playwright/test';
import { showInspector } from '../../support/playground';

for (const adapter of ['Vue', 'React'] as const) {
  test(`${adapter}: a small scroll eases the leading fade in and back out`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(
      adapter === 'Vue'
        ? '/playground?theme=light&material=glass#surfaces-scroll-area'
        : '/react-fixture?theme=light&material=glass',
    );
    const viewport = page
      .locator('[data-specimen-scroll-area], [data-react-adapter="UiScrollArea"]')
      .getByRole('region');
    await expect(viewport).toHaveCSS('mask-image', /linear-gradient/);
    const samples = await viewport.evaluate(async (node) => {
      await document.fonts.ready;
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
      const area = node.closest('[data-at-block-start]');
      if (!area) throw new Error('Missing scroll area');
      const mask = () => getComputedStyle(node).maskImage;
      const values = [mask()];
      for (const top of [2, 0]) {
        // Capture the transition at the adapter commit, before a slow paint can finish it.
        const changed = Promise.withResolvers<void>();
        const observer = new MutationObserver(() => changed.resolve());
        observer.observe(area, { attributeFilter: ['data-at-block-start'] });
        node.scrollTo({ top, behavior: 'instant' });
        await changed.promise;
        observer.disconnect();
        const transition = node
          .getAnimations()
          .find(
            (animation) =>
              animation instanceof CSSTransition &&
              animation.transitionProperty === '--ui-scroll-edge-block-start',
          );
        if (!transition?.effect) throw new Error('Missing leading edge transition');
        transition.pause();
        transition.currentTime = Number(transition.effect.getTiming().duration) / 2;
        values.push(mask());
        transition.finish();
        values.push(mask());
      }
      return values;
    });
    const [start, entering, scrolled, leaving, end] = samples;
    expect(start).not.toBe(scrolled);
    expect([start, scrolled]).not.toContain(entering);
    expect([start, scrolled]).not.toContain(leaving);
    expect(end).toBe(start);
  });
}

for (const name of ['button', 'icon-button']) {
  test(`${name} reverses loading inside a stable Glass plate`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(`/?theme=dark&lang=en&material=glass#controls-${name}`);
    const button = page.locator(`#controls-${name} .ui-${name}`);
    await expect(button).toBeEnabled();
    const inspector = await showInspector(page, testInfo.project.name === 'mobile');
    const loading = inspector.getByRole('switch', { name: 'Loading' });
    await loading.focus();
    const plate = () =>
      button.evaluate((node) => ({
        width: getComputedStyle(node).width,
        height: getComputedStyle(node).height,
        opacity: getComputedStyle(node).opacity,
        backdrop: getComputedStyle(node).backdropFilter,
        layer: getComputedStyle(node, '::before').backdropFilter,
      }));
    const initial = await plate();
    const spinner = button.locator(`.ui-${name}__spinner`);
    const icon = button.locator('.ui-button__leading-placeholder, .ui-icon-button__glyph');
    const changes = await icon.evaluateHandle((glyph) => {
      const changes: boolean[] = [];
      glyph.addEventListener('transitionrun', (event) => {
        if (event instanceof TransitionEvent && event.propertyName === 'opacity') {
          changes.push(glyph.closest('button')?.disabled ?? false);
        }
      });
      return changes;
    });
    await loading.press('Space');
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await expect(spinner).toBeVisible();
    await expect(icon).toHaveCSS('opacity', '0');
    expect(await plate()).toEqual(initial);
    await loading.press('Space');
    await expect(button).toBeEnabled();
    await expect(spinner).toHaveCount(0);
    await expect(icon).toHaveCSS('opacity', '1');
    expect(await changes.jsonValue()).toEqual([true, false]);
    expect(await plate()).toEqual(initial);
    await loading.press('Space');
    await loading.press('Space');
    await expect(button).toBeEnabled();
    await expect(spinner).toHaveCount(0);
    await expect(icon).toHaveCSS('opacity', '1');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loading.press('Space');
    await loading.press('Space');
    await expect(button).toBeEnabled();
    await expect(spinner).toHaveCount(0);
  });
}

test('avatar recovers from a broken replacement without losing its identity', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=en&material=frosted#data-display-avatar');
  const avatar = page.locator('[data-avatar-sample]');
  const initials = avatar.locator('.ui-avatar__fallback');
  await expect(initials).toHaveText('SSJ');
  const inspector = await showInspector(page, testInfo.project.name === 'mobile');
  const src = inspector.getByRole('textbox', { name: 'Image URL' });
  const picture = avatar.locator('img');
  const valid =
    'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><circle r="4"/></svg>';
  await src.fill(valid);
  await expect(picture).toHaveCSS('opacity', '1');
  await expect(initials).toHaveCSS('opacity', '0');
  await src.fill('data:image/png,broken');
  await expect(picture).toHaveCount(0);
  await expect(initials).toHaveCSS('opacity', '1');
  await expect(avatar).toHaveAccessibleName('Shenshijun');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await src.fill(valid);
  await expect(picture).toHaveCSS('opacity', '1');
  await src.fill('');
  await expect(initials).toHaveCSS('opacity', '1');
  await expect(picture).toHaveCount(0);
});
