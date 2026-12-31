import { expect, type Locator, type Page, test } from '@playwright/test';
import { sampleControlMotion, withPointerDrag } from './e2e';

/** Keep the actual animation available even when a browser action outlasts the flight. */
export function pauseCaretFlights(page: Page) {
  return page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      if (this.classList.contains('ui-caret-flight')) animation.pause();
      return animation;
    };
  });
}

export async function sampleCaretFlight(glyph: Locator, progress: number, finish = false) {
  return glyph.evaluate(
    async (node, { progress, finish }) => {
      const frame = node.closest('[aria-hidden="true"]');
      const flight = frame?.getAnimations({ subtree: true }).find((animation) => {
        const effect = animation.effect;
        return (
          effect instanceof KeyframeEffect && effect.getKeyframes().some(({ clipPath }) => clipPath)
        );
      });
      const effect = flight?.effect;
      if (!flight || !(effect instanceof KeyframeEffect) || !effect.target) return null;

      flight.pause();
      await flight.ready;
      const duration = Number(effect.getTiming().duration);
      flight.currentTime = duration * progress;
      const points = Array.from(
        getComputedStyle(effect.target).clipPath.matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g),
        ([, x, y]) => [Number(x), Number(y)] as const,
      );
      const xs = points.map(([x]) => x);
      const ys = points.map(([, y]) => y);
      const left = Math.min(...xs);
      const top = Math.min(...ys);
      if (finish) flight.finish();
      return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top, duration };
    },
    { progress, finish },
  );
}

export function measureCaret(glyph: Locator) {
  return glyph.evaluate((node) => {
    const control = node.closest('[data-caret]')?.querySelector('input, textarea');
    if (!control) throw new Error('Text control is missing');
    const { x, y, width, height } = node.getBoundingClientRect();
    const box = control.getBoundingClientRect();
    return {
      x: x - box.x,
      y: y - box.y,
      width,
      height,
      lineHeight: Number.parseFloat(getComputedStyle(control).lineHeight),
    };
  });
}

/** Settle the initial fill before sampling the next edit or navigation gesture. */
export async function fillCaretAtRest(control: Locator, text: string) {
  const glyph = control
    .locator('xpath=..')
    .locator('.ui-input-caret__glyph, .ui-textarea-caret__glyph, .ui-terminal-prompt__caret-glyph');
  await control.fill(text);
  await glyph.evaluate((node) => {
    const frame = node.closest('[aria-hidden="true"]');
    frame?.querySelector('.ui-caret-flight')?.getAnimations()[0]?.finish();
  });
  await expect(glyph).toBeVisible();
  return { glyph, resting: await measureCaret(glyph) };
}

/** Verify a single blinking caret aligned with the focused editor, including centered code cells. */
export async function expectEditingCaret(input: Locator) {
  const glyph = input.locator('xpath=..').locator('.ui-input-caret__glyph');
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS('caret-color', 'rgba(0, 0, 0, 0)');
  await expect(glyph).toBeVisible();
  const bar = await glyph.evaluate((node) => {
    const editor = node.closest('[data-caret]')?.querySelector('input');
    if (!editor) throw new Error('Missing text editor');
    const box = editor.getBoundingClientRect();
    const caret = node.getBoundingClientRect();
    const style = getComputedStyle(editor);
    const duration = style.getPropertyValue('--neoverse-motion-caret-duration').trim();
    const start =
      style.textAlign === 'center'
        ? (box.width - caret.width) / 2
        : Number.parseFloat(style.paddingLeft);
    return {
      x: editor.value ? null : Math.abs(caret.left - box.left - start),
      y: Math.abs(caret.top + caret.height / 2 - box.top - box.height / 2),
      width: getComputedStyle(node).width,
      expectedWidth: `${2 * Number.parseFloat(style.getPropertyValue('--neoverse-border-width-thin'))}px`,
      expectedDuration: Number.parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000),
    };
  });
  expect(bar.width).toBe(bar.expectedWidth);
  if (bar.x !== null) expect(bar.x).toBeLessThanOrEqual(1);
  expect(bar.y).toBeLessThanOrEqual(1);
  // A queued select event can briefly hold the caret solid after Tab.
  await expect
    .poll(() =>
      glyph.evaluate((node) => {
        const blink = node
          .getAnimations()
          .find((a) => a instanceof CSSAnimation && a.animationName === 'ui-caret-breathe');
        return blink?.effect?.getTiming().duration;
      }),
    )
    .toBe(bar.expectedDuration);
}

/** A collapsed caret must remain fully visible after the native editor scrolls to the end. */
export async function expectScrolledCaret(input: Locator) {
  const glyph = input
    .locator('xpath=..')
    .locator('.ui-input-caret__glyph, .ui-terminal-prompt__caret-glyph');
  await input.fill('W'.repeat(256));
  // A late font swap changes the width of the prefix after native End scrolls.
  await input.evaluate((node) => node.ownerDocument.fonts.ready);
  await input.selectText();
  await expect(glyph).toHaveCount(0);
  await input.press('End');
  await expect(glyph).toBeVisible();
  await expect.poll(() => input.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
  await expect
    .poll(() =>
      glyph.evaluate((node) => {
        const frame = node.closest('[aria-hidden="true"]');
        if (!frame) throw new Error('Missing caret frame');
        return frame.getBoundingClientRect().right - node.getBoundingClientRect().right;
      }),
    )
    .toBeGreaterThanOrEqual(0);
}

/** Measure at the end of pointer dispatch, before a deferred frame can hide a lagging plate. */
export async function expectDragAt(
  indicator: Locator,
  move: () => Promise<void>,
  destination: number,
  axis: 'x' | 'y' = 'x',
) {
  const probe = await indicator.evaluateHandle((node, axis) => {
    const listener = new AbortController();
    const sample = { center: Number.NaN, listener };
    window.addEventListener(
      'pointermove',
      () => {
        const rect = node.getBoundingClientRect();
        // Playwright input uses the visual viewport. The DOM rect uses the
        // layout viewport, which can be panned on a narrow tab list.
        sample.center =
          axis === 'x'
            ? rect.left + rect.width / 2 - (window.visualViewport?.offsetLeft ?? 0)
            : rect.top + rect.height / 2 - (window.visualViewport?.offsetTop ?? 0);
      },
      { signal: listener.signal },
    );
    return sample;
  }, axis);
  try {
    await move();
    await expect
      .poll(async () => Math.abs((await probe.evaluate(({ center }) => center)) - destination))
      .toBeLessThan(1.5);
  } finally {
    await probe.evaluate(({ listener }) => listener.abort());
    await probe.dispose();
  }
}

/** Seek the real position transition to catch a jump, disappearing plate or excessive rebound */
export async function expectSelectionRebound(
  indicator: Locator,
  trigger: () => Promise<void>,
  axis: 'x' | 'y' = 'x',
  property: 'transform' | 'translate' = 'transform',
) {
  const center = () =>
    indicator.evaluate((element, axis) => {
      const box = element.getBoundingClientRect();
      return axis === 'x' ? box.left + box.width / 2 : box.top + box.height / 2;
    }, axis);
  const before = await center();
  const frames = await sampleControlMotion(
    indicator,
    trigger,
    property,
    // On long reversals the plate is still arriving at 75% and returns later.
    [0, 0.1, 0.2, 0.25, 0.5, 0.7, 0.75, 0.8, 0.85, 0.9, 1],
  );
  const [start, , , early] = frames;
  const end = frames.at(-1);
  if (!start || !early || !end) throw new Error('The selection did not move');
  const direction = Math.sign(end[axis] - start[axis]);
  expect(Math.abs(start[axis] - before)).toBeLessThan(1);
  expect(frames.every((frame) => frame.visible)).toBe(true);
  expect((early[axis] - start[axis]) * direction).toBeGreaterThan(0);
  expect(Math.abs(early[axis] - start[axis])).toBeLessThan(0.8 * Math.abs(end[axis] - start[axis]));
  const rebound = Math.max(...frames.map((frame) => (frame[axis] - end[axis]) * direction));
  expect(rebound).toBeGreaterThan(0.15);
  expect(rebound).toBeLessThan(1.25);
  await indicator.evaluate(async (element, property) => {
    const motion = element
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition && animation.transitionProperty === property,
      );
    await motion?.finished;
  }, property);
  expect(Math.abs((await center()) - end[axis])).toBeLessThan(1);
  return frames;
}

/** Pull both ends of a real scroller, then release an in-range swipe to coast */
export async function expectEdgeSpringScroll(page: Page, hasTouch: boolean) {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/frame?theme=light&lang=en#foundation-motion-playground');
  const strip = page.locator('[data-motion-edge-scroller]');
  // Reflow above the strip can move it without resizing its immediate parent.
  await strip.evaluate(async (element) => {
    await document.fonts.ready;
    const section = element.parentElement;
    if (!section) throw new Error('The horizontal strip must be mounted');
    section.style.marginBlockStart = '3rem';
  });
  await strip.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      strip.evaluate((element) => {
        const frame = element.parentElement?.querySelector('.ui-scrollbar-frame');
        if (!frame) throw new Error('The horizontal rail is missing');
        return Math.abs(frame.getBoundingClientRect().top - element.getBoundingClientRect().top);
      }),
    )
    .toBeLessThan(1);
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

    // A slow driver can turn a swipe into a stationary hold before pointerup.
    // Time the gesture on the browser clock, then let the real coast run.
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
    await drag.start(left);
    await page.clock.runFor(40);
    await drag.move({ x: left.x + 60, y });
    expect((await measure()).scroll).toBeCloseTo(range - 60, 0);
    await drag.end();
    await page.clock.resume();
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

/** Sample real layout keyframes before a slow browser can finish the motion between actions. */
export function observeLayoutMotion(target: Locator, property: 'height' | 'transform') {
  return target.evaluateHandle((node, property) => {
    const samples: number[] = [];
    function measure() {
      const track = node
        .getAnimations()
        .find(
          ({ effect }) =>
            effect instanceof KeyframeEffect &&
            effect.getKeyframes().some((key) => property in key),
        );
      if (!track?.effect) return;
      document.removeEventListener('neoverse-motion-start', measure);
      const time = track.currentTime;
      for (const fraction of [0, 0.25, 1]) {
        track.currentTime = Number(track.effect.getTiming().duration) * fraction;
        samples.push(
          property === 'height'
            ? Number.parseFloat(getComputedStyle(node).height)
            : node.getBoundingClientRect().top,
        );
      }
      track.currentTime = time;
    }
    document.addEventListener('neoverse-motion-start', measure);
    return samples;
  }, property);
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
