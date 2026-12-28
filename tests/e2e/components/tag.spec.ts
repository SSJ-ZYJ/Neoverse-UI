import { measureContrast } from '../../support/contrast';
import { adapters, expect, test } from '../../support/e2e';
import { chooseOption, showInspector } from '../../support/playground';

for (const theme of ['light', 'dark']) {
  test(`${theme}: semantic tags keep distinct, readable text and fills`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/?theme=${theme}&lang=en#status-feedback-tag`);
    const tag = page.locator('#status-feedback-tag .ui-tag').first();
    await expect(tag).toBeVisible();
    const read = async () => {
      await expect(tag).toHaveCSS('border-width', '0px');
      await expect(tag).toHaveCSS('box-shadow', 'none');
      const [sample] = await page.evaluate(measureContrast, [
        '#status-feedback-tag .ui-tag__label',
      ]);
      expect(sample?.ratio).toBeGreaterThanOrEqual(4.5);
      return tag.evaluate((element) => {
        const style = getComputedStyle(element);
        return { ink: style.color, fill: style.backgroundColor, width: style.width };
      });
    };
    const neutral = await read();
    const restInks = new Set([neutral.ink]);
    const restFills = new Set([neutral.fill]);
    const selectedInks = new Set<string>();
    const selectedFills = new Set<string>();
    const inspector = await showInspector(page, testInfo.project.name === 'mobile');
    const selected = inspector.getByRole('switch', { name: 'Selected' });
    for (const label of ['Info', 'Success', 'Warning', 'Danger']) {
      await chooseOption(inspector, 'variant', label);
      await expect(tag).toHaveAttribute('data-variant', label.toLowerCase());
      const rest = await read();
      restInks.add(rest.ink);
      restFills.add(rest.fill);
      await selected.press('Space');
      await expect(tag).toHaveAttribute('data-selected', 'true');
      const active = await read();
      expect(active.fill).not.toBe(rest.fill);
      expect(active.width).toBe(rest.width);
      selectedInks.add(active.ink);
      selectedFills.add(active.fill);
      await selected.press('Space');
      await expect(tag).not.toHaveAttribute('data-selected', 'true');
    }
    expect(restInks.size).toBe(5);
    expect(restFills.size).toBe(5);
    expect(selectedInks.size).toBe(4);
    expect(selectedFills.size).toBe(4);
  });
}

test('selecting and clearing a tag animates the dot, label and fill together', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=dark&lang=en#status-feedback-tag');
  const tag = page.locator('#status-feedback-tag .ui-tag').first();
  const action = tag.locator('.ui-tag__action');
  await action.scrollIntoViewIfNeeded();
  const changes = await tag.evaluateHandle((element) => {
    const seen = new Set<string>();
    element.addEventListener('transitionrun', (event) => {
      if (event instanceof TransitionEvent) {
        seen.add([event.pseudoElement, event.propertyName].join(' ').trim());
      }
    });
    return seen;
  });
  for (const pressed of ['true', 'false']) {
    await action.press('Space');
    await expect(action).toHaveAttribute('aria-pressed', pressed);
    await expect
      .poll(() => changes.evaluate((seen) => [...seen]))
      .toEqual(
        expect.arrayContaining([
          '::after opacity',
          '::after transform',
          'translate',
          'background-color',
        ]),
      );
    await tag.evaluate((el) =>
      Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
    );
    await changes.evaluate((seen) => seen.clear());
  }
});

for (const adapter of adapters) {
  test(`${adapter.name}: a closing tag keeps its slot and stops accepting input`, async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const vue = adapter.name === 'Vue';
    await page.goto(vue ? '/?theme=dark&lang=en#status-feedback-tag' : adapter.url('dark'));
    const scope = page.locator(vue ? '#status-feedback-tag' : '[data-react-adapter="UiTag"]');
    const tag = scope.locator('.ui-tag').filter({ hasText: 'Design' });
    const remove = tag.locator('.ui-tag__remove');
    await remove.scrollIntoViewIfNeeded();
    await expect(tag).toHaveCSS('opacity', '1');
    const frames = await tag.evaluateHandle((element) => {
      const exits: { inert: boolean; opacity: number; scale: number; width: string }[] = [];
      const width = getComputedStyle(element).width;
      const sibling = element.nextElementSibling;
      const positions: number[] = [];
      if (sibling) {
        element.parentElement?.addEventListener('neoverse-motion-start', () => {
          if (element.isConnected) return;
          const move = sibling.getAnimations().find((a) => a.playState === 'running');
          if (!move?.effect) return;
          const time = move.currentTime;
          for (const fraction of [0, 0.5, 1]) {
            move.currentTime = Number(move.effect.getTiming().duration) * fraction;
            positions.push(sibling.getBoundingClientRect().left);
          }
          move.currentTime = time;
        });
      }
      // Sample on the exit commit, before a delayed animationstart can race removal.
      new MutationObserver(() => {
        if (!element.hasAttribute('inert')) return;
        const exit = element
          .getAnimations()
          .find((a) => a instanceof CSSAnimation && a.animationName === 'nv-vanish');
        if (!exit?.effect) return;
        const time = exit.currentTime;
        // At the midpoint a late-accelerating fade still looks almost stationary.
        exit.currentTime = Number(exit.effect.getTiming().duration) / 2;
        const style = getComputedStyle(element);
        exits.push({
          inert: element.hasAttribute('inert'),
          opacity: Number(style.opacity),
          scale: Number(style.scale),
          width: style.width,
        });
        exit.currentTime = time;
      }).observe(element, { attributeFilter: ['inert'] });
      return { width, exits, positions };
    });
    if (hasTouch) await remove.tap();
    else await remove.click();
    await expect(tag).toHaveCount(0);
    const { exits, width, positions } = await frames.jsonValue();
    expect(exits).toHaveLength(1);
    expect(exits[0]).toMatchObject({ inert: true, width });
    expect(exits[0]?.opacity).toBeGreaterThan(0.25);
    expect(exits[0]?.opacity).toBeLessThan(0.75);
    expect(exits[0]?.scale).toBeLessThan(0.96);
    if (vue) {
      await scope.getByRole('button', { name: 'Restore tag' }).click();
      await expect(tag).toHaveCSS('opacity', '1');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await remove.press('Enter');
      await expect(scope.getByRole('button', { name: 'Restore tag' })).toBeVisible();
    } else {
      await expect(scope.locator('.ui-tag')).toHaveText('Motion');
      expect(positions).toHaveLength(3);
      expect(positions[1]).toBeLessThan(positions[0] ?? 0);
      expect(positions[1]).toBeGreaterThan(positions[2] ?? 0);
    }
  });
}

test('gallery filters change selection without shifting adjacent tags', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?theme=dark&material=glass&lang=zh#composition-media-gallery');
  const tags = page.locator('#composition-media-gallery .ui-tag');
  const actions = tags.locator('.ui-tag__action');
  await expect(actions.first()).toHaveAttribute('aria-pressed', 'true');
  await actions.first().scrollIntoViewIfNeeded();
  const before = await tags.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().width),
  );
  await actions.nth(1).press('Space');
  await expect(actions.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(actions.first()).toHaveAttribute('aria-pressed', 'false');
  await expect(actions.nth(1)).toHaveCSS('outline-style', 'solid');
  await expect(actions.nth(1).locator('.ui-tag__label')).toHaveCSS('transition-property', 'none');
  await expect(tags.nth(1)).toHaveCSS('border-width', '0px');
  await expect(tags.nth(1)).toHaveCSS('box-shadow', 'none');
  expect(
    await tags.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width)),
  ).toEqual(before);
});

test('after clearing a gallery filter, Escape returns the preview to its thumbnail and button', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=dark&material=glass&lang=en#composition-media-gallery');
  const scene = page.locator('[data-composition-scene="media-gallery"]');
  const tags = scene.locator('.ui-tag__action');
  const cards = scene.locator('[data-gallery-card]');
  await tags.nth(1).press('Space');
  await expect(cards).toHaveCount(2);
  const slides = scene.locator('[aria-roledescription="slide"] img');
  await expect(slides).toHaveCount(2);
  await expect(slides.last()).toHaveAttribute(
    'src',
    (await cards.last().locator('img').getAttribute('src')) ?? '',
  );
  await tags.first().press('Space');
  await expect(cards).toHaveCount(4);
  await expect(slides).toHaveCount(4);

  const card = cards.nth(1);
  const origin = card.locator('img');
  const button = card.getByRole('button');
  await card.scrollIntoViewIfNeeded();
  await origin.evaluate((image: HTMLImageElement) => image.decode());
  await button.press('Enter');
  const dialog = scene.locator('dialog');
  await expect(dialog).toBeVisible();
  await expect(origin).toHaveCSS('opacity', '0');
  await expect(dialog).not.toHaveAttribute('data-neoverse-image-preview-moving', '');

  const departure = await dialog.evaluateHandle((element) => {
    const state = { returning: false };
    new MutationObserver(() => {
      if (!element.matches(':modal[data-neoverse-closing]')) return;
      const photo = element.querySelector('img');
      state.returning = !!photo?.getAnimations().some((animation) => {
        if (!(animation.effect instanceof KeyframeEffect)) return false;
        const frames = animation.effect.getKeyframes();
        return frames[0]?.transform !== frames.at(-1)?.transform;
      });
    }).observe(element, { attributeFilter: ['data-neoverse-closing'] });
    return state;
  });
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  expect(await departure.jsonValue()).toEqual({ returning: true });
  await expect(origin).toHaveCSS('opacity', '1');
  await expect(button).toBeFocused();
});
