import type { Locator, Page } from '@playwright/test';
import { expect, sampleControlMotion, test, withPointerDrag } from '../../support/e2e';
import { expectDragAt, expectSelectionRebound } from '../../support/motion';

type Axis = 'x' | 'y';

async function center(control: Locator): Promise<{ x: number; y: number }> {
  const box = await control.boundingBox();
  if (!box) throw new Error('The navigation control must be visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function expectSelectionOn(plate: Locator, item: Locator, axis: Axis): Promise<void> {
  await expect
    .poll(async () => Math.abs((await center(plate))[axis] - (await center(item))[axis]))
    .toBeLessThanOrEqual(1.5);
}

test('only selections without a bottom or leading marker shrink on press', async ({
  page,
  hasTouch,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await withPointerDrag(page, hasTouch, async (pointer) => {
    const check = async (host: string, button: string, plate: string, shrinks: boolean) => {
      const control = page.locator(host);
      const active = control.locator(button);
      const selection = control.locator(plate);
      await active.scrollIntoViewIfNeeded();
      await expect(selection).toBeVisible();
      const origin = await center(selection);
      await pointer.start(await center(active));
      await expect(
        control.locator(`${button}:is(:active, [data-neoverse-selection-pressed])`),
      ).toBeVisible();
      await expect(selection).toHaveCSS('scale', shrinks ? '0.95' : 'none');
      const held = await center(selection);
      expect(Math.abs(held.x - origin.x), host).toBeLessThan(1);
      expect(Math.abs(held.y - origin.y), host).toBeLessThan(1);
      await pointer.end();
      await expect(selection).toHaveCSS('scale', 'none');
    };

    await page.goto('/react-fixture?lang=en&material=solid');
    await page.evaluate(() => document.fonts.ready);
    for (const variant of ['standard', 'pill', 'card', 'underline']) {
      await check(
        `[data-tabs-sample="${variant}"]`,
        '.ui-tabs__tab--active',
        '.ui-tabs__indicator',
        variant !== 'underline',
      );
    }
    await check(
      '[data-react-adapter="UiPagination"]',
      '.ui-pagination__button--current',
      '.ui-pagination__indicator',
      true,
    );
    const language = '.ui-code-block__language-tab[aria-selected="true"]';
    const marker = '.ui-code-block__tab-indicator';
    await check('[data-react-adapter="UiCodeBlock"]', language, marker, true);
    for (const component of ['UiSidebar', 'UiTableOfContents']) {
      await check(
        `[data-react-adapter="${component}"]`,
        '.ui-navigation-item--active',
        '.ui-navigation-selection',
        false,
      );
    }
    await page.goto('/frame?theme=light&lang=en&material=glass#content-code-block');
    await check('[data-specimen-code-block]', language, marker, false);
    await page.goto('/frame?theme=light&lang=en&material=glass#dock');
    await page.evaluate(() => document.fonts.ready);
    for (const layout of ['standard', 'compact', 'stacked']) {
      await check(
        `[data-dock-specimen="${layout}"]`,
        '.ui-navigation-item--active',
        '.ui-dock__selection',
        layout === 'stacked',
      );
    }
  });
});

async function expectNavigationDrag(
  page: Page,
  hasTouch: boolean,
  track: Locator,
  plate: Locator,
  destination: Locator,
  { axis, cancel = false, acrossGroup }: { axis: Axis; cancel?: boolean; acrossGroup?: Locator },
): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  const current = track.locator('a[aria-current]');
  await current.scrollIntoViewIfNeeded();
  const origin = await current.elementHandle();
  if (!origin) throw new Error('The navigation track needs a current destination');
  const href = await destination.getAttribute('href');
  if (!href) throw new Error('The destination must be a native link');
  const url = page.url();
  await expectSelectionOn(plate, current, axis);
  const start = await center(current);
  const end = await center(destination);
  const held = { ...start };
  held[axis] += (end[axis] - start[axis]) * 0.7;

  const rest = await plate.evaluate((node) => getComputedStyle(node).backgroundImage);
  await withPointerDrag(page, hasTouch, async (drag) => {
    if (hasTouch) {
      // The adjacent row's expanded hit area must not steal this press.
      const box = await current.boundingBox();
      if (!box) throw new Error('The current link must be visible');
      const offset = (axis === 'x' ? box.width : box.height) / 2 - 2;
      await drag.start({ ...start, [axis]: start[axis] + offset });
      await drag.move({ ...end, [axis]: end[axis] + offset });
      await expectSelectionOn(plate, destination, axis);
      await drag.end(true);
      await expectSelectionOn(plate, current, axis);
    }
    await drag.start(start);
    await expect(plate).not.toHaveCSS('background-image', rest);
    await expectDragAt(plate, () => drag.move(held, 5), held[axis], axis);
    if (axis === 'y') {
      await expect(current.locator('.ui-navigation-item__indicator')).toHaveCSS(
        'visibility',
        'hidden',
      );
      const rail = await plate.evaluate((node) => {
        const style = getComputedStyle(node, '::after');
        return {
          content: style.content,
          height: Number.parseFloat(style.height),
          width: Number.parseFloat(style.width),
          offset: Number.parseFloat(style.left),
        };
      });
      expect(rail.content).toBe('""');
      expect(rail.width).toBeGreaterThan(0);
      expect(rail.height).toBeGreaterThan(rail.width);
      expect(rail.offset).toBe(0);
    }
    await expect(plate).not.toHaveCSS('background-image', rest);
    await expect(destination).not.toHaveAttribute('aria-current');
    expect(page.url()).toBe(url);

    if (acrossGroup) {
      await drag.move(await center(acrossGroup), 4);
      await expectSelectionOn(plate, destination, axis);
      expect(page.url()).toBe(url);
    }

    if (cancel) {
      const box = await track.boundingBox();
      if (!box) throw new Error('The navigation track must be visible');
      const outside =
        axis === 'x'
          ? { ...held, y: box.y + box.height + 16 }
          : { ...held, x: box.x + box.width + 16 };
      await drag.move(outside);
    }
    if (axis === 'x' && !cancel) {
      await expectSelectionRebound(track.locator('.ui-control-surface__indicator'), drag.end);
    } else {
      await drag.end();
    }
  });

  if (hasTouch) await expect(plate).toHaveCSS('background-image', rest);
  if (cancel) {
    expect(page.url()).toBe(url);
    await expectSelectionOn(plate, current, axis);
    await expect(destination).not.toHaveAttribute('aria-current');
  } else {
    await expect(destination).toHaveAttribute('aria-current', /^(page|location)$/);
    await expect(page).toHaveURL(new URL(href, url).href);
    expect(await origin.getAttribute('aria-current')).toBeNull();
    await expect(destination).toBeFocused();
    await expect(destination).toHaveCSS('outline-style', 'none');
    await expectSelectionOn(plate, destination, axis);
  }
}

for (const [adapter, path, selector] of [
  [
    'Vue',
    '/?lang=en&material=solid#dock-component',
    '#dock-component[data-design-lab-region="specimen"] nav',
  ],
  ['React', '/react-fixture?lang=en&material=solid', '[data-parity-dock]'],
  ['React stacked', '/react-fixture?lang=en&material=solid', '[data-stacked-dock]'],
] as const) {
  test(`${adapter} Dock follows a drag and opens the destination on release`, async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(path);
    const track = page.locator(selector).locator('.ui-control-surface__group--primary');
    const plate = track.locator('.ui-dock__selection');
    await expect(track.locator('.ui-control-surface__indicator')).toHaveAttribute(
      'data-ready',
      'true',
    );
    await expectNavigationDrag(page, hasTouch, track, plate, track.getByRole('link').nth(1), {
      axis: 'x',
    });
    if (adapter === 'React stacked') {
      // Pull past the first item. The resting marker must still commit its final box.
      const first = track.getByRole('link').first();
      const start = await center(track.locator('a[aria-current]'));
      const end = await center(first);
      await withPointerDrag(page, hasTouch, async (drag) => {
        await drag.start(start);
        await drag.move({ x: end.x - 8, y: end.y });
        await expectSelectionOn(plate, first, 'x');
        await drag.end();
      });
      await expect(first).toHaveAttribute('aria-current', 'page');
      await expect(track.locator('.ui-control-surface__indicator')).toHaveCSS('transform', 'none');
      await expectSelectionOn(plate, first, 'x');
    }
  });
}

test('stacked Dock stretches the plate farther on a long glide and settles the leading edge first', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/frame?theme=light&material=glass&lang=zh#dock');
  const dock = page.locator('[data-dock-specimen="stacked"] nav');
  await page.locator('[data-dock-profile-toggle]').click();
  const links = dock.getByRole('link');
  await expect(links).toHaveCount(5);
  const anchor = dock.locator('.ui-control-surface__indicator');
  await expect(anchor).toHaveAttribute('data-ready', 'true');
  await page.evaluate(() => document.fonts.ready);
  const switchTo = async (target: Locator) => {
    await expect(anchor).toHaveCSS('transform', 'none');
    await target.focus();
    await dock.evaluate((node) =>
      Promise.allSettled(
        node.getAnimations({ subtree: true }).map((animation) => animation.finished),
      ),
    );
    const frames = await sampleControlMotion(anchor, () => target.press('Enter'), 'transform');
    const [start, growing, closing, landing, rest] = frames;
    if (!start || !growing || !closing || !landing || !rest) throw new Error('Missing Dock flight');
    expect(frames.every((frame) => frame.visible)).toBe(true);
    for (const frame of frames) expect(Math.abs(frame.height - rest.height)).toBeLessThan(0.5);
    const direction = Math.sign(rest.x - start.x);
    const lead = (frame: typeof rest) => frame.x + (direction * frame.width) / 2;
    expect(growing.width).toBeGreaterThan(closing.width);
    expect(landing.width).toBeLessThan(rest.width);
    expect(Math.abs(lead(landing) - lead(rest))).toBeLessThan(1);
    expect(Math.abs(rest.x - (await center(target)).x)).toBeLessThan(1);
    return growing.width / rest.width;
  };
  const long = await switchTo(links.last());
  const short = await switchTo(links.nth(3));
  expect(short).toBeGreaterThan(1.08);
  expect(long).toBeGreaterThan(short + 0.2);
  expect(long).toBeLessThan(1.6);
});

test('a mouse drag responds to small movements and reverses at the Dock edge @desktop-baseline', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/react-fixture?lang=en&material=solid');
  const dock = page.locator('[data-parity-dock]');
  const first = dock.getByRole('link').first();
  const plate = dock.locator('.ui-dock__selection');
  await page.evaluate(() => document.fonts.ready);
  await first.scrollIntoViewIfNeeded();
  await expectSelectionOn(plate, first, 'x');
  const start = await center(first);
  await withPointerDrag(page, false, async (drag) => {
    await drag.start(start);
    await drag.move({ ...start, x: start.x + 3 });
    expect((await center(plate)).x - start.x).toBeGreaterThan(2);
    await drag.move({ ...start, x: start.x - 18 });
    const pulled = (await center(plate)).x;
    expect(start.x - pulled).toBeGreaterThan(0.5);
    expect(start.x - pulled).toBeLessThan(1.5);
    await drag.move({ ...start, x: start.x - 15 });
    expect((await center(plate)).x - pulled).toBeGreaterThan(0.5);
    await expectDragAt(plate, () => drag.move({ ...start, x: start.x + 8 }), start.x + 8);
    await drag.end();
  });
  await expect(first).toHaveAttribute('aria-current', 'page');
  await expectSelectionOn(plate, first, 'x');
});

test('navigation markers stay distinct from the canvas when forced colors hide the plate', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/react-fixture?theme=light&material=solid&lang=en');
  const highlight = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.cssText = 'forced-color-adjust: none; background: Highlight';
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  for (const host of [
    '[data-parity-navigation]',
    '[data-parity-dock]',
    '[data-react-adapter="UiSidebar"]',
  ]) {
    const surface = page.locator(host);
    await expect(surface.locator('.ui-navigation-selection')).toBeHidden();
    const line = surface.locator('.ui-navigation-item--active .ui-navigation-item__indicator');
    await expect(line).toBeVisible();
    await expect(line).toHaveCSS('background-color', highlight);
  }
});

test('stacked Dock keeps keyboard navigation and a distinct current link when forced colors hide the plate', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/react-fixture?theme=light&material=glass&lang=en');
  const dock = page.locator('[data-stacked-dock]');
  const links = dock.getByRole('link');
  await expect(dock.locator('.ui-dock__selection')).toBeHidden();
  await expect(links.first()).toHaveCSS('border-top-width', '2px');
  await links.last().press('Enter');
  await expect(links.last()).toHaveAttribute('aria-current', 'page');
  await expect(links.last()).toHaveCSS('outline-style', 'solid');
  await expect(links.last()).toHaveCSS('border-top-width', '2px');
  await expect(links.first()).toHaveCSS('border-top-width', '1px');
});

test('a Dock drag released away from the navigation returns to its current destination', async ({
  page,
  hasTouch,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/react-fixture?lang=en&material=solid');
  const track = page.locator('[data-parity-dock] .ui-control-surface__group--primary');
  const plate = track.locator('.ui-dock__selection');
  await expect(track.locator('.ui-control-surface__indicator')).toHaveAttribute(
    'data-ready',
    'true',
  );
  const destination = track.getByRole('link').nth(1);
  await expectNavigationDrag(page, hasTouch, track, plate, destination, {
    axis: 'x',
    cancel: true,
  });
  await destination.press('Enter');
  await expect(destination).toHaveAttribute('aria-current', 'page');
});

for (const [adapter, path, selector] of [
  [
    'Vue',
    '/?lang=en&material=solid#navigation-sidebar',
    '#navigation-sidebar[data-design-lab-region="specimen"] .ui-sidebar__nav',
  ],
  [
    'React',
    '/react-fixture?lang=en&material=solid',
    '[data-react-adapter="UiSidebar"] .ui-sidebar__nav',
  ],
] as const) {
  test(`${adapter} Sidebar reveals deep links and group changes without moving focus or the page`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path.replace('?', '?sidebar=audit&'));
    const track = page.locator(selector);
    const plate = track.locator('.ui-navigation-selection');
    const current = track.locator('a[aria-current]');
    const toggle = track.locator('..').getByRole('button', { expanded: true });
    await expect(plate).toHaveAttribute('data-ready', 'true');
    await expect(current).toHaveAttribute('href', /sidebar=audit/);
    await page.evaluate(() => document.fonts.ready);
    const visible = async () => {
      await expectSelectionOn(plate, current, 'y');
      await expect
        .poll(() =>
          track.evaluate((node) => {
            const bounds = node.getBoundingClientRect();
            const row = node.querySelector('a[aria-current]')?.getBoundingClientRect();
            const marker = node.querySelector('.ui-navigation-selection')?.getBoundingClientRect();
            const rail = node.parentElement
              ?.querySelector('.ui-scrollbar[data-orientation="vertical"]')
              ?.getBoundingClientRect();
            if (!row || !marker || !rail) return Infinity;
            return Math.max(
              Math.max(row.right, marker.right) - rail.left,
              bounds.top - Math.min(row.top, marker.top),
              Math.max(row.bottom, marker.bottom) - bounds.bottom,
            );
          }),
        )
        .toBeLessThanOrEqual(1);
    };
    await visible();
    const start = await track.evaluate((node) => node.scrollTop);
    expect(start).toBeGreaterThan(0);
    const scroll = await toggle.evaluate((button) => {
      button.focus({ preventScroll: true });
      return window.scrollY;
    });
    await track.locator('..').evaluate((sidebar) => {
      sidebar.style.blockSize = '230px';
    });
    await visible();
    expect(await track.evaluate((node) => node.scrollTop)).toBeGreaterThan(start);
    for (const link of [track.getByRole('link').first(), track.getByRole('link').last()]) {
      await link.dispatchEvent('click');
      await expect(link).toHaveAttribute('aria-current', 'page');
      await visible();
      await expect(toggle).toBeFocused();
    }
    for (const expanded of [false, true]) {
      await track.evaluate((node) => {
        node.scrollTop = 0;
      });
      await page.keyboard.press('Enter');
      await expect(track.locator('..').getByRole('button', { expanded })).toBeFocused();
      await visible();
    }
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  });

  test(`${adapter} Sidebar drags between links without crossing into another group`, async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(path);
    const track = page.locator(selector);
    const plate = track.locator('.ui-navigation-selection');
    const [first, second] = [track.getByRole('list').first(), track.getByRole('list').last()];
    await expect(plate).toHaveAttribute('data-ready', 'true');
    await expectNavigationDrag(page, hasTouch, track, plate, first.getByRole('link').last(), {
      axis: 'y',
      acrossGroup: second.getByRole('link').first(),
    });
  });
}

test('Sidebar leaves paint room around a brand avatar and keeps the toggle reachable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/react-fixture?lang=en&material=glass');
  const sidebar = page.locator('[data-react-adapter="UiSidebar"] .ui-sidebar');
  const avatar = sidebar.locator('.ui-sidebar__brand .ui-avatar');
  const toggle = sidebar.locator('.ui-sidebar__toggle');
  await sidebar.scrollIntoViewIfNeeded();
  for (const collapsed of [false, true]) {
    await expect(avatar).toBeVisible();
    const room = await avatar.evaluate((node) => {
      const rect = node.getBoundingClientRect();
      const clip = node.closest('.ui-sidebar__brand')?.getBoundingClientRect();
      if (!clip) throw new Error('Missing brand slot');
      return Math.min(rect.left - clip.left, rect.top - clip.top, clip.bottom - rect.bottom);
    });
    expect(room).toBeGreaterThan(0);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', String(collapsed));
  }
});

/** Interrupt the actual slide before a second activation can overtake it. */
async function holdSelection(plate: Locator, activate: () => Promise<void>, progress: number) {
  const held = await plate.evaluateHandle((node, progress) => {
    const state = { ready: false };
    const hold = new MutationObserver(async () => {
      const motions = node
        .getAnimations({ subtree: true })
        .filter(
          (motion) =>
            motion.id === 'selection-glide' ||
            (motion instanceof CSSTransition && !motion.transitionProperty.endsWith('color')),
        );
      if (
        !motions.some((motion) => motion.id === 'selection-glide' && motion.playState === 'running')
      )
        return;
      hold.disconnect();
      for (const motion of motions) motion.pause();
      await Promise.all(motions.map((motion) => motion.ready));
      for (const motion of motions) {
        motion.currentTime = Number(motion.effect?.getTiming().duration) * progress;
      }
      state.ready = true;
    });
    hold.observe(node, { attributes: true, attributeFilter: ['style'] });
    return { state, hold };
  }, progress);
  try {
    await activate();
    await expect.poll(() => held.evaluate(({ state }) => state.ready)).toBe(true);
  } finally {
    await held.evaluate(({ hold }) => hold.disconnect());
    await held.dispose();
  }
}

test('compact Dock keeps the plate inside both ends during edge pulls and rapid reversals', async ({
  page,
  hasTouch,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/frame?theme=light&material=glass&lang=zh#dock');
  const track = page.locator('[data-dock-specimen="compact"] .ui-control-surface__group--primary');
  const first = track.getByRole('link').first();
  const last = track.getByRole('link').last();
  const anchor = track.locator('.ui-control-surface__indicator');
  const plate = track.locator('.ui-dock__selection');
  await first.scrollIntoViewIfNeeded();
  await expect(anchor).toHaveAttribute('data-ready', 'true');
  await page.evaluate(() => document.fonts.ready);
  await holdSelection(anchor, () => last.press('Enter'), 0.25);
  await holdSelection(anchor, () => first.press('Enter'), 0.35);
  const frames = await sampleControlMotion(
    anchor,
    () => last.press('Enter'),
    'transform',
    [0, 0.25, 0.5, 0.65, 0.75, 0.85, 0.95, 0.99, 1],
  );
  const bounds = await track.boundingBox();
  if (!bounds) throw new Error('Missing compact Dock track');
  for (const { x, width } of frames) {
    expect(x - width / 2).toBeGreaterThanOrEqual(bounds.x - 0.5);
    expect(x + width / 2).toBeLessThanOrEqual(bounds.x + bounds.width + 0.5);
  }
  await expect(anchor).toHaveCSS('transform', 'none');
  await expectSelectionOn(plate, last, 'x');
  const start = await center(last);
  const end = await center(first);
  await withPointerDrag(page, hasTouch, async (drag) => {
    await drag.start(start);
    await drag.move({ ...start, x: start.x + 30 });
    await expect(anchor).toHaveAttribute('data-dragging', '');
    expect(Math.abs((await center(plate)).x - start.x)).toBeLessThan(0.5);
    await drag.move({ ...end, x: end.x - 30 }, 5);
    await expect.poll(async () => Math.abs((await center(plate)).x - end.x)).toBeLessThan(0.5);
    await drag.end();
  });
  await expect(first).toHaveAttribute('aria-current', 'page');
  await expectSelectionOn(plate, first, 'x');
});

test('a reversed selection continues from the visible thumb without flashing the old value', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/react-fixture?lang=en&material=glass&contract-fixtures=1');
  const group = page.locator('[data-react-adapter="UiSegmentedControl"]');
  const first = group.getByRole('radio').first();
  const last = group.getByRole('radio').last();
  const thumb = group.locator('.ui-segmented-control__slider');
  await page.evaluate(() => document.fonts.ready);
  await first.scrollIntoViewIfNeeded();
  await expect(thumb).toHaveAttribute('data-ready', 'true');
  await holdSelection(thumb, () => first.press('End'), 0.25);
  await expect(last).toBeChecked();
  const current = await center(thumb);
  expect(current.x).toBeGreaterThan((await center(first)).x + 1);
  expect(current.x).toBeLessThan((await center(last)).x - 1);
  const length = await thumb.evaluate((node) => node.getBoundingClientRect().width);
  const [resumed, next, later] = await expectSelectionRebound(
    thumb,
    () => last.press('Home'),
    'x',
    'translate',
  );
  if (!resumed || !next || !later) throw new Error('Missing frames of the reversed slide');
  expect(Math.abs(resumed.width - length)).toBeLessThan(1);
  expect(next.width).toBeGreaterThan(Math.min(resumed.width, later.width) - 0.5);
  await expect(first).toBeChecked();
  await expectSelectionOn(thumb, first, 'x');
});

test('a narrow segmented track keeps translated labels inside their own buttons', async ({
  page,
}) => {
  await page.goto('/frame?theme=light&lang=en#controls-segmented-control');
  const group = page.locator('#controls-segmented-control .ui-segmented-control').first();
  const options = group.getByRole('radio');
  await expect(options).toHaveCount(3);
  await page.evaluate(() => document.fonts.ready);
  await group.evaluate((element) => element.style.setProperty('inline-size', '11rem'));
  const labels = await group.evaluate(async (node) => {
    const buttons = Array.from(node.querySelectorAll('[role="radio"]'));
    const layout = [node, ...buttons].flatMap((element) =>
      element
        .getAnimations()
        .filter(
          ({ effect }) =>
            effect instanceof KeyframeEffect &&
            Number.isFinite(effect.getComputedTiming().endTime) &&
            effect.getKeyframes().some((frame) => 'width' in frame || 'height' in frame),
        ),
    );
    await Promise.allSettled(layout.map((animation) => animation.finished));
    const track = node.getBoundingClientRect();
    const range = document.createRange();
    return buttons.map((option) => {
      const box = option.getBoundingClientRect();
      const text = option.querySelector('.ui-segmented-control__label');
      if (!text) throw new Error('Missing segmented option label');
      // Range includes unpainted glyphs when a wide fallback font needs clipping.
      // Measure the label viewport, not the button's expanded touch target.
      const viewport = text.getBoundingClientRect();
      range.selectNodeContents(text);
      const line = range.getBoundingClientRect();
      return {
        name: range.toString(),
        lines: range.getClientRects().length,
        insideTrack: box.left >= track.left && box.right <= track.right,
        insideButton: viewport.left >= box.left && viewport.right <= box.right,
        verticalFit: line.top >= box.top && line.bottom <= box.bottom,
        startVisible: line.left >= viewport.left && line.left < viewport.right,
        endVisible: line.right <= viewport.right,
        textWidth: line.width,
        visibleWidth: viewport.width,
        overflow: getComputedStyle(text).overflowX,
        padding: Number.parseFloat(getComputedStyle(option).paddingInlineStart),
        inset: Math.max(viewport.left - box.left, box.right - viewport.right),
      };
    });
  });
  for (const label of labels) {
    expect(label).toMatchObject({
      lines: 1,
      insideTrack: true,
      insideButton: true,
      verticalFit: true,
      startVisible: true,
    });
    if (label.textWidth <= label.visibleWidth) {
      expect(label.endVisible, label.name).toBe(true);
    } else {
      // A constrained label must use the side padding before clipping.
      expect(label.inset, label.name).toBeLessThan(label.padding);
      expect(label.overflow, label.name).toBe('clip');
    }
  }
  await options.last().click();
  await expect(options.last()).toBeChecked();
  await expectSelectionOn(group.locator('.ui-segmented-control__slider'), options.last(), 'x');
});

test('a bare segmented thumb uses the Glass tray blur instead of a moving filter', async ({
  page,
}) => {
  await page.goto('/frame?theme=light&lang=en#controls');
  const tray = page.locator('#controls-surface nav.ui-control-surface').filter({
    has: page.locator('.ui-segmented-control[data-surface="none"]'),
  });
  await expect(tray).toHaveCSS('backdrop-filter', /blur\(/);
  await expect(tray.locator('.ui-segmented-control__slider')).toHaveCSS('backdrop-filter', 'none');
});

test('Sidebar keeps scrolling from an inactive row without navigating', async ({
  page,
  hasTouch,
}) => {
  await page.goto('/react-fixture?lang=en&material=solid');
  const track = page.locator('[data-react-adapter="UiSidebar"] .ui-sidebar__nav');
  const inactive = track.getByRole('link').nth(1);
  await inactive.scrollIntoViewIfNeeded();
  const start = await center(inactive);
  const previous = await track.evaluate((node) => node.scrollTop);
  const url = page.url();
  if (hasTouch) {
    await withPointerDrag(page, hasTouch, async (drag) => {
      await drag.start(start);
      await drag.move({ x: start.x, y: start.y - 60 });
      await drag.move({ x: start.x, y: start.y - 85 });
      await drag.end();
    });
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.wheel(0, 85);
  }
  await expect.poll(() => track.evaluate((node) => node.scrollTop)).toBeGreaterThan(previous + 10);
  await expect(inactive).not.toHaveAttribute('aria-current');
  expect(page.url()).toBe(url);
});
