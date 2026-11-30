import type { Locator } from '@playwright/test';
import { expect, test } from '../../support/e2e';

/** The committed layout box of the indicator, independent of any flight. */
type IndicatorBox = {
  left: string;
  width: string;
  offsetLeft: number;
  offsetWidth: number;
};

/** One style write of the indicator while a flight is running. */
type FlightSample = IndicatorBox & { transform: string };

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

/**
 * A click under software rendering can take longer than the 420ms indicator
 * flight, so reading `style.transform` after `click()` resolves samples a
 * flight that has already committed and cleared itself. Record the flight in
 * the page instead, from the write that sets the transform to the commit that
 * clears it, and assert on the recording. The recorder freezes at the commit:
 * a follow-up measurement may start another short flight, and that belongs to
 * the next interaction, not this one.
 */
const clickAndRecordIndicatorFlight = async (
  indicator: Locator,
  target: Locator,
): Promise<{ samples: FlightSample[]; commit: FlightCommit }> => {
  await indicator.evaluate((element) => {
    const node = element as HTMLElement;
    const samples: FlightSample[] = [];
    let started = false;
    let commit: FlightCommit | undefined;
    const readBox = (): IndicatorBox => ({
      left: node.style.left,
      width: node.style.width,
      offsetLeft: node.offsetLeft,
      offsetWidth: node.offsetWidth,
    });
    const record = () => {
      if (commit) return;
      const box = readBox();
      samples.push({ ...box, transform: node.style.transform });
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
  for (const sample of flying) {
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
  // One bar travels its path: the flight is a translate only. The destination
  // size is committed before it starts, so a scale here would stretch the bar
  // mid-flight and read as a drag.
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

    for (const theme of ['light', 'dark'] as const) {
      test(`the indicator glides on transform and settles on the active item in ${theme}`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(`/frame?theme=${theme}&lang=en#dock`);
        const dock = page.locator('[data-dock-specimen="standard"] .ui-dock');
        const items = dock.locator('.ui-navigation-item');
        const indicator = dock.locator('.ui-control-surface__indicator');
        await expect(indicator).toHaveAttribute('data-ready', 'true');
        expect(
          await indicator.evaluate((element) => getComputedStyle(element).transitionProperty),
        ).toBe('transform');
        const timing = await indicator.evaluate((element) => {
          const style = getComputedStyle(element);
          return {
            duration: style.transitionDuration,
            easing: style.transitionTimingFunction,
          };
        });
        expect(timing.duration).toBe('0.24s');
        expect(timing.easing).toBe('cubic-bezier(0.22, 1, 0.36, 1)');

        const settleOn = async (index: number) => {
          const before = await readIndicatorBox(indicator);
          const { samples, commit } = await clickAndRecordIndicatorFlight(
            indicator,
            items.nth(index),
          );
          expectTransformFlight(samples, commit);
          // The commit clears the transform and writes the settled geometry.
          expect(commit.box.width).not.toBe(before.width);
          expect(commit.box).not.toEqual(before);
          await expectIndicatorOnActiveMarker(indicator);
        };

        await settleOn(1);
        await settleOn(3);

        // Rapid consecutive selections retarget the flight and settle on the last item.
        await items.nth(0).click();
        await items.nth(2).click();
        await items.nth(1).click();
        await expect
          .poll(() => indicator.evaluate((element) => (element as HTMLElement).style.transform))
          .toBe('');
        await expectIndicatorOnActiveMarker(indicator);
        expect(errors).toEqual([]);
      });
    }

    test('the indicator settles on the active item inside a magnified preview', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/?theme=light&lang=en&fps=0#controls-surface', {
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
        const box = await indicator.boundingBox();
        if (!box) throw new Error('Missing indicator geometry');
        expect(box.x).toBeGreaterThanOrEqual(stage.x);
        expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
      };

      await settleInside(1);
      await settleInside(2);
    });

    test('the indicator commits directly to the active item when motion is reduced', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/frame?theme=light&lang=en#dock');
      const dock = page.locator('[data-dock-specimen="standard"] .ui-dock');
      const indicator = dock.locator('.ui-control-surface__indicator');
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      await dock.locator('.ui-navigation-item').nth(2).click();
      expect(await indicator.evaluate((element) => (element as HTMLElement).style.transform)).toBe(
        '',
      );
      await expectIndicatorOnActiveMarker(indicator);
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
      expect(await indicator.evaluate((element) => (element as HTMLElement).offsetWidth)).toBe(
        compactWidth,
      );
    });

    test('the React dock indicator shares the transform flight contract', async ({ page }) => {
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
      expect(errors).toEqual([]);
    });
  });
});
