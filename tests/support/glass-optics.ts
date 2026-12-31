import { writeFile } from 'node:fs/promises';
import type { Page, TestInfo } from '@playwright/test';
import { expect } from '@playwright/test';
import { captureOpticalFrames } from './glass-capture';

export type OpticsTheme = 'light' | 'dark';
export type OpticsTier = 'subtle' | 'elevated' | 'immersive';
export type OpticsBackdrop = keyof typeof backgrounds;

export const opticsThemes: readonly OpticsTheme[] = ['light', 'dark'];
export const opticsTiers: readonly OpticsTier[] = ['subtle', 'elevated', 'immersive'];
export const opticsBackdrops: readonly OpticsBackdrop[] = ['neutral', 'pale', 'cool', 'warm'];

/** Swap red and blue across the same sharp vertical boundary */
export const liveColors = { 'live-cool': '#4b8ec3', 'live-warm': '#c38e4b' };

const backgrounds = {
  ...liveColors,
  neutral: 'rgb(118 122 131)',
  // Muted mountain shadow just outside the reported upper-left fringe.
  'muted-mauve': 'rgb(170 160 173)',
  // The two catches sit on different hues with the same channel range.
  pastel: 'linear-gradient(135deg, rgb(188 225 218) 32%, rgb(225 218 188) 52%)',
  // Design Lab's dark Surface specimen backdrop.
  'dark-canvas': 'rgb(17 32 46)',
  // Night skyline behind a standard card, before its translucent tint.
  'night-sky': 'rgb(4 7 14)',
  pale: 'rgb(218 229 235)',
  // Sampled from just inside the reported lower-right Glass rim.
  'pale-blue': 'rgb(233 241 251)',
  // Sampled just outside the reported XCA-Portal terminal's upper-left rim.
  'terminal-pale': 'rgb(229 239 246)',
  cool: 'linear-gradient(125deg, rgb(38 95 160), rgb(122 194 207))',
  warm: 'linear-gradient(125deg, rgb(171 86 53), rgb(235 177 115))',
};

type ButtonProbe = 'primary-button' | 'secondary-button';
export type OpticsProbeKind = 'surface' | ButtonProbe | 'field' | 'dock' | 'toast' | 'rail';

const probe = { left: 224, top: 208, width: 320, height: 180, radius: 24 };
const padding = 12;
const probeFor = (backdrop: OpticsBackdrop, kind: OpticsProbeKind = 'surface') => {
  if (kind.endsWith('-button')) return { ...probe, width: 140, height: 36, radius: 10 };
  if (kind === 'field') return { ...probe, width: 260, height: 40, radius: 10 };
  if (kind === 'dock') return { ...probe, width: 390, height: 50, radius: 15 };
  if (kind === 'toast') return { ...probe, width: 172, height: 36, radius: 18 };
  if (kind === 'rail') return { ...probe, width: 208, height: 448 };
  if (backdrop === 'terminal-pale') return { ...probe, width: 640, height: 384, radius: 20 };
  if (backdrop === 'dark-canvas') return { ...probe, width: 640, height: 88, radius: 16 };
  if (backdrop === 'night-sky') return { ...probe, width: 372, height: 242, radius: 16 };
  return probe;
};

export type EdgeMetrics = {
  p10: number;
  median: number;
  maximumGap: number;
  mean: number;
  peak: number;
  widthP90: number;
  color: [number, number, number];
};

export type OpticsMetrics = {
  theme: OpticsTheme;
  tier: OpticsTier;
  backdrop: OpticsBackdrop;
  renderer: string;
  vendor: string;
  bodyFilter: string;
  sides: Record<'top' | 'right' | 'bottom' | 'left', EdgeMetrics>;
  corners: Record<'upperLeft' | 'upperRight' | 'lowerLeft' | 'lowerRight', number>;
  cornerLift: Record<'upperLeft' | 'lowerRight', number>;
  cornerPeakLift: Record<'upperLeft' | 'lowerRight', number>;
  cornerShoulders: Record<'upperLeft' | 'lowerRight', number>;
  contour: Record<
    'upperLeft' | 'upperRight' | 'lowerLeft' | 'lowerRight',
    { maximumGap: number; largestStep: number; peak: number }
  >;
  blueRetention: Record<'upperLeft' | 'lowerRight', number>;
  mirroredContourError: number;
  maximumChromaRise: number;
  interior: { mean: number; p95: number };
  bodyStep: Record<'near' | 'middle' | 'far', { exposed: number; covered: number }> | null;
};

export async function installOpticsProbe(
  page: Page,
  theme: OpticsTheme,
  tier: OpticsTier,
  backdrop: OpticsBackdrop,
  kind: OpticsProbeKind = 'surface',
): Promise<{ renderer: string; vendor: string; bodyFilter: string }> {
  await page.goto(`/frame?theme=${theme}&lang=en#materials`, {
    waitUntil: 'domcontentloaded',
  });
  await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
  await page.evaluate(
    ({ surfaceTier, background, position, componentSurface, probeKind, button }) => {
      const app = document.querySelector<HTMLElement>('#app');
      if (app) app.style.display = 'none';
      for (const previous of document.querySelectorAll(
        '[data-neoverse-optics-probe], [data-neoverse-optics-backdrop]',
      )) {
        previous.remove();
      }

      const backdropElement = document.createElement('div');
      backdropElement.dataset.neoverseOpticsBackdrop = '';
      Object.assign(backdropElement.style, {
        position: 'fixed',
        inset: '0',
        zIndex: '1',
        background,
        pointerEvents: 'none',
      });
      const tag = button ? 'button' : probeKind === 'field' ? 'input' : 'div';
      const surface = document.createElement(tag);
      surface.dataset.neoverseOpticsProbe = '';
      const component = {
        'primary-button': 'ui-button ui-button--primary',
        'secondary-button': 'ui-button ui-button--secondary',
        field: 'ui-input',
        dock: 'ui-control-surface ui-dock',
        toast: 'ui-toast__surface',
        rail: 'ui-surface ui-surface-floating',
        surface: componentSurface ? 'ui-surface' : '',
      }[probeKind];
      const material =
        probeKind === 'field' ? 'material-role-field' : `material-glass-${surfaceTier}`;
      surface.className = [component, material].filter(Boolean).join(' ');
      if (button) {
        surface.setAttribute('type', 'button');
        surface.textContent = 'Run example';
      }
      Object.assign(surface.style, {
        position: 'fixed',
        left: `${position.left}px`,
        top: `${position.top}px`,
        width: `${position.width}px`,
        height: `${position.height}px`,
        borderRadius: `${position.radius}px`,
        zIndex: '2',
        pointerEvents: 'none',
      });
      document.body.append(backdropElement, surface);
    },
    {
      surfaceTier: tier,
      background: backgrounds[backdrop],
      position: probeFor(backdrop, kind),
      componentSurface: ['pastel', 'terminal-pale', 'dark-canvas', 'night-sky'].includes(backdrop),
      probeKind: kind,
      button: kind.endsWith('-button'),
    },
  );

  const surface = page.locator('[data-neoverse-optics-probe]');
  await expect(surface).toBeVisible();
  await expect
    .poll(() =>
      page.locator('[data-neoverse-glass-renderer-canvas]').evaluate((canvas) => {
        const element = canvas as HTMLCanvasElement;
        return element.width > 0 && element.height > 0;
      }),
    )
    .toBe(true);

  const graphics = await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>(
      '[data-neoverse-glass-renderer-canvas]',
    );
    if (!canvas) throw new Error('The Glass renderer canvas is missing');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (gl === null) throw new Error('Cannot inspect a real WebGL context');
    const probeElement = document.querySelector<HTMLElement>('[data-neoverse-optics-probe]');
    if (probeElement === null) throw new Error('The optical probe is missing');
    const extension = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      renderer: String(gl.getParameter(extension?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)),
      vendor: String(gl.getParameter(extension?.UNMASKED_VENDOR_WEBGL ?? gl.VENDOR)),
      bodyFilter: getComputedStyle(probeElement).backdropFilter,
    };
  });

  if (!/swiftshader/i.test(graphics.renderer)) {
    throw new Error(
      `Optics requires SwiftShader, received renderer=${graphics.renderer}, vendor=${graphics.vendor}`,
    );
  }
  const expectedBlur = kind === 'dock' ? 12 : { subtle: 12, elevated: 18, immersive: 24 }[tier];
  const buttonBlurScale = kind.endsWith('-button') && theme === 'dark' ? 0.5 : 1;
  expect(graphics.bodyFilter).toContain(`blur(${expectedBlur * buttonBlurScale}px)`);

  await waitForOpticalRender(page);
  return graphics;
}

/** Flush the mutation-triggered edge render before sampling the compositor */
export async function waitForOpticalRender(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

export async function measureOptics(
  page: Page,
  testInfo: TestInfo,
  theme: OpticsTheme,
  tier: OpticsTier,
  backdrop: OpticsBackdrop,
  graphics: { renderer: string; vendor: string; bodyFilter: string },
  kind: OpticsProbeKind = 'surface',
): Promise<{ metrics: OpticsMetrics; lit: Buffer; unlit: Buffer }> {
  const position = probeFor(backdrop, kind);
  const clip = {
    x: position.left - padding,
    y: position.top - padding,
    width: position.width + 2 * padding,
    height: position.height + 2 * padding,
  };
  const { lit, unlit, pixels } = await captureOpticalFrames(page, clip);
  const results = await pixels.evaluate(
    ({ litPixels, unlitPixels, screenshotWidth, screenshotHeight }, { inset, position, live }) => {
      const probe = document.querySelector('[data-neoverse-optics-probe]');
      if (!probe) throw new Error('The optical probe is missing');
      const shape = getComputedStyle(probe).getPropertyValue('corner-top-left-shape');
      const continuous = shape === 'superellipse(1.58496)';
      const strength = new Uint8Array(screenshotWidth * screenshotHeight);
      const signed = new Int16Array(screenshotWidth * screenshotHeight * 3);
      const chroma = (pixels: Uint8ClampedArray, offset: number) => {
        const r = pixels[offset] ?? 0;
        const g = pixels[offset + 1] ?? 0;
        const b = pixels[offset + 2] ?? 0;
        return Math.max(r, g, b) - Math.min(r, g, b);
      };
      let maximumChromaRise = 0;
      for (let index = 0; index < strength.length; index += 1) {
        const offset = index * 4;
        const signedOffset = index * 3;
        let maximum = 0;
        for (let channel = 0; channel < 3; channel += 1) {
          const difference =
            (litPixels[offset + channel] ?? 0) - (unlitPixels[offset + channel] ?? 0);
          signed[signedOffset + channel] = difference;
          maximum = Math.max(maximum, Math.abs(difference));
        }
        strength[index] = maximum;
        if (maximum > 0) {
          const rise = chroma(litPixels, offset) - chroma(unlitPixels, offset);
          maximumChromaRise = Math.max(maximumChromaRise, rise);
        }
      }
      const delta = (x: number, y: number) => strength[y * screenshotWidth + x] ?? 0;
      const percentile = (values: number[], proportion: number) => {
        const sorted = [...values].sort((a, b) => a - b);
        return sorted[Math.floor((sorted.length - 1) * proportion)] ?? 0;
      };
      const average = (values: number[]) =>
        values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);
      const sides = {} as OpticsMetrics['sides'];
      for (const side of ['top', 'right', 'bottom', 'left'] as const) {
        const horizontal = side === 'top' || side === 'bottom';
        const total = horizontal ? position.width : position.height;
        const minimum = Math.floor(total * 0.2);
        const maximum = Math.ceil(total * 0.8);
        const values: number[] = [];
        const widths: number[] = [];
        const channels = [0, 0, 0];
        let channelSamples = 0;
        let maximumGap = 0;
        let gap = 0;
        for (let along = minimum; along < maximum; along += 1) {
          let peak = 0;
          let width = 0;
          let peakX = 0;
          let peakY = 0;
          for (let normal = -6; normal <= 7; normal += 1) {
            const x = horizontal
              ? inset + along
              : inset + (side === 'left' ? normal : position.width + normal);
            const y = horizontal
              ? inset + (side === 'top' ? normal : position.height + normal)
              : inset + along;
            const strengthAtPoint = delta(x, y);
            if (strengthAtPoint >= 2) width += 1;
            if (strengthAtPoint > peak) {
              peak = strengthAtPoint;
              peakX = x;
              peakY = y;
            }
          }
          values.push(peak);
          widths.push(width);
          if (peak < 2) {
            gap += 1;
            maximumGap = Math.max(maximumGap, gap);
          } else {
            gap = 0;
            const signedOffset = (peakY * screenshotWidth + peakX) * 3;
            for (let channel = 0; channel < 3; channel += 1) {
              channels[channel] = (channels[channel] ?? 0) + (signed[signedOffset + channel] ?? 0);
            }
            channelSamples += 1;
          }
        }
        sides[side] = {
          p10: percentile(values, 0.1),
          median: percentile(values, 0.5),
          maximumGap,
          mean: average(values),
          peak: Math.max(...values),
          widthP90: percentile(widths, 0.9),
          color: channels.map(
            (value) => Math.round((value / Math.max(channelSamples, 1)) * 10) / 10,
          ) as [number, number, number],
        };
      }

      const cornerStats = (xOrigin: number, yOrigin: number, sample = delta) => {
        const size = position.radius + 8;
        let sum = 0;
        let peak = 0;
        for (let y = 0; y < size; y += 1) {
          for (let x = 0; x < size; x += 1) {
            const value = sample(xOrigin + x, yOrigin + y);
            sum += value;
            peak = Math.max(peak, value);
          }
        }
        return { mean: sum / (size * size), peak };
      };
      const luminanceLift = (x: number, y: number) => {
        const offset = (y * screenshotWidth + x) * 3;
        return (
          0.2126 * (signed[offset] ?? 0) +
          0.7152 * (signed[offset + 1] ?? 0) +
          0.0722 * (signed[offset + 2] ?? 0)
        );
      };
      const cornerBlueRetention = (xOrigin: number, yOrigin: number, peak: number) => {
        const endX = xOrigin + position.radius + 8;
        const endY = yOrigin + position.radius + 8;
        const retention: number[] = [];
        for (let y = yOrigin; y < endY; y += 1) {
          for (let x = xOrigin; x < endX; x += 1) {
            if (delta(x, y) < Math.max(2, peak * 0.8)) continue;
            const offset = (y * screenshotWidth + x) * 4;
            const unlitBlueLead = (unlitPixels[offset + 2] ?? 0) - (unlitPixels[offset] ?? 0);
            if (unlitBlueLead < 8) continue;
            const litBlueLead = (litPixels[offset + 2] ?? 0) - (litPixels[offset] ?? 0);
            retention.push(litBlueLead / unlitBlueLead);
          }
        }
        return percentile(retention, 0.5);
      };
      const horizontalShoulder = (lowerRight: boolean) => {
        const edge = inset + (lowerRight ? position.height : 0);
        const peaks: number[] = [];
        // Measure beyond the curve, where the last arc-only model matched the middle.
        for (let along = position.radius + 5; along <= position.radius + 16; along += 1) {
          const x = inset + (lowerRight ? position.width - 1 - along : along);
          let peak = 0;
          for (let normal = -6; normal <= 7; normal += 1) {
            peak = Math.max(peak, delta(x, edge + normal));
          }
          peaks.push(peak);
        }
        return percentile(peaks, 0.5);
      };
      const left = inset - 4;
      const top = inset - 4;
      const right = inset + position.width - position.radius - 4;
      const bottom = inset + position.height - position.radius - 4;
      const leftSignal = cornerStats(left, top);
      const rightSignal = cornerStats(right, bottom);
      const leftLift = cornerStats(left, top, luminanceLift);
      const rightLift = cornerStats(right, bottom, luminanceLift);
      const corners = {
        upperLeft: leftSignal.mean,
        upperRight: cornerStats(right, top).mean,
        lowerLeft: cornerStats(left, bottom).mean,
        lowerRight: rightSignal.mean,
      };
      // Walk from one side's midpoint through its two tangents to the next
      // midpoint. The central side samples above miss both joins and the arc.
      const contour = (flipX: boolean, flipY: boolean) => {
        const { width, height, radius } = position;
        const profile: number[] = [];
        const sample = (x: number, y: number, nx: number, ny: number) => {
          let peak = 0;
          for (let offset = -2; offset <= 3; offset += 0.5) {
            const col = Math.floor(x + offset * nx);
            const row = Math.floor(y + offset * ny);
            const px = inset + (flipX ? width - 1 - col : col);
            const py = inset + (flipY ? height - 1 - row : row);
            peak = Math.max(peak, delta(px, py));
          }
          profile.push(peak);
        };
        for (let y = height / 2 - 1; y >= radius; y--) sample(0, y + 0.5, 1, 0);
        const steps = Math.ceil((Math.PI * radius) / 2);
        for (let i = 0; i < steps; i++) {
          const angle = ((i + 0.5) * Math.PI) / (2 * steps);
          const x = Math.cos(angle);
          const y = Math.sin(angle);
          if (!continuous) {
            sample(radius * (1 - x), radius * (1 - y), x, y);
            continue;
          }
          // Aim the continuity probe at the cubic arc. The separate corner
          // diagnostics measure alignment against Chromium's raster, not this model.
          const reach = radius / Math.cbrt(x ** 3 + y ** 3);
          const normal = Math.hypot(x * x, y * y);
          sample(radius - reach * x, radius - reach * y, (x * x) / normal, (y * y) / normal);
        }
        for (let x = radius; x < width / 2; x++) sample(x + 0.5, 0, 0, 1);
        let gap = 0;
        let maximumGap = 0;
        let largestStep = 0;
        // Compare adjacent three-pixel means rather than single antialiased pixels.
        let change = 0;
        for (const [i, value] of profile.entries()) {
          gap = value < 2 ? gap + 1 : 0;
          maximumGap = Math.max(maximumGap, gap);
          change += value - 2 * (profile[i - 3] ?? 0) + (profile[i - 6] ?? 0);
          if (i >= 5) largestStep = Math.max(largestStep, Math.abs(change) / 3);
        }
        return { metrics: { maximumGap, largestStep, peak: Math.max(...profile) }, profile };
      };
      const upperLeft = contour(false, false);
      const lowerRight = contour(true, true);
      // Match each arc and its tangents after a half turn, using three-pixel means.
      let mirroredContourError = 0;
      let difference = 0;
      for (const [i, value] of upperLeft.profile.entries()) {
        difference += value - (lowerRight.profile[i] ?? 0);
        difference -= (upperLeft.profile[i - 3] ?? 0) - (lowerRight.profile[i - 3] ?? 0);
        if (i >= 2) mirroredContourError = Math.max(mirroredContourError, Math.abs(difference) / 3);
      }
      const interiorValues: number[] = [];
      const margin = Math.min(36, Math.floor(position.height / 3));
      for (let y = inset + margin; y < inset + position.height - margin; y += 4) {
        for (let x = inset + margin; x < inset + position.width - margin; x += 4) {
          interiorValues.push(delta(x, y));
        }
      }
      // Use the first composite, before hiding either rim canvas. Compare matching
      // pixels across the color boundary outside the probe and through its body.
      const contrast = (distance: number, y: number) => {
        const center = y * screenshotWidth + screenshotWidth / 2;
        const redLead = (i: number) => (litPixels[4 * i] ?? 0) - (litPixels[4 * i + 2] ?? 0);
        return redLead(center + distance) - redLead(center - distance - 1);
      };
      const step = (distance: number) => ({
        exposed: contrast(distance, 0),
        covered: contrast(distance, screenshotHeight / 2),
      });
      return {
        bodyStep: live ? { near: step(1), middle: step(12), far: step(position.width / 4) } : null,
        sides,
        corners,
        maximumChromaRise,
        mirroredContourError,
        contour: {
          upperLeft: upperLeft.metrics,
          upperRight: contour(true, false).metrics,
          lowerLeft: contour(false, true).metrics,
          lowerRight: lowerRight.metrics,
        },
        cornerLift: { upperLeft: leftLift.mean, lowerRight: rightLift.mean },
        cornerPeakLift: { upperLeft: leftLift.peak, lowerRight: rightLift.peak },
        cornerShoulders: {
          upperLeft: horizontalShoulder(false),
          lowerRight: horizontalShoulder(true),
        },
        blueRetention: {
          upperLeft: cornerBlueRetention(left, top, leftSignal.peak),
          lowerRight: cornerBlueRetention(right, bottom, rightSignal.peak),
        },
        interior: { mean: average(interiorValues), p95: percentile(interiorValues, 0.95) },
      };
    },
    { inset: padding, position, live: backdrop.startsWith('live-') },
  );
  await pixels.dispose();

  const metrics: OpticsMetrics = { theme, tier, backdrop, ...graphics, ...results };
  await writeFile(
    testInfo.outputPath(`optics-metrics-${backdrop}.json`),
    JSON.stringify(metrics, null, 2),
  );
  return { metrics, lit, unlit };
}
