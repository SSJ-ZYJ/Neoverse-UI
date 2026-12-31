import type { Locator, Page } from '@playwright/test';
import { scrollbarCriticalCss } from '../../../packages/overlay-runtime/src/index';
import { adapters, expect, test, withPointerDrag } from '../../support/e2e';
import { cornerSupport } from '../../support/material';
import { chooseOption, showInspector } from '../../support/playground';

test('Glass rims track nested scrolling without moving fixed controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/frame?theme=light&lang=en#materials');
  const canvas = page.locator('[data-neoverse-glass-renderer-canvas]');
  await expect(canvas).toBeVisible();
  const result = await canvas.evaluate(async (main) => {
    const outer = document.createElement('div');
    // Otherwise WebKit can anchor the document to a child moving inside this scrollport.
    outer.style.cssText =
      'overflow:auto;overflow-anchor:none;width:290px;height:240px;mask-image:linear-gradient(black,transparent)';
    const fixed = document.createElement('aside');
    fixed.className = 'material-glass-subtle';
    fixed.style.cssText = 'position:fixed;top:20px;left:12px;width:80px;height:36px';
    const inner = document.createElement('div');
    inner.style.cssText = 'position:relative;overflow:auto;height:120px';
    const plate = document.createElement('article');
    plate.className = 'material-glass-elevated';
    plate.style.cssText = 'height:80px;width:150px;margin:40px 0 340px';
    const card = plate.cloneNode() as HTMLElement;
    card.style.margin = '10px 0';
    inner.append(plate);
    outer.append(card, inner, plate.cloneNode());
    document.body.prepend(outer, fixed);
    window.scrollTo({ top: 0, behavior: 'instant' });
    const api = Reflect.get(window, '__neoverseGlassRenderer');
    const selector = 'canvas[data-neoverse-glass-projection]';
    const size = [outer.scrollHeight, inner.scrollHeight];
    // Retain the fixture without letting a scroll redraw correct a detached rim.
    api.suspend({ exclude: document.querySelector('#app') });
    inner.replaceChildren(plate);
    api.refresh();
    const offset = (a: Element, b: Element) =>
      a.getBoundingClientRect().top - b.getBoundingClientRect().top;
    const fixedPlane = document.body.querySelector(`:scope > ${selector}`);
    if (!fixedPlane) throw new Error('Missing fixed rim');
    const inside = (port: HTMLElement) =>
      [...document.querySelectorAll(selector)].filter(
        (plane) => plane.getBoundingClientRect().height === port.offsetHeight,
      );
    const track = (port: HTMLElement, surface: HTMLElement) =>
      inside(port).map((plane) => {
        const clip = plane.closest('body > [data-neoverse-glass-projection]');
        if (!clip) throw new Error('Missing scroll clip');
        return () => [offset(surface, plane), offset(port, clip)];
      });
    const edges = [...track(outer, card), ...track(inner, plate)];
    const measure = () => [
      offset(outer, main),
      offset(fixed, fixedPlane),
      ...edges.flatMap((measureEdge) => measureEdge()),
    ];
    const before = measure();
    window.scrollBy({ top: 32, behavior: 'instant' });
    outer.scrollTop = 25;
    inner.scrollTop = 19;
    // Anchor positions resolve at the browser's next layout snapshot.
    const { promise, resolve } = Promise.withResolvers<number>();
    requestAnimationFrame(() => requestAnimationFrame(resolve));
    await promise;
    const after = measure();
    const moved = [window.scrollY, outer.scrollTop, inner.scrollTop];
    api.refresh();
    const heights = [outer.scrollHeight, inner.scrollHeight];
    api.suspend();
    const suspended = document.querySelectorAll(selector).length;
    api.resume();
    const resumed = inside(inner).length;
    outer.remove();
    fixed.remove();
    api.refresh();
    return { before, after, size, heights, moved, suspended, resumed };
  });
  expect(result.moved).toEqual([32, 25, 19]);
  expect(result.before).toEqual([0, 20, 10, 0, 10, 0, 40, 0, 40, 0]);
  expect(result.after).toEqual(result.before);
  expect(result.heights).toEqual(result.size);
  expect(result.suspended).toBe(0);
  expect(result.resumed).toBe(2);
});

test('Glass at the document end does not extend the page after resizing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/frame?theme=dark&lang=en#materials');
  const canvas = page.locator('[data-neoverse-glass-renderer-canvas]');
  await expect(canvas).toBeVisible();
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  );
  await expect.poll(() => canvas.evaluate((node) => node.getBoundingClientRect().top)).toBe(0);
  const size = page.viewportSize();
  if (!size) throw new Error('Missing viewport');
  await page.setViewportSize({ ...size, height: size.height + 140 });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const content = document.querySelector('#app');
        if (!content) throw new Error('Missing app');
        return (
          document.documentElement.scrollHeight - content.getBoundingClientRect().bottom - scrollY
        );
      }),
    )
    .toBeLessThan(1);
});

for (const adapter of ['Vue', 'React'] as const) {
  const area = '[data-specimen-scroll-area], [data-react-adapter="UiScrollArea"]';
  const [path, hash] = adapter === 'Vue' ? ['/', '#surfaces-scroll-area'] : ['/react-fixture', ''];
  test(`${adapter}: Scroll area keeps its header flush as content scrolls and grows`, async ({
    page,
  }) => {
    await page.goto(`${path}?theme=dark&lang=en${hash}`);
    const viewport = page.locator(area).getByRole('region');
    const frame = viewport.locator('../..');
    const header = frame.locator('.ui-scroll-area__header');
    if (adapter === 'React') await expect(viewport).toHaveAccessibleName(await header.innerText());
    await frame.scrollIntoViewIfNeeded();
    const frameBox = await frame.boundingBox();
    const headerBox = await header.boundingBox();
    const viewportBox = await viewport.boundingBox();
    if (!frameBox || !headerBox || !viewportBox) throw new Error('Scroll area is not visible');
    expect(headerBox.x).toBeCloseTo(viewportBox.x, 0);
    expect(headerBox.width).toBeCloseTo(viewportBox.width, 0);
    expect(viewportBox.y).toBeCloseTo(headerBox.y + headerBox.height, 0);
    const rail = frame.locator('.ui-scroll-area__port > [data-scrollbar-scope="container"]');
    await expect(rail).toHaveAttribute('data-orientation', 'vertical');
    await expect(viewport).toHaveCSS('scrollbar-width', 'none');
    const railBox = await rail.boundingBox();
    if (!railBox) throw new Error('The viewport rail is missing');
    expect(railBox.y).toBeGreaterThanOrEqual(viewportBox.y);
    expect(railBox.y + railBox.height).toBeLessThanOrEqual(viewportBox.y + viewportBox.height);
    expect(headerBox.y - frameBox.y).toBeCloseTo(
      frameBox.y + frameBox.height - viewportBox.y - viewportBox.height,
      0,
    );
    await expect(viewport).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(frame).not.toHaveCSS('border-top-left-radius', '0px');
    const headerCorners = (offset: number) =>
      header.evaluate((element, inset) => {
        const { left, right, top } = element.getBoundingClientRect();
        return [left + inset, right - inset].map((x) =>
          element.contains(document.elementFromPoint(x, top + inset)),
        );
      }, offset);
    // A quarter radius sits between the Continuous (21%) and Round (29%) diagonals.
    const radius = await frame.evaluate((node) =>
      Number.parseFloat(getComputedStyle(node).borderTopLeftRadius),
    );
    const { continuous } = await cornerSupport(page);
    // The document thumb can cover the header's outermost pixels on narrow screens.
    await expect(
      page.locator('[data-scrollbar-scope="document"][data-visible="true"]'),
    ).toHaveCount(0);
    expect(await headerCorners(1)).toEqual([false, false]);
    expect(await headerCorners(radius / 4)).toEqual([continuous, continuous]);
    await expect(viewport).toHaveCSS('border-top-left-radius', '0px');
    await frame.evaluate((element) =>
      element.style.setProperty('--neoverse-scroll-area-radius', '0px'),
    );
    await expect(frame).toHaveCSS('border-top-left-radius', '0px');
    expect(await headerCorners(1)).toEqual([true, true]);
    await expect(viewport).toHaveCSS('border-bottom-right-radius', '0px');

    const moreAbove = viewport.locator('.ui-scroll-area__shadow--block-start');
    const moreBelow = viewport.locator('.ui-scroll-area__shadow--block-end');
    await expect(moreAbove).toBeHidden();
    await expect(moreBelow).toBeVisible();
    await expect(moreBelow).toHaveCSS('backdrop-filter', /blur\(/);
    await expect(moreBelow).toHaveCSS('mask-image', /linear-gradient/);
    await viewport.press('ArrowDown');
    await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await expect(moreAbove).toBeVisible();
    const scrolledFrame = await frame.boundingBox();
    const scrolledHeader = await header.boundingBox();
    if (!scrolledFrame || !scrolledHeader) throw new Error('Scroll area is not visible');
    expect(scrolledHeader.y - scrolledFrame.y).toBeCloseTo(headerBox.y - frameBox.y, 0);

    await viewport.evaluate((element) => element.scrollTo(0, element.scrollHeight));
    await expect(moreBelow).toBeHidden();
    await viewport.locator('[data-contract-scroll-body]').evaluate((element) => {
      element.style.paddingBlockEnd = '12rem';
    });
    await expect(moreBelow).toBeVisible();
  });

  test(`${adapter}: Scroll area follows its material scope without interrupting scrolling`, async ({
    page,
  }) => {
    await page.goto(`${path}?theme=light&lang=en&material=glass${hash}`);
    const viewport = page.locator(area).getByRole('region');
    const frame = viewport.locator('../..');
    const header = frame.locator('.ui-scroll-area__header');
    const headerBackdrop = () =>
      header.evaluate((element) => getComputedStyle(element, '::before').backdropFilter);
    const fade = viewport.locator('.ui-scroll-area__shadow--block-start');
    await expect(frame).toHaveCSS('backdrop-filter', /blur\(/);
    const glassFilter = await frame.evaluate((element) => getComputedStyle(element).backdropFilter);
    await expect.poll(headerBackdrop).toMatch(/blur\(/);
    await expect(header).toHaveCSS('border-block-end-color', 'rgba(0, 0, 0, 0)');
    await expect(fade).toBeHidden();
    await expect(viewport).toHaveCSS('mask-image', /linear-gradient/);
    await viewport.evaluate(async (element) => {
      // A font swap can move the browser's scroll anchor independently of the material.
      await document.fonts.ready;
      // WebKit can expose the new offset before it delivers the native scroll event.
      const { promise, resolve } = Promise.withResolvers<Event>();
      element.addEventListener('scroll', resolve, { once: true });
      element.scrollTo({ top: 32, behavior: 'instant' });
      await promise;
    });
    await expect(fade).toBeVisible();
    await expect(fade).toHaveCSS('backdrop-filter', /blur\(/);
    await expect(fade).toHaveCSS('mask-image', /linear-gradient/);
    await expect(viewport).toHaveCSS('mask-image', /linear-gradient.*linear-gradient/);
    expect((await fade.boundingBox())?.height).toBeGreaterThan(16);

    for (const material of ['frosted', 'solid'] as const) {
      await frame.evaluate((element, value) => {
        element.setAttribute('data-neoverse-material', value);
      }, material);
      await expect(frame).toHaveCSS('backdrop-filter', material === 'frosted' ? /blur\(/ : 'none');
      await expect(frame).not.toHaveCSS('backdrop-filter', glassFilter);
      const headerFilter = material === 'frosted' ? /blur\(/ : 'none';
      await expect.poll(headerBackdrop).toMatch(headerFilter);
      if (material === 'frosted') {
        await expect(header).toHaveCSS('border-block-end-color', 'rgba(0, 0, 0, 0)');
      } else {
        await expect(header).not.toHaveCSS('border-block-end-color', 'rgba(0, 0, 0, 0)');
      }
      await expect(fade).toHaveCSS('backdrop-filter', headerFilter);
      const mask = material === 'frosted' ? /linear-gradient/ : 'none';
      await expect(fade).toHaveCSS('mask-image', mask);
      await expect(viewport).toHaveCSS('mask-image', mask);
      expect(await viewport.evaluate((element) => element.scrollTop)).toBe(32);
    }

    await frame.evaluate((element) => element.setAttribute('data-neoverse-material', 'glass'));
    await page.emulateMedia({ forcedColors: 'active' });
    await expect.poll(headerBackdrop).toBe('none');
    await expect(header).not.toHaveCSS('border-block-end-color', 'rgba(0, 0, 0, 0)');
    await expect(fade).toHaveCSS('backdrop-filter', 'none');
    await expect(fade).toHaveCSS('mask-image', 'none');
    await expect(viewport).toHaveCSS('mask-image', 'none');
  });
}

// Injecting critical CSS after navigation can reset WebKit's first keyboard scroll.
function serveScrollbarShell(page: Page, probe = '') {
  return page.route('**/{frame,react-fixture}?*', async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace('</head>', `<style>${scrollbarCriticalCss}</style></head>`)
      .replace('</body>', `${probe}</body>`);
    await route.fulfill({ response, body });
  });
}

test('A client-only rail preserves document width on first paint', async ({ page }) => {
  const probe = `<style>body { min-height: 200vh; }</style><script>
    const root = document.documentElement;
    document.body.dataset.initialWidth = root.clientWidth;
    document.body.dataset.initialRail = getComputedStyle(root).scrollbarWidth;
  </script>`;
  await serveScrollbarShell(page, probe);
  await page.goto('/frame?theme=light&lang=en#scrollbar');
  await expect(page.locator('[data-ui-scrollbar-fixture]')).toBeAttached();
  await expect(page.locator('body')).toHaveAttribute('data-initial-rail', 'none');
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  await expect(page.locator('body')).toHaveAttribute('data-initial-width', String(width));
});

function documentRails() {
  // Headless Firefox forces scrollbar-width:none !important in the UA sheet.
  // Mirror the author cascade so this override cannot conceal a matching hide rule.
  const key = '--author-scrollbar-width';
  const mirror = (style: CSSStyleDeclaration) => {
    if (style.scrollbarWidth)
      style.setProperty(key, style.scrollbarWidth, style.getPropertyPriority('scrollbar-width'));
  };
  function visit(rules: CSSRuleList) {
    for (const rule of rules) {
      if (rule instanceof CSSGroupingRule) visit(rule.cssRules);
      if (rule instanceof CSSStyleRule) mirror(rule.style);
    }
  }
  if (getComputedStyle(document.documentElement).scrollbarWidth === 'none')
    for (const sheet of document.styleSheets) visit(sheet.cssRules);
  return [document.documentElement, document.body].map((node) => {
    mirror(node.style);
    const css = getComputedStyle(node);
    const rail = getComputedStyle(node, '::-webkit-scrollbar');
    return [css.scrollbarWidth, css.getPropertyValue(key) || 'auto', rail.display, rail.width];
  });
}

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? 'Without hydration' : 'Without scripting', () => {
    test.use({ javaScriptEnabled });
    test('Readers can still scroll past the first screen with the keyboard', async ({ page }) => {
      const baseline = javaScriptEnabled ? undefined : await page.evaluate(documentRails);
      await page.setContent(
        `<!doctype html><style>${scrollbarCriticalCss}</style><main style="height:300vh"></main>`,
      );
      expect(await page.evaluate(() => matchMedia('(scripting: enabled)').matches)).toBe(
        javaScriptEnabled,
      );
      if (baseline) expect(await page.evaluate(documentRails)).toEqual(baseline);
      else await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'none');
      await page.keyboard.press('PageDown');
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    });
  });
}

function thumbMetric(thumb: Locator, key: 'top' | 'bottom' | 'left' | 'right' | 'height') {
  return () => thumb.evaluate((node, side) => node.getBoundingClientRect()[side], key);
}

for (const [adapter, url] of [
  ['Vue', '/frame?theme=light&lang=en#scrollbar'],
  ['React', '/react-fixture?theme=light&lang=en&contract-fixtures=1'],
] as const) {
  for (const [host, native] of [
    ['MicroMessenger/8.0', true],
    ['QQ/9.0', true],
    ['MQQBrowser/14.0', false],
    ['Mozilla/5.0 (Linux; Android 14; wv) Chrome/121 Mobile Safari/537.36', true],
    ['Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148', true],
    ['Unknown/1.0', false],
  ] as const) {
    test.describe(`${adapter} ${host}`, () => {
      test.use({ userAgent: host });
      test('Readers see only the appropriate document rail while scrolling', async ({ page }) => {
        const baseline = native ? await page.evaluate(documentRails) : undefined;
        await serveScrollbarShell(page);
        await page.goto(url);
        const track = page.locator('[data-scrollbar-scope="document"]');
        await expect(track).toHaveCount(1);
        if (adapter === 'React') await page.locator('[data-parity-native]').click();
        else await expect(page.locator('[data-scrollbar-fixture-surface]')).toBeVisible();
        const before = await page.evaluate(() => document.fonts.ready.then(() => scrollY));
        await page.keyboard.press('PageDown');
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
        if (baseline) {
          await expect(track).toBeHidden();
          expect(await page.evaluate(documentRails)).toEqual(baseline);
        } else {
          await expect(track).toHaveAttribute('data-visible', 'true');
          await expect(track).toBeVisible();
          await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'none');
        }
      });
    });
  }
  test(`${adapter}: the document rail returns at the correct position after content grows`, async ({
    page,
  }) => {
    await page.goto(url);
    const track = page.locator('[data-scrollbar-scope="document"]');
    const thumb = track.locator('.ui-scrollbar__thumb');
    await expect(thumb).toBeAttached();
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: 'instant' });
    });
    await expect(track).toHaveAttribute('data-visible', 'true');
    await expect(track).toHaveAttribute('data-visible', 'false');
    const top = thumbMetric(thumb, 'top');
    const before = await top();
    await page.evaluate(() => {
      document.body.style.paddingBlockEnd = '200vh';
    });
    await expect(track).toHaveAttribute('data-visible', 'true');
    await expect.poll(top).toBeLessThan(before);
  });
}

for (const adapter of adapters) {
  test(`${adapter.name}: option edges stay clickable beside the scrollbar`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(adapter.url('light'));
    const form = page.locator('[data-text-contract-form]');
    await form.getByRole('combobox', { name: 'Contract selection' }).press('ArrowDown');
    const panel = page.locator('.ui-select__popover:visible');
    const option = panel.getByRole('option').last();
    const rail = panel.locator('.ui-scrollbar[data-orientation="vertical"]');
    const inset = await panel.evaluate((node) => getComputedStyle(node).paddingLeft);
    await expect(panel).toHaveCSS('padding-right', inset);
    await panel.evaluate((node) => {
      node.style.maxHeight = '5rem';
      node.scrollTop = node.scrollHeight;
    });
    await expect(rail).toHaveAttribute('data-visible', 'true');
    const bounds = await option.boundingBox();
    if (!bounds) throw new Error('Missing select option');
    const left = await rail.evaluate((node) => node.getBoundingClientRect().left);
    expect(bounds.x + bounds.width).toBeLessThan(left);
    await option.click({ position: { x: bounds.width - 1, y: bounds.height / 2 } });
    await expect(form.locator('[data-select-requests]')).toHaveText('1');
  });

  test(`${adapter.name}: readers seek and drag a local scrollbar without moving the page`, async ({
    page,
    hasTouch,
  }) => {
    await page.goto(adapter.url('light', 'scrollbar'));
    const viewport = page.locator('[data-scrollbar-preview-viewport]');
    const rail = viewport
      .locator('..')
      .locator('[data-scrollbar-scope="container"][data-orientation="vertical"]');
    const thumb = rail.locator('.ui-scrollbar__thumb');
    const scrollY = () => page.evaluate(() => window.scrollY);
    const progress = () =>
      viewport.evaluate((node) => node.scrollTop / (node.scrollHeight - node.clientHeight));
    await expect(viewport).toHaveAccessibleName(/\S/);
    await expect(viewport).toHaveCSS('scrollbar-width', 'none');
    await expect(rail).toHaveCSS('position', 'absolute');
    await viewport.evaluate(async (node) => {
      await document.fonts.ready;
      node.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    const before = await scrollY();
    await viewport.press('End');
    await expect.poll(progress).toBeCloseTo(1, 2);
    await expect(rail).toHaveAttribute('data-visible', 'true');
    const track = await rail.boundingBox();
    const bounds = await viewport.boundingBox();
    if (!track || !bounds) throw new Error('The local scrollbar is missing');
    expect(track.y).toBeGreaterThanOrEqual(bounds.y);
    expect(track.y + track.height).toBeLessThanOrEqual(bounds.y + bounds.height);
    expect(track.x + track.width).toBeLessThanOrEqual(bounds.x + bounds.width);
    // The native End scroll can finish before React moves the thumb off the track midpoint.
    await expect.poll(thumbMetric(thumb, 'bottom')).toBeCloseTo(track.y + track.height, 0);

    await withPointerDrag(page, hasTouch, async (drag) => {
      const middle = { x: track.x + track.width / 2, y: track.y + track.height / 2 };
      await drag.start(middle);
      await drag.end();
      await expect.poll(progress).toBeCloseTo(0.5, 1);
      await drag.start(middle);
      await expect(rail).toHaveClass(/ui-scrollbar--dragging/);
      await drag.move({ ...middle, y: track.y + track.height - 2 });
      await expect.poll(progress).toBeCloseTo(1, 2);
      await drag.end();
    });
    await expect(rail).not.toHaveClass(/ui-scrollbar--dragging/);
    expect(await scrollY()).toBe(before);

    // Let the last scroll event settle so only the content resize can update the thumb.
    if (!hasTouch) await page.mouse.move(bounds.x + 10, bounds.y + 10);
    await expect(rail).toHaveAttribute('data-visible', 'false');
    const original = await thumb.boundingBox();
    if (!original) throw new Error('The local thumb is missing');
    await viewport.locator('ol').evaluate((list) => {
      list.style.paddingBlockEnd = '24rem';
    });
    await expect.poll(thumbMetric(thumb, 'height')).toBeLessThan(original.height);
    const afterGrowth = await progress();
    expect(afterGrowth).toBeLessThan(1);
    await page.evaluate(() => window.scrollBy({ top: 80, behavior: 'instant' }));
    await expect.poll(scrollY).toBeGreaterThan(before);
    expect(await progress()).toBe(afterGrowth);
  });

  for (const direction of ['ltr', 'rtl'] as const) {
    test(`${adapter.name}: readers drag the local horizontal scrollbar to the end in ${direction.toUpperCase()}`, async ({
      page,
      hasTouch,
    }) => {
      await page.goto(adapter.url('light', 'scrollbar'));
      const viewport = page.locator('[data-scrollbar-preview-viewport]');
      const frame = viewport.locator('..');
      const rail = frame.locator(
        '[data-scrollbar-scope="container"][data-orientation="horizontal"]',
      );
      const thumb = rail.locator('.ui-scrollbar__thumb');
      const rtl = direction === 'rtl';
      await frame.evaluate((node, dir) => node.setAttribute('dir', dir), direction);
      const initial = await viewport.evaluate(async (node, rtl) => {
        await document.fonts.ready;
        node.scrollIntoView({ block: 'center', behavior: 'instant' });
        // Fractional layout can round scrollWidth and the reachable endpoint differently.
        node.scrollTo({ left: rtl ? -node.scrollWidth : node.scrollWidth, behavior: 'instant' });
        const end = node.scrollLeft;
        node.scrollTo({ left: 0, top: 48, behavior: 'instant' });
        return { end, pageY: window.scrollY };
      }, rtl);
      expect(rtl ? -initial.end : initial.end).toBeGreaterThan(0);
      await expect(rail).toHaveAttribute('data-visible', 'true');
      const track = await rail.boundingBox();
      if (!track) throw new Error('The local horizontal track is missing');
      const right = track.x + track.width;
      const start = thumbMetric(thumb, rtl ? 'right' : 'left');
      await expect.poll(start).toBeCloseTo(rtl ? right : track.x, 0);
      const grip = await thumb.boundingBox();
      if (!grip) throw new Error('The local horizontal thumb is missing');
      await withPointerDrag(page, hasTouch, async (drag) => {
        const y = grip.y + grip.height / 2;
        await drag.start({ x: grip.x + grip.width / 2, y });
        await expect(rail).toHaveClass(/ui-scrollbar--dragging/);
        await drag.move({ x: rtl ? track.x + 2 : right - 2, y });
        await expect
          .poll(() => viewport.evaluate((node) => node.scrollLeft))
          .toBeCloseTo(initial.end, 0);
        await drag.end();
      });
      await expect(rail).not.toHaveClass(/ui-scrollbar--dragging/);
      expect(await viewport.evaluate((node) => node.scrollTop)).toBe(48);
      expect(await page.evaluate(() => window.scrollY)).toBe(initial.pageY);
    });
  }

  test(`${adapter.name}: dialogs stop a document drag until the last dialog closes`, async ({
    page,
    hasTouch,
  }) => {
    await page.goto(adapter.url('light', 'overlays'));
    const rail = page.locator('[data-scrollbar-scope="document"]');
    const dialog = page.locator('dialog.ui-dialog[open]');
    const root = page.locator('html');
    const scrollY = () => page.evaluate(() => window.scrollY);
    const grip = async () => {
      await page.keyboard.press('Shift');
      await expect(rail).toHaveAttribute('data-visible', 'true');
      // ScrollTimeline can still show the previous position after scrollY changes.
      const thumb = await rail.locator('.ui-scrollbar__thumb').elementHandle();
      await thumb.waitForElementState('stable');
      const box = await thumb.boundingBox();
      if (!box) throw new Error('The document thumb is missing');
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    // The React fixture starts with the native overlay rail above the custom thumb.
    if (adapter.name === 'React') await page.locator('[data-parity-native]').click();
    await expect(root).toHaveClass(/ui-scrollbar-target/);
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo({ top: 100, behavior: 'instant' });
    });
    await expect.poll(scrollY).toBeGreaterThan(0);
    await root.evaluate((el) => el.style.setProperty('scroll-behavior', 'smooth', 'important'));
    const before = await scrollY();
    await withPointerDrag(page, hasTouch, async (drag) => {
      const start = await grip();
      await drag.start(start);
      await expect(rail).toHaveClass(/ui-scrollbar--dragging/);
      // Open through the real trigger without releasing the captured pointer.
      await page.locator('[data-dialog-open-details]').dispatchEvent('click');
      await expect(dialog).toBeVisible();
      await expect(rail).toBeHidden();
      await expect(rail).toHaveCSS('pointer-events', 'none');
      await expect(rail).not.toHaveClass(/ui-scrollbar--dragging/);
      await expect(root).toHaveCSS('scroll-behavior', 'smooth');
      expect(await root.evaluate((el) => el.style.getPropertyPriority('scroll-behavior'))).toBe(
        'important',
      );
      expect(
        await rail.evaluate((el, { x, y }) => el.contains(document.elementFromPoint(x, y)), start),
      ).toBe(false);
      await drag.move({ ...start, y: start.y + 100 });
      await drag.end();
      expect(await scrollY()).toBe(before);
    });

    await page.locator('[data-dialog-workspace]').click();
    await expect(dialog).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(1);
    await page.keyboard.press('Shift');
    await expect(rail).toBeHidden();
    await expect(rail).toHaveAttribute('data-visible', 'false');
    const body = dialog.locator('.ui-dialog__body');
    await body.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await scrollY()).toBe(before);
    // Auto-hide can finish before the driver returns from Escape. Observe
    // the unlocked rail in the page, before any further input can reveal it.
    const restored = await rail.evaluateHandle((node) => {
      let visible = false;
      const observer = new MutationObserver(() => {
        if (node.getAttribute('data-visible') !== 'true' || document.querySelector('dialog[open]'))
          return;
        visible = true;
        observer.disconnect();
      });
      observer.observe(node, { attributes: true, attributeFilter: ['data-visible'] });
      return () => visible;
    });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect.poll(() => restored.evaluate((read) => read())).toBe(true);
    await restored.dispose();
    expect(await scrollY()).toBe(before);
    await expect(root).toHaveClass(/ui-scrollbar-target/);
    await withPointerDrag(page, hasTouch, async (drag) => {
      const start = await grip();
      await drag.start(start);
      await drag.move({ ...start, y: start.y + 100 });
      await expect.poll(scrollY).toBeGreaterThan(before);
      await drag.end();
      if (!hasTouch) await page.mouse.move(start.x - 40, start.y);
    });
    await expect(rail).toHaveAttribute('data-visible', 'false');
  });
}

test('Readers navigating to a page of the same height see the document rail again', async ({
  page,
}) => {
  await page.goto('/frame?theme=light&lang=en#scrollbar');
  const track = page.locator('[data-ui-scrollbar-fixture]');
  await expect(track).toHaveAttribute('data-visible', 'false');
  await page.locator('[data-scrollbar-fixture-surface] ol').evaluate((list) => {
    const url = new URL(location.href);
    url.searchParams.set('page', '2');
    history.pushState(null, '', url);
    if (!list.firstElementChild) throw new Error('The page has no rows');
    list.append(list.firstElementChild);
  });
  await expect(track).toHaveAttribute('data-visible', 'true');
});

for (const direction of ['ltr', 'rtl'] as const) {
  test(`Scroll area softens both axes as content scrolls in ${direction.toUpperCase()}`, async ({
    page,
  }, testInfo) => {
    await page.goto('/?theme=dark&lang=en&material=glass#surfaces-scroll-area');
    const area = page.locator('[data-specimen-scroll-area]');
    const viewport = area.getByRole('region');
    const header = area.locator('.ui-scroll-area__header');
    await area.evaluate((element, dir) => element.setAttribute('dir', dir), direction);
    const horizontalOverflow = await viewport.evaluate((element) => {
      const body = element.querySelector<HTMLElement>('[data-contract-scroll-body]');
      if (!body) throw new Error('Scroll area content is missing');
      body.style.minInlineSize = '80rem';
      const overflow = element.scrollWidth - element.clientWidth;
      body.style.minInlineSize = '';
      return overflow;
    });
    expect(horizontalOverflow).toBe(0);

    const inspector = await showInspector(page, testInfo.project.name === 'mobile');
    const blockStart = viewport.locator('.ui-scroll-area__shadow--block-start');
    const blockEnd = viewport.locator('.ui-scroll-area__shadow--block-end');
    const inlineStart = viewport.locator('.ui-scroll-area__shadow--inline-start');
    const inlineEnd = viewport.locator('.ui-scroll-area__shadow--inline-end');
    await chooseOption(inspector, 'orientation', 'Horizontal');
    const rails = area.locator('.ui-scroll-area__port > [data-scrollbar-scope="container"]');
    await expect(rails).toHaveAttribute('data-orientation', 'horizontal');
    await expect(blockEnd).toBeHidden();
    await expect(inlineStart).toBeHidden();
    await expect(inlineEnd).toBeVisible();
    await expect(inlineEnd).toHaveCSS('backdrop-filter', /blur\(/);
    const sign = direction === 'rtl' ? -1 : 1;
    await viewport.evaluate(
      (element, sign) => element.scrollTo(sign * element.scrollWidth, 0),
      sign,
    );
    await expect(inlineStart).toBeVisible();
    await expect(inlineStart).toHaveCSS('mask-image', /linear-gradient/);
    await expect(inlineEnd).toBeHidden();

    await chooseOption(inspector, 'orientation', 'Both');
    await expect(rails).toHaveCount(2);
    for (const axis of ['horizontal', 'vertical']) {
      const rail = rails.and(page.locator(`[data-orientation="${axis}"]`));
      await expect(rail).toHaveCSS('mask-image', 'none');
      await expect(rail).toHaveCSS('position', 'absolute');
    }
    const headerBox = await header.boundingBox();
    if (!headerBox) throw new Error('Scroll area header is not visible');
    await viewport.evaluate((element, sign) => {
      element.scrollTo(
        (sign * (element.scrollWidth - element.clientWidth)) / 2,
        (element.scrollHeight - element.clientHeight) / 2,
      );
    }, sign);
    for (const edge of [blockStart, blockEnd, inlineStart, inlineEnd]) {
      await expect(edge).toBeVisible();
      await expect(edge).toHaveCSS('backdrop-filter', /blur\(/);
      await expect(edge).toHaveCSS('mask-image', /linear-gradient/);
      const box = await edge.boundingBox();
      if (!box) throw new Error('Scroll fade is not visible');
      expect(Math.min(box.width, box.height)).toBeCloseTo(40, 0);
    }
    await viewport.evaluate((element, sign) => {
      element.scrollTo(sign * element.scrollWidth, element.scrollHeight);
    }, sign);
    await expect(inlineEnd).toBeHidden();
    await expect(blockEnd).toBeHidden();
    await expect(inlineStart).toBeVisible();
    await expect(blockStart).toBeVisible();
    expect((await header.boundingBox())?.x).toBeCloseTo(headerBox.x, 0);
  });
}
