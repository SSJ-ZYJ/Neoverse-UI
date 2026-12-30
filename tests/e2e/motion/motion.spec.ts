import type { Page } from '@playwright/test';
import { canHover, colorPixels, expect, expectNoPageOverflow, test } from '../../support/e2e';
import {
  capturePagePreset,
  expectEdgeSpringScroll,
  expectPageDissolveSwap,
  expectSharedDocumentTransition,
  observeStageResize,
  requireViewTransition,
} from '../../support/motion';
import { chooseOption, compactToolbar, showInspector } from '../../support/playground';

test.describe('motion', () => {
  test('horizontal dragging coasts and rebounds without changing the scroll range', async ({
    page,
    hasTouch,
  }) => {
    await expectEdgeSpringScroll(page, Boolean(hasTouch));
  });

  test('presence presets enter together, respect the selected fallback and replay independently', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/frame?theme=light&lang=en#motion');
    const profiles = page.locator('[data-motion-presence-fallback]').getByRole('radio');
    const specimens = page.locator('[data-motion-presence-specimen]');
    await expect(specimens.first()).toBeVisible();
    const names = await specimens.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('data-motion-presence-specimen')).sort(),
    );

    // WebKit may deliver transitionrun after a short transition has finished.
    // Read the browser's effects when Vue commits the new badges' classes.
    const starts = await page.locator('[data-motion-presence-grid]').evaluateHandle((initial) => {
      const frames: {
        name: string;
        delay: number | undefined;
        from: Record<string, string>;
        end: string;
      }[] = [];
      const seen = new WeakSet<Element>();
      const observer = new MutationObserver((records) => {
        for (const { target } of records) {
          if (!(target instanceof HTMLElement) || seen.has(target) || initial.contains(target))
            continue;
          const name = target.dataset.motionPresenceSpecimen;
          if (!name) continue;
          const effects = target.getAnimations().filter((a) => a instanceof CSSTransition);
          const fade = effects.find((a) => a.transitionProperty === 'opacity')?.effect;
          if (!(fade instanceof KeyframeEffect)) continue;
          seen.add(target);
          const from: Record<string, string> = {};
          for (const { effect, transitionProperty: key } of effects) {
            if (effect instanceof KeyframeEffect)
              from[key] = String(effect.getKeyframes()[0]?.[key]);
          }
          frames.push({
            name,
            delay: fade.getTiming().delay,
            from,
            end: String(fade.getKeyframes().at(-1)?.opacity),
          });
        }
      });
      observer.observe(document.body, { subtree: true, attributeFilter: ['class'] });
      return frames;
    });

    const buttons = {
      'no-filter': profiles.nth(1),
      'fade-only': profiles.last(),
      full: profiles.first(),
    };
    for (const [profile, button] of Object.entries(buttons)) {
      await button.click();
      await expect.poll(() => starts.evaluate((frames) => frames.length)).toBe(names.length);
      const batch = await starts.evaluate((frames) => frames.splice(0));
      expect(batch.map((frame) => frame.name).sort()).toEqual(names);
      for (const frame of batch) {
        expect(frame.delay, frame.name).toBe(0);
        expect([frame.from.opacity, frame.end], frame.name).toEqual(['0', '1']);
        if (profile !== 'full')
          expect(frame.from.filter ?? 'none', frame.name).toMatch(/^(none|blur\(0px\))$/);
        if (profile === 'fade-only') {
          expect(frame.from.scale ?? '1', frame.name).toBe('1');
          expect(frame.from.translate ?? 'none', frame.name).toBe('none');
          expect(frame.from.rotate ?? '0deg', frame.name).toBe('0deg');
        }
      }
      const veil = batch.find((frame) => frame.name === 'veil')?.from;
      expect(veil?.scale).toBe(profile === 'no-filter' ? '0.97' : '1');
      if (profile === 'full') expect(veil?.filter).toBe('blur(8px)');
    }
    await page.locator('[data-motion-presence-replay-specimen="veil"]').click();
    await expect
      .poll(() => starts.evaluate((frames) => frames.map((frame) => frame.name)))
      .toEqual(['veil']);
    await expect(page.locator('[data-motion-presence-specimen="veil"]')).toHaveCSS('opacity', '1');
  });

  test('replaying a hidden preset shows it again', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#motion');
    const toggle = page.locator('[data-motion-presence-toggle]');
    const specimen = page.locator('[data-motion-presence-specimen="bloom"]');

    await toggle.click();
    await expect(specimen).toHaveCount(0);

    await page.locator('[data-motion-presence-replay-specimen="bloom"]').click();
    await expect(specimen).toBeVisible();
  });

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`entrance replay and list reorder preserve every item with motion preference ${reducedMotion}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto('/frame?theme=light&lang=en#motion');
      const group = page.locator('[data-motion-presence-group]');
      const items = group.locator('[data-motion-presence-group-item]');
      await expect(items.first()).toBeVisible();
      const original = await items.allTextContents();
      expect(original.length).toBeGreaterThan(1);
      await page.locator('[data-motion-presence-replay]').click();
      await expect(items).toHaveText(original);
      for (const item of await items.all()) await expect(item).toBeVisible();
      for (const offset of [1, 2]) {
        await page.locator('[data-motion-presence-shuffle]').click();
        await expect(items).toHaveText([...original.slice(offset), ...original.slice(0, offset)]);
      }
    });
  }

  test('disclosure motion expands and collapses the mounted leaf list', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en&fps=0#foundation-motion-disclosure');
    const specimen = page.locator('#foundation-motion-disclosure');
    const list = specimen.locator('[data-motion-disclosure-list]');
    const toggle = specimen.locator('[data-motion-disclosure-toggle]');
    const animations = () => list.evaluate((element) => element.getAnimations().length);
    await expect(list).not.toHaveAttribute('hidden', '');

    const finalShift = await toggle.evaluate(async (element) => {
      if (!(element instanceof HTMLElement))
        throw new Error('The disclosure toggle must be an element');
      const list = document.getElementById(element.getAttribute('aria-controls') ?? '');
      const hint = list?.parentElement?.querySelector('p');
      element.click();
      await Promise.resolve();
      const animation = list?.getAnimations()[0];
      if (!animation?.effect || !hint) throw new Error('Missing disclosure exit or hint');
      const { endTime } = animation.effect.getComputedTiming();
      if (typeof endTime !== 'number') throw new Error('The disclosure exit must have a timed end');
      animation.pause();
      animation.currentTime = endTime - 0.01;
      const before = hint.getBoundingClientRect().top - element.getBoundingClientRect().top;
      animation.finish();
      await animation.finished;
      const after = hint.getBoundingClientRect().top - element.getBoundingClientRect().top;
      return Math.abs(after - before);
    });
    await expect(list).toHaveAttribute('inert', '');
    expect(finalShift).toBeLessThan(0.5);
    await expect(list).toHaveAttribute('hidden', '');
    await expect(list).toHaveAttribute('aria-hidden', 'true');

    await toggle.click();
    await expect(list).not.toHaveAttribute('hidden', '');
    await expect(list).not.toHaveAttribute('inert', '');
    await expect.poll(animations).toBe(0);
  });

  test('a language switch reflows the Transitions width group without wrapping its copy', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/?lang=en#foundation-motion-playground');
    const stage = page.locator('[data-motion-width-stage]');
    await expect(stage).toBeVisible();
    await stage.scrollIntoViewIfNeeded();
    const targets = stage.locator('[data-motion-width-target]');
    await expect(targets).toHaveCount(3);

    const measure = () =>
      targets.evaluateAll((elements) =>
        elements.map((element) => ({
          width: element.getBoundingClientRect().width,
          height: element.getBoundingClientRect().height,
        })),
      );
    const before = await measure();

    await page
      .locator('.playground-shell__toolbar')
      .getByRole('radiogroup', { name: 'Language', exact: true })
      .getByRole('radio', { name: '中文', exact: true })
      .check();

    await expect
      .poll(async () => (await measure()).map((box) => Math.round(box.width)).join(','))
      .not.toBe(before.map((box) => Math.round(box.width)).join(','));
    const after = await measure();
    after.forEach((box, index) => {
      expect(box.height).toBeLessThanOrEqual((before[index]?.height ?? 0) + 1);
    });
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expectNoPageOverflow(page);
  });
});

for (const path of ['/', '/frame'] as const) {
  test(`the Motion showcase on ${path} switches theme and language without resetting size`, async ({
    page,
  }) => {
    await page.goto(`${path}?theme=light&lang=en&fps=0#foundation-motion-playground`);
    const demo = page.locator('#foundation-motion-playground');
    const root = page.locator('html');
    const sample = demo.locator('[data-motion-size-sample="icon"]');
    await expect(sample).toHaveCSS('width', '28px');
    await demo.locator('[data-motion-size-control]').getByRole('radio', { name: 'Large' }).click();
    await expect(sample).toHaveCSS('width', '44px');

    await demo.locator('[data-motion-theme-reveal]').click();
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await demo.locator('[data-motion-theme-fade]').click();
    await expect(root).toHaveAttribute('data-theme', 'light');
    await demo.locator('[data-motion-locale]').click();
    await expect(root).toHaveAttribute('lang', 'zh-CN');
    await expect(demo.locator('[data-motion-size-sample="text"]')).toHaveText('示例操作');
    await expect(sample).toHaveCSS('width', '44px');
  });
}

test('translated actions resize and move without wrapping their labels', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=zh&fps=0#foundation-motion-playground');
  await requireViewTransition(page, 'snapshot');
  const specimen = page.locator('#foundation-motion-playground');
  await expect(specimen.getByRole('heading', { name: '切换动效', exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const sample = specimen.locator('[data-motion-size-sample="text"]');
  const icon = specimen.locator('[data-motion-size-sample="icon"]');
  const before = await sample.boundingBox();
  const iconBefore = await icon.boundingBox();
  if (!before || !iconBefore) throw new Error('Size samples are not laid out');

  const [frame] = await Promise.all([
    page.waitForFunction(() => {
      const root = document.documentElement;
      const snapshot = getComputedStyle(root, '::view-transition-old(root)');
      if (root.lang !== 'en' || snapshot.animationName === 'none') return;
      const selector = `#foundation-motion-playground :is(
        [data-motion-theme-reveal], [data-motion-theme-fade], [data-motion-locale],
        [data-motion-size-sample='text']
      ) .ui-button__content`;
      const range = document.createRange();
      const lines = Array.from(document.querySelectorAll(selector), (label) => {
        range.selectNodeContents(label);
        return range.getClientRects().length;
      });
      const text = document.querySelector('[data-motion-size-sample="text"]');
      const icon = document.querySelector('[data-motion-size-sample="icon"]');
      return {
        lines,
        width: text?.getBoundingClientRect().width,
        iconX: icon?.getBoundingClientRect().x,
      };
    }),
    specimen.locator('[data-motion-locale]').press('Enter'),
  ]);

  const during = await frame.jsonValue();
  if (!during) throw new Error('Localized size transition did not start');
  await expect.poll(() => sample.evaluate((element) => element.getAnimations().length)).toBe(0);
  const after = await sample.boundingBox();
  const iconAfter = await icon.boundingBox();
  if (!after || !iconAfter) throw new Error('Translated size samples are not laid out');
  expect(during.lines).toEqual([1, 1, 1, 1]);
  expect(during.width).toBeGreaterThanOrEqual(before.width - 1);
  expect(during.width).toBeLessThan(after.width - 1);
  expect(during.iconX).toBeLessThan(iconAfter.x - 1);
  expect(iconAfter.x).toBeGreaterThan(iconBefore.x);
  await expect(specimen.getByRole('heading', { name: 'Transitions', exact: true })).toBeVisible();
  await expectNoPageOverflow(page);
});

test('a larger text button keeps its label on one line throughout resize', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=en&fps=0#foundation-motion-playground');
  const sample = page.locator('[data-motion-size-sample="text"]');
  const large = page.locator('[data-motion-size-control]').getByRole('radio', { name: 'Large' });
  await expect(sample).toHaveCSS('height', '28px');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // The first WebKit paint after the keypress can outlast the entire resize.
  const frame = await sample.evaluateHandle((button) => {
    const label = button.querySelector('.ui-button__content');
    if (!label) throw new Error('Missing button label');
    const result: { height?: number; lines?: number } = {};
    const capture = () => {
      const animation = button
        .getAnimations()
        .find(
          ({ effect }) =>
            effect instanceof KeyframeEffect &&
            effect.getKeyframes().some((key) => 'height' in key),
        );
      if (!animation) return;
      document.removeEventListener('neoverse-motion-start', capture);
      animation.pause();
      animation.currentTime = 24;
      result.height = button.getBoundingClientRect().height;
      const range = document.createRange();
      range.selectNodeContents(label);
      result.lines = range.getClientRects().length;
      animation.finish();
    };
    document.addEventListener('neoverse-motion-start', capture);
    return result;
  });
  await large.press('Enter');
  await expect.poll(() => frame.evaluate((result) => result.height)).toBeDefined();
  const during = await frame.jsonValue();
  await frame.dispose();
  expect(during.height).toBeGreaterThan(28);
  expect(during.height).toBeLessThan(44);
  expect(during.lines).toBe(1);
  await expect(sample).toHaveCSS('height', '44px');
});

test('an indicator keeps its label on one line as the status changes', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=zh&fps=0#status-feedback-indicator');
  const inspector = await showInspector(page, testInfo.project.name === 'mobile');
  const selector = '#status-feedback-indicator .ui-status-indicator';
  const label = page.locator(`${selector} .ui-status-indicator__label`);
  await expect(label).toHaveText('空闲');

  const [frame] = await Promise.all([
    page.waitForFunction((target) => {
      const indicator = document.querySelector(target);
      if (!indicator) return;
      const label = indicator.querySelector('.ui-status-indicator__label');
      if (label?.textContent !== '性能下降') return;
      const resize = indicator
        .getAnimations()
        .find(
          ({ effect }) =>
            effect instanceof KeyframeEffect &&
            effect.getKeyframes().some((frame) => 'width' in frame),
        );
      if (!resize) return;
      resize.pause();
      resize.currentTime = 0;
      const range = document.createRange();
      range.selectNodeContents(label);
      const lines = range.getClientRects().length;
      resize.finish();
      return { lines };
    }, selector),
    chooseOption(inspector, 'status', '警告'),
  ]);

  expect(await frame.jsonValue()).toEqual({ lines: 1 });
  await expect(label).toHaveText('性能下降');
});

function pauseReveal(page: Page, time: number) {
  return page.waitForFunction((time) => {
    const reveal = document
      .getAnimations()
      .find((entry) => entry instanceof CSSAnimation && entry.animationName === 'nv-theme-reveal');
    if (!reveal) return null;
    reveal.pause();
    reveal.currentTime = time;
    return reveal;
  }, time);
}

test('a scrolled theme reveal starts at the pointer after its trigger closes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/frame?theme=light&lang=en#foundation-motion-playground');
  await requireViewTransition(page, 'mask');
  await page.addStyleTag({ content: 'body { padding-top: 120vh }' });
  const trigger = page.locator('[data-motion-theme-reveal]');
  await trigger.scrollIntoViewIfNeeded();
  const box = await trigger.boundingBox();
  if (!box) throw new Error('Missing reveal trigger');
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await trigger.evaluate((node) => node.addEventListener('click', () => node.remove(), true));
  const x = Math.round(box.x + 12);
  const y = Math.round(box.y + 10);
  const [run] = await Promise.all([pauseReveal(page, 160), page.mouse.click(x, y)]);
  await expect(trigger).toHaveCount(0);
  await expect(page.locator('html')).toHaveCSS(
    '--neoverse-appearance-reveal-center',
    `${x}px ${y}px`,
  );
  await run.evaluate((animation) => animation?.finish());
});

test('theme reveal stays clickable and reverses from its current edge', async ({
  page,
  hasTouch,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=en&fps=0#foundation-motion-playground');
  await requireViewTransition(page, 'mask');
  const reveal = page.locator('[data-motion-theme-reveal]');
  const large = page.locator('[data-motion-size-control]').getByRole('radio', { name: 'Large' });
  const clickReveal = () => (hasTouch ? reveal.tap() : reveal.click());
  const [first] = await Promise.all([pauseReveal(page, 320), clickReveal()]);
  // Click the actual control after scrolling/layout settles; the native
  // snapshot must not intercept it while the animation is paused.
  await large.click();
  await expect(large).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await reveal.scrollIntoViewIfNeeded();
  // Step the JS playback clock, not the browser-owned snapshot animation.
  // A slow software compositor can otherwise consume the whole reversal
  // before the first sample even though it continued from the correct edge.
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const playback = async () => {
    const before = await first.evaluate((animation) => Number(animation?.currentTime));
    await page.clock.runFor(48);
    return first.evaluate(
      (animation, before) => ({
        active: animation !== null && document.getAnimations().includes(animation),
        before,
        time: Number(animation?.currentTime),
      }),
      before,
    );
  };
  await clickReveal();
  const reversing = await playback();
  expect(reversing.active).toBe(true);
  expect(reversing.time).toBeLessThan(reversing.before);
  // The existing effect must continue from the paused edge, not restart at zero.
  expect(reversing.time).toBeGreaterThan(0);
  expect(reversing.time).toBeLessThanOrEqual(320);
  await clickReveal();
  const advancing = await playback();
  expect(advancing.active).toBe(true);
  expect(advancing.time).toBeGreaterThan(advancing.before);
  await clickReveal();
  const returning = await playback();
  expect(returning.active).toBe(true);
  expect(returning.time).toBeLessThan(returning.before);
  await page.clock.runFor(1000);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-appearance-live');
  await expect(page.locator('[data-motion-size-sample="icon"]')).toHaveCSS('width', '44px');
});

test('reversing from the toolbar does not replay Glass colors outside the reveal', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1474, height: 916 });
  await page.goto('/?theme=light&lang=zh&fps=0#foundation-motion-playground');
  await requireViewTransition(page, 'mask');
  await page.getByRole('radio', { name: '光学', exact: true }).click();
  const theme = page.locator('[data-playground-theme-control="segments"]');
  const panel = page.locator('#design-lab-inspector');
  const settled = await panel.evaluate((element) => getComputedStyle(element).backgroundColor);

  await theme.getByRole('radio', { name: '深色', exact: true }).click();
  await pauseReveal(page, 160);

  const [firstLightFrame] = await Promise.all([
    page.waitForFunction(() => {
      const panel = document.getElementById('design-lab-inspector');
      if (!panel || document.documentElement.dataset.theme !== 'light') return false;
      return getComputedStyle(panel).backgroundColor;
    }),
    theme.getByRole('radio', { name: '浅色', exact: true }).click(),
  ]);
  expect(await firstLightFrame.jsonValue()).toBe(settled);
  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-appearance-live');
});

test('the theme thumb blends into its pressed tint when reversing a reveal', async ({ page }) => {
  test.skip(
    compactToolbar(page) || !(await canHover(page)),
    'The thumb needs a wide toolbar and hover.',
  );
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/playground?theme=light&lang=en&fps=0');
  await requireViewTransition(page, 'mask');
  const theme = page.locator('[data-playground-theme-control="segments"]');
  const light = theme.getByRole('radio', { name: 'Light', exact: true });
  const thumb = theme.locator('.ui-segmented-control__slider');
  await theme.getByRole('radio', { name: 'Dark', exact: true }).press('Space');
  await pauseReveal(page, 320);

  // The reveal is paused; aim at the live button without waiting for snapshot frames.
  const target = await light.boundingBox();
  if (!target) throw new Error('The light theme button must be visible');
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
  const before = await thumb.evaluate((element) => getComputedStyle(element).backgroundColor);
  await page.mouse.down();
  await expect(thumb).toHaveAttribute('data-pressed', '');
  const pressed = await thumb.evaluate((element) => {
    const fill = () => getComputedStyle(element).backgroundColor;
    const transition = element
      .getAnimations()
      .find(
        (entry) =>
          entry instanceof CSSTransition && entry.transitionProperty === 'background-color',
      );
    if (!transition?.effect) return { start: fill(), middle: fill(), end: fill() };
    const { endTime } = transition.effect.getComputedTiming();
    if (typeof endTime !== 'number') throw new Error('The pressed tint must have a timed end');
    transition.pause();
    transition.currentTime = 0;
    const start = fill();
    transition.currentTime = endTime / 2;
    const middle = fill();
    transition.currentTime = endTime;
    const end = fill();
    transition.play();
    return { start, middle, end };
  });
  await page.mouse.up();
  await expect(light).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  // A paused oklab transition serializes differently from the resting
  // color(srgb) value; compare rendered pixels instead of strings.
  const [beforePixels, start, middle, end] = await colorPixels(page, [
    before,
    pressed.start,
    pressed.middle,
    pressed.end,
  ]);
  expect(start).toEqual(beforePixels);
  expect(middle).not.toEqual(start);
  // The feedback easing reaches the pressed tint before the midpoint, so the
  // meaningful end-to-end guarantee is that the tint actually changed.
  expect(end).not.toEqual(start);
});

const pagePresets = ['fade', 'glide', 'slide', 'push', 'depth', 'veil', 'curtain', 'iris', 'morph'];

test('page transitions switch presets, directions, and pages without overflowing', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/frame?theme=light&lang=en#foundation-motion-page');
  const specimen = page.locator('#foundation-motion-page');
  const stage = specimen.locator('[data-motion-page-stage]');

  await expect(stage).toContainText('Aurora Glass Surfaces');
  await expect(stage).toContainText('Edge tracking active');
  for (const variant of pagePresets) {
    await expect(specimen.locator(`[data-motion-page-variant="${variant}"]`)).toBeVisible();
  }

  await specimen.locator('[data-motion-page-variant="push"]').click();
  await expect(stage).toContainText('Spatial Motion Cadence');
  await expect(specimen).toContainText("variant: 'push'");
  await expect(specimen.locator('[data-motion-page-direction-hint]')).toHaveAttribute('hidden', '');

  await specimen.locator('[data-motion-page-next]').click();
  await expect(stage).toContainText('Interruptible Choreography');

  await specimen.locator('[data-motion-page-prev]').click();
  await expect(stage).toContainText('Spatial Motion Cadence');
  await expect(specimen).toContainText("direction: 'backward'");

  await specimen.locator('[data-motion-page-variant="morph"]').click();
  await expect(specimen.locator('[data-motion-page-direction-hint]')).not.toHaveAttribute(
    'hidden',
    '',
  );

  await expectNoPageOverflow(page);
});

test('a curtain reveals the new page with a mask over the entire surface', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/frame?theme=light&lang=en#foundation-motion-page');
  await requireViewTransition(page, 'mask');
  const specimen = page.locator('#foundation-motion-page');
  const curtain = await capturePagePreset(page, specimen, 'curtain');
  expect(curtain?.backgroundMode).toBe('surface');
  expect(curtain?.stageTargeted).toBe(true);
  expect(curtain?.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(curtain?.maskImage).toContain('linear-gradient');
});

test('scoped transitions, shared backdrops, and morph choreography preserve contracts and clean up', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/frame?theme=light&lang=en#foundation-motion-page');
  await requireViewTransition(page, 'snapshot');

  const specimen = page.locator('#foundation-motion-page');
  const stage = specimen.locator('[data-motion-page-stage]');

  const capturePreset = (variant: string) => capturePagePreset(page, specimen, variant);
  const push = await capturePreset('push');
  expect(push).toMatchObject({
    scope: 'region',
    direction: 'forward',
    backgroundMode: 'surface',
    animationName: 'nv-page-push-enter',
    stageTargeted: true,
    contentTargeted: false,
  });

  const glide = await capturePreset('glide');
  expect(glide).toMatchObject({
    animationName: 'nv-page-glide-in',
    backgroundMode: 'shared',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    contentTargeted: true,
    stageTargeted: false,
  });
  expect(glide?.delay).toBeGreaterThan(0);

  await specimen
    .locator('[data-motion-page-background]')
    .getByRole('radio', { name: 'Distinct', exact: true })
    .click();
  expect(await capturePreset('glide')).toMatchObject({
    backgroundMode: 'surface',
    stageTargeted: true,
  });

  await specimen
    .locator('[data-motion-page-background]')
    .getByRole('radio', { name: 'Same canvas', exact: true })
    .click();
  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-view-transitioning');
  const resize = await observeStageResize(stage);
  const morph = await capturePreset('morph');
  expect(morph?.backgroundMode).toBe('shared');
  expect(morph?.contentTargeted).toBe(true);
  expect(morph?.figureName).toBe('nv-morph-stage-figure');
  expect(morph?.morphGroupDuration).toBeGreaterThan(0);
  await expect.poll(async () => (await resize.jsonValue()).heightDelta).toBeGreaterThan(40);
  await resize.dispose();

  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-view-transitioning');
  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-page-transition');
  await expect(stage).not.toHaveAttribute('data-neoverse-page-target');
  await expect(specimen.locator('[data-motion-page-figure]')).toHaveCSS(
    'view-transition-name',
    'none',
  );
  await expectSharedDocumentTransition(page, specimen);
});

test('page transitions honor reduced motion immediately across every preset', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/frame?theme=light&lang=en#foundation-motion-page');
  const specimen = page.locator('#foundation-motion-page');
  const stage = specimen.locator('[data-motion-page-stage]');

  await specimen.locator('[data-motion-page-variant="veil"]').click();
  await expect(stage).toContainText('Spatial Motion Cadence');
  await specimen.locator('[data-motion-page-variant="morph"]').click();
  await expect(stage).toContainText('Interruptible Choreography');
  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-view-transitioning');
  await expect(stage).not.toHaveAttribute('data-neoverse-page-target');
});

test('page dissolve swaps the specimen and clears the particle layer', async ({ page }) => {
  await expectPageDissolveSwap(page);
});

test('page dissolve honors reduced motion without keeping a particle layer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expectPageDissolveSwap(page);
});

test('React presence removes a canceled exit and returns the region on show', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/react-fixture?theme=light&lang=en');
  const presence = page.locator('[data-react-adapter="UiPresence"]');
  const toggle = page.locator('[data-react-presence-toggle]');

  await presence.evaluate((node) =>
    node.style.setProperty('--neoverse-motion-exit-duration', '10s'),
  );
  await toggle.click();
  await expect(presence).toHaveAttribute('inert', '');
  await presence.evaluate((node) => node.getAnimations()[0]?.cancel());
  await expect(presence).toHaveCount(0, { timeout: 1000 });
  await toggle.click();
  await expect(presence).toBeVisible();
  await expect(presence).not.toHaveAttribute('inert');
});
