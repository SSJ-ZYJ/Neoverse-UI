import { expect, type Page } from '@playwright/test';
import { captureOpticalFrames } from './glass-capture';
import { installOpticsProbe, type OpticsTheme, waitForOpticalRender } from './glass-optics';

// Repaint the same border boxes after taking the live captures. Keep the actual
// radii, corner shapes, overflow and zoom; the browser supplies the reference.
const silhouetteStyle = `
  [data-neoverse-optics-backdrop] { background: black !important; }
  [data-neoverse-optics-plane] {
    background: red !important;
    border-color: transparent !important;
    box-shadow: none !important;
    transition: none !important;
  }
  [data-neoverse-optics-plane]::before,
  [data-neoverse-optics-plane]::after { content: none !important; }
  [data-neoverse-optics-plane][data-neoverse-glass-occluder] { background: lime !important; }
`;

/** Compare the composited rim and the light saturation stroke with native CSS silhouettes */
export async function measureCornerOptics(
  page: Page,
  theme: OpticsTheme,
  deviceScaleFactor: number,
  zoom: number,
) {
  await installOpticsProbe(page, theme, 'elevated', 'neutral');
  const scene = { left: 24, right: 360, top: 24, width: 304, height: 224, radius: 48, zoom };
  const supported = await page.evaluate((scene) => {
    const probe = document.querySelector<HTMLElement>('[data-neoverse-optics-probe]');
    if (!probe) throw new Error('The optical probe is missing');
    const { left, right, top, width, height, radius, zoom } = scene;
    for (const x of [left, right]) {
      for (const material of ['glass', 'solid', 'frosted']) {
        const glass = material === 'glass';
        const scope = document.createElement('div');
        scope.style.display = 'contents';
        scope.dataset.neoverseMaterial = material;
        // Each Glass surface is crossed by two covers of the opposite shape.
        if (glass === (x === left)) {
          scope.style.setProperty('--neoverse-corner-shape', 'var(--neoverse-corner-round)');
        }
        const plane = glass && x === left ? probe : document.createElement('div');
        plane.className = 'ui-surface material-role-panel';
        plane.dataset.neoverseOpticsPlane = material;
        if (!glass) plane.dataset.neoverseGlassOccluder = '';
        const coverTop = material === 'solid' ? top - 8 : top + height - 96;
        Object.assign(plane.style, {
          position: 'fixed',
          pointerEvents: 'auto',
          zIndex: glass ? '2' : '3',
          left: `${glass ? x : x + 80}px`,
          top: `${glass ? top : coverTop}px`,
          width: `${glass ? width : 144}px`,
          height: `${glass ? height : 104}px`,
          borderRadius: glass ? `${radius}px` : `${radius}px ${radius / 2}px`,
          zoom: String(zoom),
        });
        scope.append(plane);
        document.body.append(scope);
      }
    }
    return CSS.supports('corner-shape', 'superellipse(1.58496)');
  }, scene);
  await waitForOpticalRender(page);
  const planes = (material: string) => page.locator(`[data-neoverse-optics-plane="${material}"]`);
  for (const index of [0, 1]) {
    await expect(planes('solid').nth(index)).toHaveCSS('backdrop-filter', 'none');
    await expect(planes('frosted').nth(index)).toHaveCSS('backdrop-filter', /blur\(/);
    await expect(planes('glass').nth(index)).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    expect((await planes('glass').nth(index).boundingBox())?.width).toBe(scene.width * zoom);
  }

  const clip = {
    x: 0,
    y: 0,
    width: (scene.right + scene.width + scene.left) * zoom,
    height: (scene.top * 2 + scene.height) * zoom,
  };
  const { pixels, lit, unlit, mask } = await captureOpticalFrames(
    page,
    clip,
    deviceScaleFactor,
    silhouetteStyle,
  );
  if (!mask) throw new Error('Missing CSS silhouette capture');
  const results = await pixels.evaluate(
    (
      { litPixels, unlitPixels, maskPixels, screenshotWidth, screenshotHeight },
      { scene, theme },
    ) => {
      if (!maskPixels) throw new Error('Missing CSS silhouette capture');
      // Fractional desktop scaling can expose 1.00000003 as devicePixelRatio.
      // Array offsets must come from the actual integer raster, not that float.
      const unit = screenshotWidth / (scene.right + scene.width + scene.left);
      const width = scene.width * unit;
      const height = scene.height * unit;
      const radius = scene.radius * unit;
      const chroma = document
        .querySelector<HTMLCanvasElement>('[data-neoverse-glass-chroma-canvas]')
        ?.getContext('2d');
      // Only the light renderer has a saturation stroke. Its composited change
      // can round to zero on gray; inspect the actual stroke's coverage instead.
      const alpha =
        theme === 'light'
          ? chroma?.getImageData(0, 0, screenshotWidth, screenshotHeight).data
          : undefined;
      if (theme === 'light' && !alpha) throw new Error('Missing light saturation canvas');
      const strength = (offset: number) => {
        let maximum = 0;
        for (let i = offset; i < offset + 3; i++) {
          maximum = Math.max(maximum, Math.abs((litPixels[i] ?? 0) - (unlitPixels[i] ?? 0)));
        }
        return maximum;
      };
      const measure = (left: number, flipX: boolean, flipY: boolean) => {
        const originX = left * unit;
        const originY = scene.top * unit;
        const offset = (x: number, y: number) => {
          const col = originX + (flipX ? width - 1 - x : x);
          const row = originY + (flipY ? height - 1 - y : y);
          return (row * screenshotWidth + col) * 4;
        };
        const catchLight = flipX === flipY;
        let diagonal = 0;
        while (diagonal < radius && (maskPixels[offset(diagonal, diagonal)] ?? 0) < 128) {
          diagonal++;
        }
        let missing = 0;
        let maxOffset = 0;
        let strayLight = 0;
        let strayChroma = 0;
        let chromaHits = 0;
        let fringeLight = 0;
        let fringePeaks = 0;
        let samples = 0;
        // Walk both halves from the diagonal to the tangents. Along each
        // scanline the first red pixel is the CSS edge, not a fitted curve.
        for (const vertical of [false, true]) {
          for (let along = diagonal; along <= radius + 4 * unit; along++) {
            const at = (depth: number) => (vertical ? offset(along, depth) : offset(depth, along));
            let edge = 0;
            while (edge < radius && (maskPixels[at(edge)] ?? 0) < 128) edge++;
            let peak = 0;
            let peakDepth = 0;
            let saturation = 0;
            for (let depth = -3; depth < radius; depth++) {
              const pixel = at(depth);
              const delta = strength(pixel);
              const coverage = alpha?.[pixel + 3] ?? 0;
              // Peak registration uses 50% coverage. A detached glow must
              // also clear the partially painted pixels on a diagonal: the
              // adjacent pixel can still be 49% red on a native circular arc.
              const detached = depth < edge - 1 && maskPixels[at(depth + 1)] === 0;
              if (detached || depth > edge + 3 * unit) {
                strayLight = Math.max(strayLight, delta);
                strayChroma = Math.max(strayChroma, coverage);
              }
              if (delta > peak) {
                peak = delta;
                peakDepth = depth;
              }
              saturation = Math.max(saturation, coverage);
            }
            // A pixel at most one quarter covered by CSS should not carry
            // the full highlight. Compare with the peak on its own scanline.
            const outer = at(edge - 1);
            const red = maskPixels[outer] ?? 0;
            // Four-sample rasterization encodes one covered sample as 64.
            if (red > 0 && red <= 64) {
              fringeLight += strength(outer);
              fringePeaks += peak;
            }
            samples++;
            if (saturation > 0) chromaHits++;
            if (peak < 2) missing++;
            else maxOffset = Math.max(maxOffset, Math.abs(peakDepth - edge));
          }
        }

        // Compare the end of the horizontal highlight with the first green
        // pixel on that same row. Asymmetric radii expose max-radius clipping.
        let cssCut = width / 2;
        let rimCut = 0;
        let gaps = 0;
        let chromaCut = 0;
        for (let x = radius + 4 * unit; x < width / 2; x++) {
          const pixel = offset(x, 0);
          if ((maskPixels[pixel + 1] ?? 0) >= 128) cssCut = Math.min(cssCut, x);
          if (strength(pixel) >= 2) rimCut = x + 1;
          else if (x < cssCut) gaps++;
          if ((alpha?.[pixel + 3] ?? 0) > 0) chromaCut = x + 1;
        }
        return {
          diagonal: diagonal / unit,
          missing,
          maxOffset: maxOffset / unit,
          strayLight,
          strayChroma,
          fringeRatio: fringeLight / fringePeaks,
          chromaCoverage: alpha && catchLight ? chromaHits / samples : null,
          cover: flipY ? 'frosted' : 'solid',
          cssCut: cssCut / unit,
          cutError: rimCut - cssCut,
          gaps,
          chromaCutError: alpha && catchLight ? chromaCut - cssCut : null,
        };
      };
      const corners = (left: number) => ({
        upperLeft: measure(left, false, false),
        upperRight: measure(left, true, false),
        lowerLeft: measure(left, false, true),
        lowerRight: measure(left, true, true),
      });
      return { round: corners(scene.left), continuous: corners(scene.right) };
    },
    { scene, theme },
  );
  await pixels.dispose();
  return { lit, unlit, mask, metrics: { supported, theme, deviceScaleFactor, zoom, ...results } };
}
