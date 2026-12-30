import type { Page } from '@playwright/test';

/** Decode aligned optical captures in the browser, retaining the PNGs for diagnostics */
export async function captureOpticalFrames(
  page: Page,
  clip: { x: number; y: number; width: number; height: number },
  deviceScaleFactor = 1,
  maskStyle?: string,
) {
  const options = { clip, animations: 'disabled', caret: 'hide', scale: 'device' } as const;
  const lit = await page.screenshot(options);
  const canvasSelector =
    '[data-neoverse-glass-renderer-canvas], [data-neoverse-glass-chroma-canvas]';
  await page.locator(canvasSelector).evaluateAll((canvases) => {
    for (const canvas of canvases) {
      (canvas as HTMLElement).style.visibility = 'hidden';
    }
  });
  let unlit: Buffer;
  let mask: Buffer | undefined;
  try {
    unlit = await page.screenshot(options);
    if (maskStyle) mask = await page.screenshot({ ...options, style: maskStyle });
  } finally {
    await page.locator(canvasSelector).evaluateAll((canvases) => {
      for (const canvas of canvases) {
        (canvas as HTMLElement).style.removeProperty('visibility');
      }
    });
  }

  const pixels = await page.evaluateHandle(
    async ({ first, second, reference, screenshotWidth, screenshotHeight }) => {
      async function readPixels(base64: string): Promise<Uint8ClampedArray> {
        const imageBytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
        const image = await createImageBitmap(new Blob([imageBytes]));
        if (image.width !== screenshotWidth || image.height !== screenshotHeight) {
          throw new Error(`Expected an optical capture of ${screenshotWidth}×${screenshotHeight}`);
        }
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (context === null) throw new Error('Cannot decode optical capture');
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, image.width, image.height).data;
        image.close();
        return pixels;
      }

      const [litPixels, unlitPixels, maskPixels] = await Promise.all([
        readPixels(first),
        readPixels(second),
        reference ? readPixels(reference) : undefined,
      ]);
      return { litPixels, unlitPixels, maskPixels, screenshotWidth, screenshotHeight };
    },
    {
      first: lit.toString('base64'),
      second: unlit.toString('base64'),
      reference: mask?.toString('base64'),
      screenshotWidth: clip.width * deviceScaleFactor,
      screenshotHeight: clip.height * deviceScaleFactor,
    },
  );
  return { lit, unlit, mask, pixels };
}
