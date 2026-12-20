import type { Locator, Page } from '@playwright/test';
import { expect, test, withPointerDrag } from '../../support/e2e';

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
    await drag.move(held, 5);
    await expect
      .poll(async () => Math.abs((await center(plate))[axis] - held[axis]))
      .toBeLessThanOrEqual(3);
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
    await drag.end();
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
  });
}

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
