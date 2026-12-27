import { expect, type Locator, type Page, test } from '@playwright/test';
import { withPointerDrag } from './e2e';

/** Pull both ends of a real scroller, then release an in-range swipe to coast */
export async function expectEdgeSpringScroll(page: Page, hasTouch: boolean) {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/frame?theme=light&lang=en#foundation-motion-playground');
  const strip = page.locator('[data-motion-edge-scroller]');
  await strip.scrollIntoViewIfNeeded();
  const box = await strip.boundingBox();
  if (!box) throw new Error('The horizontal strip must be visible');
  const y = box.y + box.height / 2;
  const left = { x: box.x + 16, y };
  const right = { x: box.x + box.width - 16, y };
  const measure = () =>
    strip.evaluate((element) => {
      const content = element.querySelector('[data-motion-edge-content]');
      if (!content) throw new Error('Missing inner strip');
      return {
        width: element.scrollWidth,
        viewport: element.clientWidth,
        scroll: element.scrollLeft,
        offset: content.getBoundingClientRect().left - element.getBoundingClientRect().left,
      };
    });
  const resting = await measure();
  const range = resting.width - resting.viewport;
  expect(range).toBeGreaterThan(100);

  await withPointerDrag(page, hasTouch, async (drag) => {
    for (const end of [false, true]) {
      await strip.evaluate(
        (element, x) => {
          element.scrollLeft = x;
        },
        end ? range : 0,
      );
      const before = await measure();
      await drag.start(end ? right : left);
      await drag.move(end ? left : right);
      await expect
        .poll(async () => ((await measure()).offset - before.offset) * (end ? -1 : 1))
        .toBeGreaterThan(5);
      const stretched = await measure();
      expect(stretched.width).toBe(resting.width);
      expect(stretched.viewport).toBe(resting.viewport);
      expect(stretched.scroll).toBe(before.scroll);
      expect(Math.abs(stretched.offset - before.offset)).toBeLessThan(52);
      await drag.end();
      await expect.poll(measure).toEqual(before);
    }

    await drag.start(left);
    await drag.move({ x: left.x + 60, y });
    await drag.end();
    await expect.poll(async () => (await measure()).scroll).toBeLessThan(range - 65);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await strip.evaluate((element) => {
      element.scrollLeft = 0;
    });
    await drag.start(left);
    await drag.move(right);
    expect(await measure()).toEqual(resting);
    await drag.end();
    await drag.start(right);
    await drag.move({ x: right.x - 60, y });
    await drag.end();
    expect((await measure()).scroll).toBeCloseTo(60, 0);
  });
}

/** Require only the platform features the asserted transition actually uses. */
export async function requireViewTransition(page: Page, effect: 'snapshot' | 'mask') {
  const supported = await page.evaluate((mode) => {
    if (typeof document.startViewTransition !== 'function') return false;
    return mode === 'snapshot' || typeof CSS.registerProperty === 'function';
  }, effect);
  test.skip(!supported, `The engine cannot animate a view-transition ${effect}.`);
}

/** Capture the scrolling content independently of the live fixed header. */
export async function preparePartialCapture(page: Page) {
  const header = page.locator('[data-contract-material="chrome"]');
  const records = page.locator('[data-contract-material="records"]');
  await page.addStyleTag({
    content: `
      :root { view-transition-name: none; }
      [data-contract-material="chrome"] { position: fixed; inset: 1rem 1rem auto; z-index: 10; }
      [data-contract-material="records"] {
        view-transition-name: records;
        margin: 6rem 1rem 1rem;
        max-height: 12rem;
        overflow: auto;
      }
      ::view-transition-group(records) { animation-duration: 30s; }
    `,
  });
  await header.evaluate((node) => document.body.prepend(node));
  await records.evaluate((node) => {
    document.body.prepend(node);
    window.scrollTo({ top: 0, behavior: 'instant' });
    node.scrollTop = node.scrollHeight;
  });
  await expect.poll(() => records.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
  return { header, records };
}

/** Captures computed view-transition state while switching a page transition preset. */
export async function capturePagePreset(page: Page, specimen: Locator, variant: string) {
  // Consecutive runs of the same preset otherwise match the previous snapshot.
  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-view-transitioning');
  const [frame] = await Promise.all([
    page.waitForFunction((expected) => {
      const root = document.documentElement;
      if (root.getAttribute('data-neoverse-page-transition') !== expected) return;
      const incoming = getComputedStyle(root, '::view-transition-new(nv-page)');
      if (incoming.animationName === 'none') return;
      const figure = document.querySelector('[data-motion-page-figure]') as HTMLElement | null;
      return {
        scope: root.getAttribute('data-neoverse-page-scope'),
        direction: root.getAttribute('data-neoverse-page-direction'),
        backgroundMode: root.getAttribute('data-neoverse-page-background'),
        animationName: incoming.animationName,
        delay: Number.parseFloat(incoming.animationDelay),
        backgroundColor: incoming.backgroundColor,
        maskImage: incoming.maskImage,
        contentTargeted: Boolean(
          document.querySelector('[data-motion-page-content][data-neoverse-page-target]'),
        ),
        stageTargeted: Boolean(
          document.querySelector('[data-motion-page-stage][data-neoverse-page-target]'),
        ),
        figureName: figure?.style.getPropertyValue('view-transition-name') ?? '',
        morphGroupDuration: Number.parseFloat(
          getComputedStyle(root, '::view-transition-group(nv-morph-stage-figure)')
            .animationDuration,
        ),
      };
    }, variant),
    specimen.locator(`[data-motion-page-variant="${variant}"]`).click(),
  ]);
  return frame.jsonValue();
}

/** A document transition has no live backdrop behind its two snapshots. */
export async function expectSharedDocumentTransition(page: Page, specimen: Locator) {
  await specimen.locator('[data-motion-page-scope] [role="radio"]').last().click();
  const [capture] = await Promise.all([
    page.waitForFunction(() => {
      const root = document.documentElement;
      if (root.dataset.neoversePageTransition !== 'glide') return;
      const incoming = getComputedStyle(root, '::view-transition-new(root)');
      if (incoming.animationName === 'none') return;
      const outgoing = getComputedStyle(root, '::view-transition-old(root)');
      return {
        scope: root.dataset.neoversePageScope,
        backdrop: outgoing.animationName,
        opacity: outgoing.opacity,
        delay: Number.parseFloat(incoming.animationDelay),
      };
    }),
    specimen.locator('[data-motion-page-variant="glide"]').click(),
  ]);
  expect(await capture.jsonValue()).toEqual({
    scope: 'document',
    backdrop: 'none',
    opacity: '1',
    delay: 0,
  });
}

/** Records the real size transition without polling for a running animation frame. */
export function observeStageResize(stage: Locator) {
  return stage.evaluateHandle((element) => {
    const card = element.querySelector('[data-motion-page-card]');
    const outgoing = card?.getAttribute('data-motion-page-card');
    if (!outgoing) throw new Error('The outgoing page needs content');
    // Give the fixture two explicit sizes. Depending on the viewport, both
    // pages can naturally settle at the same height after grid layout.
    const normal = Math.ceil(element.getBoundingClientRect().height);
    const selector = `[data-motion-page-card="${CSS.escape(outgoing)}"]`;
    const style = document.createElement('style');
    style.textContent = `
      [data-motion-page-stage] { block-size: ${normal}px; }
      [data-motion-page-stage]:has(${selector}) { block-size: ${normal + 100}px; }
    `;
    element.before(style);
    const observed = { heightDelta: 0 };
    const animate = element.animate.bind(element);
    element.animate = (...args) => {
      const animation = animate(...args);
      if (animation.effect instanceof KeyframeEffect) {
        const frames = animation.effect.getKeyframes();
        const from = frames.at(0)?.height;
        const to = frames.at(-1)?.height;
        if (typeof from === 'string' && typeof to === 'string') {
          observed.heightDelta = Math.abs(Number.parseFloat(to) - Number.parseFloat(from));
        }
      }
      return animation;
    };
    return observed;
  });
}

/** Verifies page dissolve swaps the region and leaves no active particle canvas behind. */
export async function expectPageDissolveSwap(page: Page) {
  await page.goto('/frame?theme=light&lang=en#foundation-motion-page');
  const trigger = page.locator('[data-motion-page-dissolve]');
  const stage = page.locator('#foundation-motion-page .playground-motion-stage');

  await expect(stage).toContainText('{ dissolveSource }');
  await trigger.click();
  await expect(stage).toContainText('{ particle }');
  await expect(trigger).toBeEnabled();
  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-particle-transitioning');
  await expect(page.locator('.nv-particle-canvas')).toHaveCount(0);
}
