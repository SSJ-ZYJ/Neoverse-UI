import { writeFile } from 'node:fs/promises';
import { expect, type TestInfo, test } from '@playwright/test';
import { captureOpticalFrames } from '../support/glass-capture';
import { measureCornerOptics } from '../support/glass-corner-optics';
import {
  expectBackdropColor,
  expectLiveResponse,
  measureLiveBackdrop,
} from '../support/glass-live-optics';
import {
  installOpticsProbe,
  measureOptics,
  type OpticsMetrics,
  opticsBackdrops,
  opticsThemes,
  opticsTiers,
} from '../support/glass-optics';

async function attachOpticalFailure(
  testInfo: TestInfo,
  captures: { lit: Buffer; unlit: Buffer },
  name = 'optics',
): Promise<void> {
  await testInfo.attach(`${name}-lit`, { body: captures.lit, contentType: 'image/png' });
  await testInfo.attach(`${name}-unlit`, { body: captures.unlit, contentType: 'image/png' });
}

function expectContinuousRim({ contour }: OpticsMetrics) {
  for (const [corner, { maximumGap, largestStep, peak }] of Object.entries(contour)) {
    expect(maximumGap, `${corner} missing arc or tangent`).toBeLessThanOrEqual(3);
    // A catch must spread beyond a single step, allowing two levels of rounding.
    expect(largestStep, `${corner} abrupt catch`).toBeLessThanOrEqual(0.75 * peak + 2);
  }
}

test.describe('Aurora Glass optical diagnostics', () => {
  for (const [deviceScaleFactor, zoom] of [
    [1, 1],
    [2, 1],
    [2, 1.25],
  ] as const) {
    test.describe(`corner registration at DPR ${deviceScaleFactor} and ${zoom * 100}% zoom`, () => {
      test.use({ deviceScaleFactor });

      for (const theme of opticsThemes) {
        const scope = deviceScaleFactor === 2 && zoom === 1 ? '@optics-full' : '@optics-smoke';
        test(`${theme} Round and Continuous Glass rims follow the visible corners behind Solid and Frosted surfaces ${scope}`, async ({
          page,
        }, testInfo) => {
          const captures = await measureCornerOptics(page, theme, deviceScaleFactor, zoom);
          const { supported, round, continuous } = captures.metrics;
          await writeFile(
            testInfo.outputPath('optics-corners.json'),
            JSON.stringify(captures.metrics, null, 2),
          );
          try {
            for (const name of ['upperLeft', 'upperRight', 'lowerLeft', 'lowerRight'] as const) {
              const baseline = round[name];
              const candidate = continuous[name];
              // A pair of identical outlines cannot prove Continuous alignment.
              // The covers use the opposite geometry from the Glass underneath.
              expect(baseline.diagonal, `${name} round CSS reference`).toBeCloseTo(14, 0);
              const arcShift = baseline.diagonal - candidate.diagonal;
              const cutShift = candidate.cssCut - baseline.cssCut;
              if (supported) {
                const diagonal = 48 * (1 - Math.cbrt(0.5));
                expect(candidate.diagonal, `${name} cubic CSS reference`).toBeCloseTo(diagonal, 0);
                expect(candidate.fringeRatio, `${name} aliased rim`).toBeLessThan(0.5);
                expect(cutShift, `${name} distinct ${candidate.cover} cuts`).toBeGreaterThan(3);
              } else {
                expect(arcShift, `${name} fallback contour`).toBe(0);
                expect(cutShift, `${name} fallback occlusion`).toBe(0);
              }
              for (const [shape, corner] of [
                ['Round', baseline],
                ['Continuous', candidate],
              ] as const) {
                const label = `${shape} ${name}`;
                expect(corner.missing, `${label} unlit scanlines`).toBeLessThanOrEqual(3);
                expect(corner.maxOffset, `${label} peak vs CSS`).toBeLessThanOrEqual(1.5);
                expect(corner.strayLight, `${label} detached rim`).toBeLessThan(2);
                const cover = `${label} behind ${corner.cover}`;
                expect(corner.gaps, `${cover} premature clipping`).toBeLessThanOrEqual(2);
                expect(Math.abs(corner.cutError), `${cover} rim end vs CSS`).toBeLessThanOrEqual(2);
                if (theme === 'light') {
                  expect(corner.strayChroma, `${label} detached saturation`).toBe(0);
                  if (corner.chromaCoverage !== null && corner.chromaCutError !== null) {
                    expect(corner.chromaCoverage, `${label} saturation`).toBeGreaterThan(0.9);
                    expect(
                      Math.abs(corner.chromaCutError),
                      `${cover} saturation end vs CSS`,
                    ).toBeLessThanOrEqual(2);
                  }
                }
              }
            }
          } catch (error) {
            await attachOpticalFailure(testInfo, captures);
            await testInfo.attach('optics-css-silhouettes', {
              body: captures.mask,
              contentType: 'image/png',
            });
            throw error;
          }
        });
      }
    });
  }

  for (const theme of opticsThemes) {
    for (const tier of opticsTiers) {
      const extraBackdrop = theme === 'dark' ? 'dark-canvas' : 'muted-mauve';
      for (const backdrop of [...opticsBackdrops, extraBackdrop] as const) {
        const paleStandard = theme === 'light' && tier === 'elevated' && backdrop === 'pale';
        const scope =
          backdrop === 'neutral' || backdrop === extraBackdrop || paleStandard
            ? '@optics-smoke'
            : '@optics-full';
        test(`${theme} ${tier} on ${backdrop} preserves a fine edge ${scope}`, async ({
          page,
        }, testInfo) => {
          const graphics = await installOpticsProbe(page, theme, tier, backdrop);
          const captures = await measureOptics(page, testInfo, theme, tier, backdrop, graphics);

          try {
            // Conservative structural guards from a Linux SwiftShader baseline.
            // They cannot establish visual quality or historical color matching.
            for (const side of Object.values(captures.metrics.sides)) {
              expect(side.p10).toBeGreaterThanOrEqual(2);
              expect(side.maximumGap).toBeLessThanOrEqual(6);
              expect(side.widthP90).toBeLessThanOrEqual(6);
            }
            if (paleStandard) {
              // The straight top edge must stay visible without washing out the pale backdrop.
              expect(captures.metrics.sides.top.median).toBeLessThanOrEqual(12);
            }
            expect(captures.metrics.interior.p95).toBeLessThanOrEqual(3);
            for (const corner of Object.values(captures.metrics.corners)) {
              expect(corner).toBeGreaterThan(0);
            }
            const { upperLeft, upperRight, lowerLeft, lowerRight } = captures.metrics.corners;
            expect(upperLeft + lowerRight).toBeGreaterThan(upperRight + lowerLeft);
            if (theme === 'light' && (backdrop === 'neutral' || backdrop === 'muted-mauve')) {
              // Allow six levels of chroma plus proportional lighting and rounding.
              // A pink fringe can raise red and blue together without changing their lead.
              expect(captures.metrics.maximumChromaRise).toBeLessThanOrEqual(10);
              // Color alone must not account for either highlight on a muted backdrop.
              for (const peak of Object.values(captures.metrics.cornerPeakLift)) {
                expect(peak, 'visible diagonal highlight').toBeGreaterThanOrEqual(10);
              }
            }
            if (backdrop === 'neutral' || backdrop === extraBackdrop) {
              expectContinuousRim(captures.metrics);
              // Only uniform backdrops should mirror the full taper, not just its peak.
              const { mirroredContourError, contour } = captures.metrics;
              expect(mirroredContourError, 'mirrored arcs and tangents').toBeLessThanOrEqual(
                2 + 0.05 * contour.upperLeft.peak,
              );
              const { upperLeft: leftLift, lowerRight: rightLift } = captures.metrics.cornerLift;
              const weakerLift = Math.min(leftLift, rightLift);
              expect(weakerLift, 'both corners add light').toBeGreaterThan(0);
              expect(weakerLift, 'balanced diagonal lift').toBeGreaterThanOrEqual(
                0.75 * Math.max(leftLift, rightLift),
              );
            }
            if (theme === 'dark' && backdrop === 'neutral') {
              // A bright lower-right catch must not hide a dim upper-left catch.
              const quietCorner = Math.max(upperRight, lowerLeft);
              expect(upperLeft, 'upper-left catch').toBeGreaterThanOrEqual(1.04 * quietCorner);
              expect(lowerRight, 'lower-right catch').toBeGreaterThanOrEqual(1.44 * quietCorner);
              // Allow proportional lift and pixel rounding, not a blue cast.
              for (const retention of Object.values(captures.metrics.blueRetention)) {
                expect(retention, 'backdrop blue remains visible').toBeGreaterThanOrEqual(0.9);
                expect(retention, 'no oversaturated dark rim').toBeLessThanOrEqual(1.75);
              }
            }
            if (backdrop === 'dark-canvas') {
              const quietCorner = Math.max(upperRight, lowerLeft);
              expect(
                Math.min(upperLeft, lowerRight),
                'both catches stand out on a dark canvas',
              ).toBeGreaterThanOrEqual(1.35 * quietCorner);
              const { cornerShoulders, sides } = captures.metrics;
              // A shallow panel needs visible straight edges, not just two bright catches.
              for (const [name, side] of Object.entries(sides)) {
                const [r, g, b] = side.color;
                const lift = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                expect(lift, `${name} edge brightness`).toBeGreaterThanOrEqual(12);
                expect(side.widthP90, `${name} edge width`).toBeLessThanOrEqual(3);
              }
              // The restrained dark profile still lifts both straight edge ends by two levels.
              expect(cornerShoulders.upperLeft - sides.top.median).toBeGreaterThanOrEqual(2);
              expect(cornerShoulders.lowerRight - sides.bottom.median).toBeGreaterThanOrEqual(2);
            }
            if (theme === 'light' && backdrop === 'pale') {
              // Both catches need enough volume to stand apart from the quiet corners.
              expect(Math.min(upperLeft, lowerRight)).toBeGreaterThan(
                2.25 * Math.max(upperRight, lowerLeft),
              );
              expect(captures.metrics.blueRetention.lowerRight).toBeGreaterThanOrEqual(0.85);
            }
          } catch (error) {
            await attachOpticalFailure(testInfo, captures);
            throw error;
          }
        });
      }
    }
  }

  for (const tier of opticsTiers) {
    test(`dark ${tier} card keeps a fine luminous rim over a night sky @optics-smoke`, async ({
      page,
    }, testInfo) => {
      const args = ['dark', tier, 'night-sky'] as const;
      const graphics = await installOpticsProbe(page, ...args);
      const captures = await measureOptics(page, testInfo, ...args, graphics);
      try {
        expectContinuousRim(captures.metrics);
        const { sides, corners, interior } = captures.metrics;
        for (const side of Object.values(sides)) {
          // A blue-only change can pass the strongest-channel check yet look unlit.
          const [r, g, b] = side.color;
          expect(0.2126 * r + 0.7152 * g + 0.0722 * b).toBeGreaterThanOrEqual(3);
          expect(side.p10).toBeGreaterThanOrEqual(5);
          expect(side.widthP90).toBeLessThanOrEqual(3);
        }
        expect(Math.min(corners.upperLeft, corners.lowerRight)).toBeGreaterThan(
          Math.max(corners.upperRight, corners.lowerLeft),
        );
        expect(interior.p95).toBeLessThanOrEqual(3);
      } catch (error) {
        await attachOpticalFailure(testInfo, captures);
        throw error;
      }
    });
  }

  test('light fields and switches brighten inside a transparent fading scrollport @optics-smoke', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 820 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/playground?theme=light&material=glass&lang=zh&fps=0#dock-component');
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    const inspector = page.locator('#design-lab-inspector');
    const field = inspector.getByRole('combobox').first();
    const track = inspector.locator('.ui-switch__control').first();
    await expect(field).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    await field.evaluate(async (node) => {
      await document.fonts.ready;
      node.scrollIntoView({ block: 'center', behavior: 'instant' });
      // Capture only after layout and the compositor have both applied the scroll.
      const frame = Promise.withResolvers<number>();
      requestAnimationFrame(() => requestAnimationFrame(frame.resolve));
      await frame.promise;
    });
    await expect(track).toBeInViewport({ ratio: 1 });
    for (const control of [field, track]) {
      const clip = await control.evaluate((node) => {
        const { left, top, right, bottom } = node.getBoundingClientRect();
        return {
          x: Math.round(left),
          y: Math.round(top),
          width: Math.round(right) - Math.round(left),
          height: Math.round(bottom) - Math.round(top),
        };
      });
      const frames = await captureOpticalFrames(page, clip);
      try {
        const sides = await frames.pixels.evaluate(
          ({ litPixels, unlitPixels, screenshotWidth: width, screenshotHeight: height }) => {
            const lift = (x: number, y: number) => {
              const green = (y * width + x) * 4 + 1;
              return (litPixels[green] ?? 0) - (unlitPixels[green] ?? 0);
            };
            // Follow each painted edge, not the shadow immediately outside it.
            const x = Math.floor(width / 2);
            const y = Math.floor(height / 2);
            const strip = [-2, -1, 0, 1, 2];
            return {
              top: strip.map((i) => lift(x + i, 0)),
              bottom: strip.map((i) => lift(x + i, height - 1)),
              left: strip.map((i) => lift(0, y + i)),
              right: strip.map((i) => lift(width - 1, y + i)),
            };
          },
        );
        for (const [side, changes] of Object.entries(sides)) {
          expect(Math.min(...changes), `${control} ${side} highlight`).toBeGreaterThan(0);
        }
      } catch (error) {
        await attachOpticalFailure(testInfo, frames);
        throw error;
      } finally {
        await frames.pixels.dispose();
      }
    }
  });

  test('the sticky directory search rim brightens rather than darkens light Glass @optics-smoke', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&material=glass&lang=zh#/view/foundation-colors');
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    const field = page.locator('#design-directory .ui-search-box__query');
    await expect(field).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    const clip = await field.evaluate((node) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return {
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(width),
        height: Math.round(height),
      };
    });
    for (const top of [0, 400]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(top);
      const { pixels } = await captureOpticalFrames(page, clip);
      const rim = await pixels.evaluate((frames) => {
        const { litPixels, unlitPixels, screenshotWidth, screenshotHeight } = frames;
        // Compare the dominant channel with the same field without its WebGL passes.
        const lift = (x: number, y: number) => {
          const blue = (y * screenshotWidth + x) * 4 + 2;
          return (litPixels[blue] ?? 0) - (unlitPixels[blue] ?? 0);
        };
        const x = Math.floor(screenshotWidth / 2);
        const y = Math.floor(screenshotHeight / 2);
        return {
          top: lift(x, 0),
          bottom: lift(x, screenshotHeight - 1),
          left: lift(0, y),
          right: lift(screenshotWidth - 1, y),
        };
      });
      await pixels.dispose();
      for (const [side, lift] of Object.entries(rim)) {
        expect(lift, `${side} rim at scroll ${top}`).toBeGreaterThan(0);
      }
    }
  });

  test('the floating navigation rim brightens the scrolling mint palette @optics-smoke', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto('/?theme=dark&lang=en#/view/foundation-colors');
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    const mint = page.locator('[data-primitive-color="--neoverse-color-mint-400"]');
    await mint.scrollIntoViewIfNeeded();
    const header = page.locator('.library-header');
    await expect(header).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await expect(header).toHaveCSS('box-shadow', 'none');
    const shadow = await header.evaluate((node) => getComputedStyle(node, '::after').boxShadow);
    expect(shadow).not.toBe('none');
    expect(shadow).not.toContain('inset');
    const bottom = await header.evaluate((node) => node.getBoundingClientRect().bottom);
    const x = await mint.evaluate((node, edge) => {
      const rect = node.getBoundingClientRect();
      window.scrollBy({ top: rect.top - edge / 2, behavior: 'instant' });
      return Math.round(rect.left + rect.width / 2);
    }, bottom);
    const frames = await captureOpticalFrames(page, {
      x: x - 8,
      y: Math.round(bottom) - 2,
      width: 16,
      height: 4,
    });
    try {
      const lift = await frames.pixels.evaluate(({ litPixels, unlitPixels, screenshotWidth }) => {
        const meanLift = (row: number, channel: number) => {
          let sum = 0;
          for (let x = 0; x < screenshotWidth; x++) {
            const i = (row * screenshotWidth + x) * 4 + channel;
            sum += (litPixels[i] ?? 0) - (unlitPixels[i] ?? 0);
          }
          return sum / screenshotWidth;
        };
        return {
          green: meanLift(1, 1),
          red: meanLift(1, 0),
          blue: meanLift(1, 2),
          interior: meanLift(0, 1),
        };
      });
      // XCA Portal's standard panel over Mint 400 lifts RGB by (2, 22, 19).
      expect(Math.abs(lift.green - 22)).toBeLessThanOrEqual(3);
      expect(Math.abs(lift.blue - 19)).toBeLessThanOrEqual(3);
      expect(Math.abs(lift.red - 2)).toBeLessThanOrEqual(3);
      expect(Math.abs(lift.interior)).toBeLessThanOrEqual(3);
    } catch (error) {
      await attachOpticalFailure(testInfo, frames);
      throw error;
    } finally {
      await frames.pixels.dispose();
    }
  });

  test('floating Glass shadow meets the lower rim at 150% zoom @optics-smoke', async ({ page }) => {
    await installOpticsProbe(page, 'dark', 'elevated', 'pale', 'rail');
    const clip = await page.locator('[data-neoverse-optics-probe]').evaluate((surface) => {
      Object.assign(surface.style, {
        zoom: '1.5',
        width: '320px',
        height: '60px',
        borderRadius: '30px',
      });
      const rect = surface.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.bottom, width: 1, height: 2 };
    });
    // Exclude WebGL highlights. A gap exposes the pale backdrop before the shadow starts.
    const { pixels } = await captureOpticalFrames(page, clip);
    const fadesOutward = await pixels.evaluate(
      ({ unlitPixels }) => (unlitPixels[1] ?? 0) < (unlitPixels[5] ?? 0),
    );
    await pixels.dispose();
    expect(fadesOutward).toBe(true);
  });

  for (const theme of opticsThemes) {
    test(`${theme} floating panel keeps both long sides visible between the corner catches @optics-smoke`, async ({
      page,
    }, testInfo) => {
      const args = [theme, 'elevated', 'dark-canvas'] as const;
      const graphics = await installOpticsProbe(page, ...args, 'rail');
      const captures = await measureOptics(page, testInfo, ...args, graphics, 'rail');
      try {
        const { sides, corners, interior } = captures.metrics;
        expectContinuousRim(captures.metrics);
        for (const side of [sides.left, sides.right]) {
          expect(side.p10).toBeGreaterThanOrEqual(9);
          expect(side.widthP90).toBeLessThanOrEqual(3);
        }
        expect(Math.min(corners.upperLeft, corners.lowerRight)).toBeGreaterThan(
          Math.max(corners.upperRight, corners.lowerLeft),
        );
        expect(interior.p95).toBeLessThanOrEqual(3);
      } catch (error) {
        await attachOpticalFailure(testInfo, captures);
        throw error;
      }
    });
  }

  for (const [red, green, blue] of [
    [61, 148, 230],
    [51, 201, 153],
  ] as const) {
    test(`light overlay keeps the long Dock rim as bright as equal-luminance gray for rgb(${red} ${green} ${blue}) @optics-smoke`, async ({
      page,
    }, testInfo) => {
      // Chromium normally chooses color-dodge, which bypasses the overlay transfer.
      await page.addInitScript(() => {
        const supports = CSS.supports.bind(CSS);
        CSS.supports = (property: string, value?: string) => {
          if (property === 'mix-blend-mode' && value === 'color-dodge') return false;
          return value === undefined ? supports(property) : supports(property, value);
        };
      });
      const graphics = await installOpticsProbe(page, 'light', 'elevated', 'neutral', 'dock');
      await expect(page.locator('[data-neoverse-glass-renderer-canvas]')).toHaveCSS(
        'mix-blend-mode',
        'overlay',
      );
      const capture = async (light: string) => {
        await page.evaluate((value) => {
          const root = document.documentElement;
          root.style.setProperty('--neoverse-color-edge-light', value);
          root.style.setProperty('--neoverse-material-edge-refraction-gain', '2');
          const renderer = (
            window as Window & { __neoverseGlassRenderer?: { refresh(force: boolean): void } }
          ).__neoverseGlassRenderer;
          if (!renderer) throw new Error('Glass renderer is not mounted');
          renderer.refresh(true);
        }, light);
        return measureOptics(page, testInfo, 'light', 'elevated', 'neutral', graphics, 'dock');
      };

      const gray = Math.round(0.2126 * red + 0.7152 * green + 0.0722 * blue);
      const dim = await capture('rgb(64 64 64)');
      const reference = await capture(`rgb(${gray} ${gray} ${gray})`);
      const tinted = await capture(`rgb(${red} ${green} ${blue})`);
      try {
        const difference = (side: 'top' | 'bottom' | 'right') => {
          const expected = reference.metrics.sides[side].color;
          return Math.max(
            ...tinted.metrics.sides[side].color.map((value, i) =>
              Math.abs(value - (expected[i] ?? 0)),
            ),
          );
        };
        // The short side still responds to the palette. A stale or blank canvas
        // must not pass just because the two long edges look identical.
        expect(difference('right')).toBeGreaterThan(1);
        for (const side of ['top', 'bottom'] as const) {
          expect(tinted.metrics.sides[side].p10, side).toBeGreaterThanOrEqual(2);
          expect(
            tinted.metrics.sides[side].median,
            `${side} responds to brightness`,
          ).toBeGreaterThan(dim.metrics.sides[side].median);
          expect(difference(side), `${side} RGB lift vs gray`).toBeLessThanOrEqual(1);
        }
      } catch (error) {
        await testInfo.attach('gray-reference', { body: reference.lit, contentType: 'image/png' });
        await attachOpticalFailure(testInfo, tinted);
        throw error;
      }
    });
  }

  for (const [kind, tier, minSide] of [
    ['dock', 'elevated', 4],
    ['toast', 'elevated', 4],
    ['secondary-button', 'subtle', 3],
    ['field', 'subtle', 3],
  ] as const) {
    test(`a shallow dark Glass ${kind} keeps its fine edge on all sides @optics-smoke`, async ({
      page,
    }, testInfo) => {
      const graphics = await installOpticsProbe(page, 'dark', tier, 'dark-canvas', kind);
      const captures = await measureOptics(
        page,
        testInfo,
        'dark',
        tier,
        'dark-canvas',
        graphics,
        kind,
      );
      try {
        expectContinuousRim(captures.metrics);
        for (const [side, edge] of Object.entries(captures.metrics.sides)) {
          expect(edge.p10, side).toBeGreaterThanOrEqual(minSide);
          expect(edge.widthP90, side).toBeLessThanOrEqual(6);
          if (tier === 'subtle') expect(edge.maximumGap, side).toBeLessThanOrEqual(6);
        }
        if (kind !== 'dock') {
          const { corners, cornerPeakLift } = captures.metrics;
          const quiet = Math.max(corners.upperRight, corners.lowerLeft);
          for (const corner of ['upperLeft', 'lowerRight'] as const) {
            expect(corners[corner], corner).toBeGreaterThan(quiet);
            expect(cornerPeakLift[corner], corner).toBeGreaterThanOrEqual(kind === 'toast' ? 7 : 5);
          }
        }
        expect(captures.metrics.interior.p95).toBeLessThanOrEqual(3);
      } catch (error) {
        await attachOpticalFailure(testInfo, captures);
        throw error;
      }
    });
  }

  test('a light panel lifts both cool and warm pastel corners @optics-smoke', async ({
    page,
  }, testInfo) => {
    const graphics = await installOpticsProbe(page, 'light', 'elevated', 'pastel');
    const captures = await measureOptics(page, testInfo, 'light', 'elevated', 'pastel', graphics);
    try {
      const { cornerPeakLift, cornerShoulders, maximumChromaRise } = captures.metrics;
      for (const corner of ['upperLeft', 'lowerRight'] as const) {
        expect(cornerPeakLift[corner], `${corner} lightness`).toBeGreaterThanOrEqual(18);
        expect(cornerShoulders[corner], `${corner} taper`).toBeGreaterThanOrEqual(12);
      }
      expect(maximumChromaRise).toBeLessThanOrEqual(10);
      expectContinuousRim(captures.metrics);
    } catch (error) {
      await attachOpticalFailure(testInfo, captures);
      throw error;
    }
  });

  test('the light lower-right rim keeps its color over near-white blue @optics-smoke', async ({
    page,
  }, testInfo) => {
    const graphics = await installOpticsProbe(page, 'light', 'elevated', 'pale-blue');
    const captures = await measureOptics(
      page,
      testInfo,
      'light',
      'elevated',
      'pale-blue',
      graphics,
    );
    try {
      expect(captures.metrics.corners.lowerRight).toBeGreaterThan(
        captures.metrics.corners.lowerLeft,
      );
      // The balanced diagonal exposure gives both catches the same share of the
      // pale-blue lead. Keep a floor that still rejects a washed-out rim without
      // demanding the pre-balance asymmetry.
      expect(captures.metrics.blueRetention.lowerRight).toBeGreaterThanOrEqual(0.6);
    } catch (error) {
      await attachOpticalFailure(testInfo, captures);
      throw error;
    }
  });

  test('the light terminal rim keeps its upper-left tint on a pale backdrop @optics-smoke', async ({
    page,
  }, testInfo) => {
    const graphics = await installOpticsProbe(page, 'light', 'elevated', 'terminal-pale');
    const captures = await measureOptics(
      page,
      testInfo,
      'light',
      'elevated',
      'terminal-pale',
      graphics,
    );
    try {
      const { blueRetention, corners, sides } = captures.metrics;
      expect(blueRetention.upperLeft).toBeGreaterThanOrEqual(0.65);
      expect(corners.upperLeft).toBeGreaterThan(Math.max(corners.upperRight, corners.lowerLeft));
      for (const side of Object.values(sides)) {
        expect(side.p10).toBeGreaterThanOrEqual(2);
        expect(side.widthP90).toBeLessThanOrEqual(6);
      }
    } catch (error) {
      await attachOpticalFailure(testInfo, captures);
      throw error;
    }
  });

  for (const theme of opticsThemes) {
    test(`${theme} edges change color with the backdrop @optics-full`, async ({
      page,
    }, testInfo) => {
      const signatures: Array<[number, number, number]> = [];
      for (const backdrop of ['cool', 'warm'] as const) {
        const graphics = await installOpticsProbe(page, theme, 'elevated', backdrop);
        const captures = await measureOptics(page, testInfo, theme, 'elevated', backdrop, graphics);
        signatures.push(captures.metrics.sides.right.color);
      }
      expectBackdropColor(theme, signatures);
    });

    for (const tier of opticsTiers) {
      for (const change of ['DOM scrolling', 'canvas repaint'] as const) {
        test(`${theme} ${tier} Glass keeps its blur and rim as colors swap on ${change} @optics-full`, async ({
          page,
        }, testInfo) => {
          const pair = await measureLiveBackdrop(page, testInfo, theme, tier, change);
          try {
            for (const { metrics } of pair) expectContinuousRim(metrics);
            expectLiveResponse(theme, pair);
          } catch (error) {
            await attachOpticalFailure(testInfo, pair[0], 'before');
            await attachOpticalFailure(testInfo, pair[1], 'after');
            throw error;
          }
        });
      }
    }
  }

  test('dark compact primary button restrains corner brightness while preserving a continuous rim @optics-smoke', async ({
    page,
  }, testInfo) => {
    const graphics = await installOpticsProbe(
      page,
      'dark',
      'subtle',
      'dark-canvas',
      'primary-button',
    );
    const captures = await measureOptics(
      page,
      testInfo,
      'dark',
      'subtle',
      'dark-canvas',
      graphics,
      'primary-button',
    );
    try {
      expectContinuousRim(captures.metrics);
      const { sides, corners, cornerPeakLift } = captures.metrics;
      for (const side of Object.values(sides)) {
        expect(side.p10).toBeGreaterThanOrEqual(2);
        expect(side.maximumGap).toBeLessThanOrEqual(6);
        expect(side.widthP90).toBeLessThanOrEqual(6);
      }
      const quietCorner = Math.max(corners.upperRight, corners.lowerLeft);
      expect(corners.upperLeft).toBeGreaterThan(quietCorner);
      expect(corners.lowerRight).toBeGreaterThan(quietCorner);
      expect(Math.max(cornerPeakLift.upperLeft, cornerPeakLift.lowerRight)).toBeGreaterThanOrEqual(
        12,
      );
      expect(Math.max(cornerPeakLift.upperLeft, cornerPeakLift.lowerRight)).toBeLessThanOrEqual(48);
    } catch (error) {
      await attachOpticalFailure(testInfo, captures);
      throw error;
    }
  });
});
