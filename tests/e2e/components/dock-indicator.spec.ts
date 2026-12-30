import type { Locator } from '@playwright/test';
import { measureContrast } from '../../support/contrast';
import { expect, test } from '../../support/e2e';
import { chooseOption, showInspector } from '../../support/playground';

/** The committed layout box of the indicator, independent of any flight. */
type IndicatorBox = {
  left: string;
  width: string;
  offsetLeft: number;
  offsetWidth: number;
};

/** One style write of the indicator while a flight is running. */
type FlightSample = IndicatorBox & {
  transform: string;
  backgroundOffset: number;
  indicatorOffset: number;
};

/** The committed layout box the flight landed on. */
type FlightCommit = { box: IndicatorBox };

type FlightRecorder = {
  committed: () => FlightCommit | undefined;
  stop: () => { samples: FlightSample[]; commit: FlightCommit };
};

type FlightHost = Window & { __neoverseIndicatorFlight?: FlightRecorder };

/** Reads the committed layout box; the flight lives only in the transform. */
const readIndicatorBox = (indicator: Locator): Promise<IndicatorBox> =>
  indicator.evaluate((element) => {
    const node = element as HTMLElement;
    return {
      left: node.style.left,
      width: node.style.width,
      offsetLeft: node.offsetLeft,
      offsetWidth: node.offsetWidth,
    };
  });

/** A software-rendered click can outlast the flight. Record through its first commit in-page. */
const clickAndRecordIndicatorFlight = async (
  indicator: Locator,
  target: Locator,
): Promise<{ samples: FlightSample[]; commit: FlightCommit }> => {
  await indicator.evaluate((element) => {
    const node = element as HTMLElement;
    const background = node.querySelector('.ui-navigation-selection');
    if (!background) throw new Error('The navigation selection background is missing');
    const samples: FlightSample[] = [];
    let started = false;
    let commit: FlightCommit | undefined;
    const readBox = (): IndicatorBox => ({
      left: node.style.left,
      width: node.style.width,
      offsetLeft: node.offsetLeft,
      offsetWidth: node.offsetWidth,
    });
    const center = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return rect.left + rect.width / 2;
    };
    const record = () => {
      if (commit) return;
      const item = node.parentElement?.querySelector('.ui-navigation-item--active');
      const marker = item?.querySelector('.ui-navigation-item__indicator');
      if (!item || !marker) return;
      const box = readBox();
      samples.push({
        ...box,
        transform: node.style.transform,
        backgroundOffset: center(background) - center(item),
        indicatorOffset: center(node) - center(marker),
      });
      if (node.style.transform !== '') {
        started = true;
        return;
      }
      if (!started) return;
      commit = { box };
    };
    const changes = new MutationObserver(record);
    changes.observe(node, { attributes: true, attributeFilter: ['style'] });
    (window as unknown as FlightHost).__neoverseIndicatorFlight = {
      committed: () => commit,
      stop: () => {
        changes.disconnect();
        delete (window as unknown as FlightHost).__neoverseIndicatorFlight;
        if (!commit) throw new Error('The indicator flight never committed');
        return { samples, commit };
      },
    };
  });
  const page = indicator.page();
  await target.click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as FlightHost).__neoverseIndicatorFlight?.committed() !== undefined,
      ),
    )
    .toBe(true);
  return page.evaluate(() => {
    const recorder = (window as unknown as FlightHost).__neoverseIndicatorFlight;
    if (!recorder) throw new Error('The indicator flight recorder is not installed');
    return recorder.stop();
  });
};

/**
 * The flight must be a compositor transform of the committed layout box, and
 * its final vector must equal the geometry the commit lands on. Sampling
 * painted frames is not part of the proof: the software compositor starves
 * requestAnimationFrame during a WebKit click, so only the style writes are
 * deterministic across engines.
 */
const expectTransformFlight = (samples: FlightSample[], commit: FlightCommit): void => {
  const flying = samples.filter((sample) => sample.transform.includes('translate'));
  if (flying.length === 0) throw new Error('The indicator never started a transform flight');
  expect(
    Math.max(...flying.map(({ backgroundOffset }) => Math.abs(backgroundOffset))),
  ).toBeGreaterThan(1);
  for (const sample of flying) {
    expect(Math.abs(sample.backgroundOffset - sample.indicatorOffset)).toBeLessThan(0.5);
    // The layout box (left/width and offsetLeft/offsetWidth) excludes the
    // transform, so it must stay at the committed geometry while the plate
    // flies: a per-frame layout would move it with the animation.
    expect(
      Math.abs(sample.offsetLeft - Math.round(Number.parseFloat(sample.left))),
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(sample.offsetWidth - Math.round(Number.parseFloat(sample.width))),
    ).toBeLessThanOrEqual(1);
  }
  const last = flying[flying.length - 1];
  if (last === undefined) throw new Error('The indicator flight has no samples');
  // Only the background stretches. The thin marker translates without scaling.
  const parts = Array.from(
    last.transform.matchAll(/([a-z]+)\(([^)]*)\)/g),
    ([, name = '', args = '']) => ({
      name,
      args: args.split(',').map((arg) => Number.parseFloat(arg)),
    }),
  );
  expect(parts.some((part) => part.name === 'scale')).toBe(false);
  const translate = parts.find((part) => part.name === 'translate');
  if (!translate) throw new Error(`Unexpected indicator flight transform: ${last.transform}`);
  const [translateX = Number.NaN, translateY = 0] = translate.args;
  expect(
    Math.abs(translateX - (Number.parseFloat(commit.box.left) - Number.parseFloat(last.left))),
  ).toBeLessThan(0.5);
  expect(Math.abs(translateY)).toBeLessThan(0.5);
};

test('frame Dock keeps soft outer gradients and a dotted stage', async ({ page }) => {
  await page.goto('/frame?theme=dark&material=glass&lang=en#dock');

  const backdrop = page.locator('#dock-component .playground-material-backdrop');
  // Firefox serializes one computed value per painted background layer.
  await expect(backdrop).toHaveCSS('background-size', /^auto(?:\s*,\s*auto)*$/);
  await expect(backdrop).toHaveCSS('background-repeat', 'no-repeat');

  const stages = backdrop.locator('[data-dock-preview]');
  await expect(stages).toHaveCount(3);
  for (const stage of await stages.all()) {
    await expect(stage).toHaveCSS('background-size', /^24px 24px,/);
    await expect(stage.locator('.ui-dock')).toBeVisible();
  }
});

test.describe('navigation', () => {
  test.describe('dock shared indicator', () => {
    const indicatorGeometry = (indicator: Element) => {
      const rect = indicator.getBoundingClientRect();
      const group = indicator.closest('.ui-control-surface__group');
      const marker = group?.querySelector(
        '.ui-navigation-item--active .ui-navigation-item__indicator',
      );
      if (!marker) throw new Error('Active navigation marker is missing');
      const target = marker.getBoundingClientRect();
      return {
        left: Math.abs(rect.left - target.left),
        top: Math.abs(rect.top - target.top),
        width: Math.abs(rect.width - target.width),
        height: Math.abs(rect.height - target.height),
        radius: getComputedStyle(indicator).borderRadius,
        markerRadius: getComputedStyle(marker).borderRadius,
      };
    };

    /**
     * The committed geometry can still land a sub-pixel correction after the
     * transition ends, so convergence is polled instead of sampled once.
     */
    const expectIndicatorOnActiveMarker = async (indicator: Locator): Promise<void> => {
      await expect
        .poll(async () => {
          const geometry = await indicator.evaluate(indicatorGeometry);
          return Math.max(geometry.left, geometry.top, geometry.width, geometry.height);
        })
        .toBeLessThan(0.5);
      const geometry = await indicator.evaluate(indicatorGeometry);
      expect(geometry.radius).toBe(geometry.markerRadius);
    };

    const expectBackgroundOnActiveItem = async (surface: Locator): Promise<void> => {
      const background = surface.locator('.ui-navigation-selection');
      const active = surface.locator('.ui-navigation-item--active');
      await expect(background).toBeVisible();
      await expect(active).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect
        .poll(() =>
          background.evaluate((element) => {
            const item = element
              .closest('.ui-control-surface__group--primary')
              ?.querySelector('.ui-navigation-item--active');
            if (!item) throw new Error('Active navigation item is missing');
            const plate = element.getBoundingClientRect();
            const target = item.getBoundingClientRect();
            return Math.max(
              Math.abs(plate.left - target.left),
              Math.abs(plate.top - target.top),
              Math.abs(plate.width - target.width),
              Math.abs(plate.height - target.height),
            );
          }),
        )
        .toBeLessThan(0.5);
    };

    const standardDock = '[data-dock-specimen="standard"] .ui-dock';
    for (const [name, url, selector] of [
      ['Light Dock', '/frame?theme=light&lang=en#dock', standardDock],
      ['Dark Dock', '/frame?theme=dark&lang=en#dock', standardDock],
      ['Vue ControlSurface', '/?lang=en&material=solid#controls-surface', '#controls-surface nav'],
      [
        'React ControlSurface',
        '/react-fixture?lang=en&material=frosted',
        '[data-parity-navigation]',
      ],
    ] as const) {
      test(`${name} selection background and indicator glide together`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(url);
        const surface = page.locator(selector);
        const items = surface.locator('.ui-navigation-item');
        const indicator = surface.locator('.ui-control-surface__indicator');
        await expect(indicator).toHaveAttribute('data-ready', 'true');
        await page.evaluate(() => document.fonts.ready);
        await expectBackgroundOnActiveItem(surface);
        await expect(indicator).toHaveCSS('transition-property', 'transform');
        await expect(indicator).not.toHaveCSS('transition-duration', '0s');

        const settleOn = async (index: number) => {
          const before = await readIndicatorBox(indicator);
          const { samples, commit } = await clickAndRecordIndicatorFlight(
            indicator,
            items.nth(index),
          );
          expectTransformFlight(samples, commit);
          expect(commit.box.width).not.toBe(before.width);
          await expectIndicatorOnActiveMarker(indicator);
          await expectBackgroundOnActiveItem(surface);
        };

        await settleOn(1);
        if (selector === standardDock) await settleOn(3);

        // Rapid consecutive selections retarget the flight and settle on the last item.
        await items.first().click();
        if ((await items.count()) > 2) await items.nth(2).click();
        await items.nth(1).click();
        await expect
          .poll(() => indicator.evaluate((element) => (element as HTMLElement).style.transform))
          .toBe('');
        await expectIndicatorOnActiveMarker(indicator);
        await expectBackgroundOnActiveItem(surface);
        expect(errors).toEqual([]);
      });
    }

    test('the indicator settles on the active item inside a magnified preview', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/playground?theme=light&lang=en&fps=0#controls-surface', {
        waitUntil: 'domcontentloaded',
      });
      const surface = page.locator('#controls-surface .ui-control-surface');
      const indicator = surface.locator('.ui-control-surface__indicator');
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      await page.locator('[data-stage-zoom="range"]').getByRole('slider').fill('750');
      const stage = await surface.boundingBox();
      if (!stage) throw new Error('Missing navigation geometry');

      const settleInside = async (index: number) => {
        await surface.locator('.ui-navigation-item').nth(index).click();
        await expect
          .poll(() => indicator.evaluate((element) => (element as HTMLElement).style.transform))
          .toBe('');
        await expectIndicatorOnActiveMarker(indicator);
        await expectBackgroundOnActiveItem(surface);
        const box = await indicator.boundingBox();
        if (!box) throw new Error('Missing indicator geometry');
        expect(box.x).toBeGreaterThanOrEqual(stage.x);
        expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
      };

      await settleInside(1);
      await settleInside(2);
    });

    test('the Dock selection background and indicator land directly when motion is reduced', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/frame?theme=light&lang=en#dock');
      const dock = page.locator('[data-dock-specimen="standard"] .ui-dock');
      const indicator = dock.locator('.ui-control-surface__indicator');
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      // Compare the marker and the item in the same font, not across a font swap.
      await page.evaluate(() => document.fonts.ready);
      await dock.locator('.ui-navigation-item').nth(2).click();
      expect(await indicator.evaluate((element) => (element as HTMLElement).style.transform)).toBe(
        '',
      );
      await expectIndicatorOnActiveMarker(indicator);
      await expectBackgroundOnActiveItem(dock);
      const fraction = await indicator.evaluate((bar) => {
        const item = bar.parentElement?.querySelector('.ui-navigation-item--active');
        if (!item) throw new Error('Missing active Dock item');
        return bar.getBoundingClientRect().width / item.getBoundingClientRect().width;
      });
      expect(fraction).toBeCloseTo(0.33, 2);
    });

    test('the compact dock indicator settles on the smaller compact geometry', async ({ page }) => {
      await page.goto('/frame?theme=light&lang=en#dock');
      const standard = page.locator(
        '[data-dock-specimen="standard"] .ui-control-surface__indicator',
      );
      const compact = page.locator('[data-dock-specimen="compact"] .ui-dock');
      const indicator = compact.locator('.ui-control-surface__indicator');
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      const standardWidth = await standard.evaluate(
        (element) => (element as HTMLElement).offsetWidth,
      );
      const compactWidth = await indicator.evaluate(
        (element) => (element as HTMLElement).offsetWidth,
      );
      expect(compactWidth).toBeLessThan(standardWidth);
      await compact.locator('.ui-navigation-item').nth(3).click();
      await expect
        .poll(() => indicator.evaluate((element) => (element as HTMLElement).style.transform))
        .toBe('');
      await expectIndicatorOnActiveMarker(indicator);
      await expectBackgroundOnActiveItem(compact);
      expect(await indicator.evaluate((element) => (element as HTMLElement).offsetWidth)).toBe(
        compactWidth,
      );
    });

    test('Dock switches its shell and selected item between rounded rectangles and capsules', async ({
      browserName,
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/?lang=en&material=glass#dock-component');
      const dock = page.locator('#dock-component[data-design-lab-region="specimen"] nav');
      const inspector = await showInspector(page, hasTouch);
      const indicator = dock.locator('.ui-control-surface__indicator');
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      await expect(dock).toHaveCSS('flex-direction', 'row');
      for (const shape of ['rounded', 'pill'] as const) {
        const label = shape === 'rounded' ? 'Rounded' : 'Pill';
        await chooseOption(inspector, 'shape', label);
        await expect(dock).toHaveAttribute('data-shape', shape);
        const observed = await dock.evaluate((shell) => {
          const parts = shell.querySelectorAll('.ui-navigation-item, .ui-navigation-selection');
          return [shell, ...parts].map((node) => {
            const style = getComputedStyle(node);
            const r = parseFloat(style.borderTopLeftRadius);
            const pill = parseFloat(style.getPropertyValue('--neoverse-radius-pill'));
            const curve = style.getPropertyValue('corner-shape');
            const contour = 'superellipse(1.58496)';
            const continuous = curve === contour;
            if (r === pill) return continuous ? 'distorted' : 'pill';
            if (CSS.supports('corner-shape', contour) !== continuous) return 'mismatch';
            return r > 0 ? 'rounded' : 'square';
          });
        });
        expect(new Set(observed)).toEqual(new Set([shape]));
      }
      if (hasTouch) await page.keyboard.press('Escape');
      const links = dock.getByRole('link');
      const first = links.first();
      const next = links.nth(1);
      // Enter on a programmatically focused link can retain pointer modality
      // after the Inspector click. Navigate by keyboard before checking the ring.
      // WebKit's default keyboard policy skips links in sequential focus navigation.
      if (browserName !== 'webkit') {
        await first.press('Tab');
        await expect(next).toBeFocused();
        await next.press('Shift+Tab');
        await expect(first).toBeFocused();
      }
      await first.press('Enter');
      await expect(first).toBeFocused();
      await expect(first).toHaveCSS('outline-style', 'solid');
      await next.press('Enter');
      await expect(next).toHaveAttribute('aria-current', 'location');
      await expectBackgroundOnActiveItem(dock);
      await links.last().press('Tab');
      const reset = dock.getByRole('button', { name: 'Return to start' });
      const trailing = dock.locator('.ui-control-surface__group--trailing');
      await expect(trailing).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(trailing).toHaveCSS('background-image', 'none');
      await expect(trailing).toHaveCSS('box-shadow', 'none');
      await expect(reset).toBeFocused();
      if (hasTouch) await reset.tap();
      else await reset.press('Enter');
      await expect(first).toHaveAttribute('aria-current', 'location');
    });

    test('stacked Dock fits a fifth destination and clears a removed selection', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/frame?theme=light&material=glass&lang=zh#dock');
      const dock = page.locator('[data-dock-specimen="stacked"] nav');
      const toggle = page.locator('[data-dock-profile-toggle]');
      const links = dock.getByRole('link');
      await expect(links).toHaveCount(4);
      const before = await dock.evaluate((el) => el.clientWidth);
      const itemWidth = await links.first().evaluate((el) => el.clientWidth);
      await toggle.click();
      await expect(links).toHaveCount(5);
      expect(await dock.evaluate((el) => el.clientWidth)).toBeGreaterThan(before);
      expect(await links.first().evaluate((el) => el.clientWidth)).toBe(itemWidth);
      await links.last().press('Enter');
      await expect(links.last()).toHaveAttribute('aria-current', 'page');
      for (const width of [390, 360, 320]) {
        await page.setViewportSize({ width, height: 844 });
        await expectBackgroundOnActiveItem(dock);
        const boxes = await links.evaluateAll((nodes) =>
          nodes.map((el) => el.getBoundingClientRect()),
        );
        if (!boxes[0]) throw new Error('Missing stacked destinations');
        for (const box of boxes) {
          expect(box.width).toBeCloseTo(boxes[0].width, 0);
          expect(box.width).toBeGreaterThanOrEqual(44);
          expect(box.right).toBeLessThanOrEqual(width);
          expect(box.left).toBeGreaterThanOrEqual(0);
        }
      }
      await toggle.click();
      await expect(dock.locator('[aria-current]')).toHaveCount(0);
      await expect(dock.locator('.ui-dock__selection')).toBeHidden();
      await links.first().click();
      await expectBackgroundOnActiveItem(dock);
    });

    test('stacked Dock keeps icons above readable labels when text doubles', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto('/react-fixture?theme=dark&lang=zh&material=frosted');
      const dock = page.locator('[data-stacked-dock]');
      await expectBackgroundOnActiveItem(dock);
      const marker = dock.locator('.ui-control-surface__indicator');
      await expect(marker.locator('[data-neoverse-content-reveal]')).toHaveCSS('display', 'none');
      for (const scale of [100, 200]) {
        await page.evaluate((size) => {
          document.documentElement.style.fontSize = `${size}%`;
        }, scale);
        const links = dock.getByRole('link');
        await expect(links).toHaveCount(3);
        for (const link of await links.all()) {
          const icon = await link.locator('svg').boundingBox();
          const text = link.locator('.ui-navigation-item__label');
          const label = await text.boundingBox();
          const item = await link.boundingBox();
          if (!icon || !label || !item) throw new Error('Missing navigation item, icon or label');
          expect(icon.y + icon.height).toBeLessThan(label.y);
          expect(icon.x + icon.width / 2).toBeCloseTo(label.x + label.width / 2, 0);
          expect(item.height).toBeGreaterThanOrEqual((48 * scale) / 100);
          expect(item.x + item.width).toBeLessThanOrEqual(320);
          const readable = await text.evaluate((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            const glyphs = range.getBoundingClientRect();
            const box = el.getBoundingClientRect();
            return (
              el.scrollWidth <= el.clientWidth &&
              (getComputedStyle(el).overflowY === 'visible' ||
                (glyphs.top >= box.top && glyphs.bottom <= box.bottom))
            );
          });
          expect(readable).toBe(true);
        }
        expect(await dock.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
        await expectBackgroundOnActiveItem(dock);
      }
    });

    test('the React Dock selection background and indicator glide together', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto('/react-fixture?theme=light&lang=en');
      const dock = page.locator('[data-parity-dock]');
      const items = dock.locator('.ui-navigation-item');
      const indicator = dock.locator('.ui-control-surface__indicator');
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      expect(
        await indicator.evaluate((element) => getComputedStyle(element).transitionProperty),
      ).toBe('transform');

      const before = await readIndicatorBox(indicator);
      const { samples, commit } = await clickAndRecordIndicatorFlight(indicator, items.nth(1));
      expectTransformFlight(samples, commit);
      expect(commit.box).not.toEqual(before);
      await expectIndicatorOnActiveMarker(indicator);
      await expectBackgroundOnActiveItem(dock);
      expect(errors).toEqual([]);
    });
  });
});

test.describe('Dock glass boundary', () => {
  test('dark Glass pagination and segmented selections stay as visible as the Dock selection', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/react-fixture?theme=dark&material=glass&lang=en&contract-fixtures=1');
    const dock = page.locator('[data-parity-dock]');
    const selection = dock.locator('.ui-dock__selection');
    await expect(selection).toBeVisible();
    const paint = await selection.evaluate((element) => {
      const { backgroundColor, backgroundImage, backdropFilter } = getComputedStyle(element);
      return { backgroundColor, backgroundImage, backdropFilter };
    });
    const ink = await dock
      .locator('.ui-navigation-item--active')
      .evaluate((element) => getComputedStyle(element).color);
    for (const [component, plate, label] of [
      ['UiPagination', '.ui-pagination__indicator', '[aria-current="page"]'],
      ['UiSegmentedControl', '.ui-segmented-control__slider', '[aria-checked="true"]'],
    ] as const) {
      const root = `[data-react-adapter="${component}"]`;
      const fill = `${root} ${plate}`;
      const indicator = page.locator(fill);
      await expect(indicator).toBeVisible();
      await expect(indicator).toHaveCSS('background-color', paint.backgroundColor);
      await expect(indicator).toHaveCSS('background-image', paint.backgroundImage);
      await expect(indicator).toHaveCSS('backdrop-filter', paint.backdropFilter);
      await expect(page.locator(`${root} ${label}`)).toHaveCSS('color', ink);
      const [contrast] = await page.evaluate(measureContrast, [{ fill }]);
      expect(contrast?.ratio, component).toBeGreaterThanOrEqual(1.5);
    }
  });

  for (const [framework, url, selector, selectionDockSelector = selector] of [
    [
      'Vue',
      '/frame?theme=dark&material=glass&lang=en#dock',
      '[data-dock-specimen="standard"] .ui-dock',
    ],
    [
      'React',
      '/react-fixture?theme=dark&material=glass&lang=en&contract-fixtures=1',
      '[data-react-adapter="UiDock"]',
      '[data-parity-dock]',
    ],
  ] as const) {
    test(`${framework}: the dark Glass Dock stays free of outlines on hover`, async ({ page }) => {
      await page.goto(url);
      const dock = page.locator(selector).first();
      await dock.scrollIntoViewIfNeeded();
      await expect(dock).toHaveCSS('backdrop-filter', /blur\(12px\)/);
      await expect(dock).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
      await expect(dock).toHaveCSS('box-shadow', 'none');

      const canHover = await page.evaluate(() => matchMedia('(hover: hover)').matches);
      if (canHover) {
        await dock.hover();
        await expect(dock).toHaveCSS('box-shadow', 'none');
        await expect(dock).toHaveCSS('backdrop-filter', /blur\(12px\)/);
      }
    });

    test(`${framework}: the dark Glass Dock selection keeps one soft edge on hover`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(url);

      const selectionDock = page.locator(selectionDockSelector);
      const selection = selectionDock.locator('.ui-dock__selection');
      const active = selectionDock.locator('.ui-navigation-item--active');
      await expect(selection).toBeVisible();
      await expect(selection).toHaveCSS('backdrop-filter', /blur\(12px\)/);
      await expect(selection).toHaveCSS('border-top-width', '0px');
      const selectionShadow = await selection.evaluate((el) => getComputedStyle(el).boxShadow);
      expect(selectionShadow).toContain('inset');
      await expect(selection).toHaveCSS('transition-property', /^scale,\s*background-color$/);
      const durations = await selection.evaluate((el) => getComputedStyle(el).transitionDuration);
      expect(Math.min(...durations.split(',').map(Number.parseFloat))).toBeGreaterThan(0);
      await expect(active).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
      await expect(active).toHaveCSS('box-shadow', 'none');

      const canHover = await page.evaluate(() => matchMedia('(hover: hover)').matches);
      if (canHover) {
        const plate = `${selectionDockSelector} .ui-dock__selection`;
        const contrastTargets = [
          { fill: plate },
          { text: `${selectionDockSelector} .ui-navigation-item--active`, plate },
        ];
        const [rest] = await page.evaluate(measureContrast, contrastTargets);
        const restFill = await selection.evaluate(
          (element) => getComputedStyle(element).backgroundColor,
        );
        await active.hover();
        await expect(selection).not.toHaveCSS('background-color', restFill);
        const hoverFill = await selection.evaluate(async (element) => {
          await Promise.all(element.getAnimations().map((animation) => animation.finished));
          return getComputedStyle(element).backgroundColor;
        });
        const [hover, label] = await page.evaluate(measureContrast, contrastTargets);
        expect(hover?.ratio ?? 0).toBeGreaterThanOrEqual((rest?.ratio ?? 0) + 0.15);
        expect(label?.ratio ?? 0).toBeGreaterThanOrEqual(4.5);
        await expect(selection).toHaveCSS('border-top-width', '0px');
        await expect(selection).toHaveCSS('box-shadow', selectionShadow);
        await expect(active).toHaveCSS('box-shadow', 'none');
        await page.mouse.down();
        try {
          await expect(selection).not.toHaveCSS('background-color', restFill);
          await expect(selection).not.toHaveCSS('background-color', hoverFill);
          await expect(selection).toHaveCSS('border-top-width', '0px');
        } finally {
          await page.mouse.up();
        }
        await page.mouse.move(0, 0);
        await expect(selection).toHaveCSS('background-color', restFill);
      }
    });
  }

  for (const material of ['solid', 'frosted'] as const) {
    test(`the Dock selection keeps ${material} feedback on hover and press`, async ({
      page,
      hasTouch,
    }) => {
      await page.goto(`/frame?theme=light&material=${material}&lang=en#dock`);
      const dock = page.locator('[data-dock-specimen="standard"] .ui-dock');
      const active = dock.locator('.ui-navigation-item--active');
      const selection = dock.locator('.ui-dock__selection');
      await expect(selection).toBeVisible();
      await expect(selection).toHaveCSS('background-image', 'none');
      if (hasTouch) {
        await active.tap();
        await expect(selection).toHaveCSS('background-image', 'none');
        return;
      }

      const quietHover = await active.evaluate((element, material) => {
        const color = getComputedStyle(element).getPropertyValue(
          `--neoverse-material-${material}-hover`,
        );
        const reference = document.createElement('span').style;
        reference.backgroundImage = `linear-gradient(${color}, ${color})`;
        return reference.backgroundImage;
      }, material);
      await active.hover();
      const hover = await selection.evaluate(
        (element) => getComputedStyle(element).backgroundImage,
      );
      expect(hover).toMatch(/^linear-gradient\((\w+\([^()]+\)), \1\)$/);
      expect(hover).not.toBe(quietHover);
      await page.mouse.down();
      try {
        const press = await selection.evaluate(
          (element) => getComputedStyle(element).backgroundImage,
        );
        expect(press).toMatch(/^linear-gradient\((\w+\([^()]+\)), \1\)$/);
        expect(press).not.toBe(hover);
      } finally {
        await page.mouse.up();
      }
      await expect(selection).toHaveCSS('background-image', hover);
      await page.mouse.move(0, 0);
      await expect(selection).toHaveCSS('background-image', 'none');
    });
  }
});
