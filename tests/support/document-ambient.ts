import { fileURLToPath } from 'node:url';
import { expect, type Page } from '@playwright/test';
import { themes } from './e2e';

async function loadDocument(page: Page) {
  // Resolve the original viewport anchors and theme colors in the browser's own color syntax.
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <main style="height:300vh">
      <header class="ui-surface material-role-panel" style="position:sticky;top:0">
        <button popovertarget="details">Details</button><span>Account history</span>
      </header>
      <div popover id="details">Account details</div>
      <div hidden data-contract-lights style="background-color:var(--neoverse-color-surface-canvas);
        background-image:
          radial-gradient(60rem 28rem at 8% -10%, var(--neoverse-color-ambient-ice), transparent 65%),
          radial-gradient(44rem 26rem at 92% 10%, var(--neoverse-color-ambient-mint), transparent 68%),
          radial-gradient(38rem 24rem at 52% 100%, var(--neoverse-color-ambient-violet), transparent 72%)">
      </div>
    </main>`);
  await page.addStyleTag({
    path: fileURLToPath(new URL('../../packages/tailwind/dist/index.css', import.meta.url)),
  });
}

async function expectLights(page: Page, depth: number) {
  const sample = await page.locator('[data-contract-lights]').evaluate((reference, depth) => {
    const root = document.documentElement;
    const { clientHeight, clientWidth } = root;
    const top = depth * clientHeight;
    window.scrollTo({ top, behavior: 'instant' });
    const lights = getComputedStyle(document.body, '::before');
    const body = getComputedStyle(document.body);
    const target = getComputedStyle(reference);
    return {
      top,
      clientHeight,
      clientWidth,
      scroll: [window.scrollY, root.scrollHeight, root.scrollWidth],
      stickyTop: document.querySelector('header')?.getBoundingClientRect().top,
      canvas: getComputedStyle(root).backgroundColor,
      expectedCanvas: target.backgroundColor,
      bodyColor: body.backgroundColor,
      bodySize: body.backgroundSize,
      attachment: body.backgroundAttachment,
      image: lights.backgroundImage,
      expectedImage: target.backgroundImage,
      size: lights.backgroundSize,
      expectedSize: target.backgroundSize,
      position: lights.position,
      layer: lights.zIndex,
      pointer: lights.pointerEvents,
      viewport: [lights.left, lights.top, lights.width, lights.height],
    };
  }, depth);
  expect(sample.scroll).toEqual([sample.top, 3 * sample.clientHeight, sample.clientWidth]);
  expect(sample.stickyTop).toBe(0);
  expect(sample.canvas).toBe(sample.expectedCanvas);
  expect(sample.bodyColor).toBe('rgba(0, 0, 0, 0)');
  expect(sample.bodySize).toBe('0px 0px');
  expect(sample.attachment).toBe('scroll');
  expect(sample.image).not.toBe('none');
  expect(sample.image).toBe(sample.expectedImage);
  expect(sample.size).toBe(sample.expectedSize);
  expect(sample.position).toBe('fixed');
  expect(sample.layer).toBe('-1');
  expect(sample.pointer).toBe('none');
  expect(sample.viewport).toEqual([
    '0px',
    '0px',
    `${sample.clientWidth}px`,
    `${sample.clientHeight}px`,
  ]);
  return sample.image;
}

/** Exercise the compiled consumer theme without the playground shell or a renderer. */
export async function expectAmbientScroll({ page, hasTouch }: { page: Page; hasTouch: boolean }) {
  await loadDocument(page);
  const root = page.locator('html');
  const palettes = new Map<string, string>();
  for (const theme of themes) {
    await root.evaluate((el, theme) => el.setAttribute('data-theme', theme), theme);
    const image = await expectLights(page, 0);
    palettes.set(theme, image);
    expect(await expectLights(page, 1)).toBe(image);
    expect(await expectLights(page, 2)).toBe(image);
  }
  expect(palettes.get('dark')).not.toBe(palettes.get('light'));
  await root.evaluate((el) => el.removeAttribute('data-theme'));
  const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  await page.setViewportSize({ width: viewport.width - 24, height: viewport.height - 80 });
  for (const colorScheme of themes) {
    await page.emulateMedia({ colorScheme });
    expect(await expectLights(page, 1)).toBe(palettes.get(colorScheme));
  }

  await expect(page.locator('header')).toHaveCSS('backdrop-filter', /blur\(18px\)/);
  await page.locator('header span').selectText();
  expect(await page.evaluate(() => window.getSelection()?.isCollapsed)).toBe(false);
  const trigger = page.getByRole('button');
  if (hasTouch) await trigger.tap();
  else await trigger.click();
  await expect(page.locator('[popover]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[popover]')).toBeHidden();
  await trigger.press('Enter');
  await expect(page.locator('[popover]')).toBeVisible();
}

/** Confirm that image overrides and a consumer-owned pseudo-element do not double-paint. */
export async function expectCanvasOverrides({ page }: { page: Page }) {
  await loadDocument(page);
  const body = page.locator('body');
  const lights = () => body.evaluate((el) => getComputedStyle(el, '::before').backgroundImage);
  await page.addStyleTag({
    content: `html { background-color: navy }
      body.custom { background-image: linear-gradient(red, blue) }
      body.plain { background-image: none }`,
  });
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(0, 0, 128)');
  await body.evaluate((el) => el.classList.add('custom'));
  const replacement = await lights();
  expect(replacement).toMatch(/^linear-gradient\(/);
  await expect(body).toHaveCSS('background-image', replacement);
  await expect(body).toHaveCSS('background-size', '0px 0px');
  await body.evaluate((el) => el.classList.replace('custom', 'plain'));
  expect(await lights()).toBe('none');

  await body.evaluate((el) => {
    el.classList.remove('plain');
    el.setAttribute('data-neoverse-ambient', 'none');
  });
  await expect(body).toHaveCSS('background-image', 'none');
  await expect(body).toHaveCSS('background-size', 'auto');
  expect(await body.evaluate((el) => getComputedStyle(el, '::before').content)).toBe('none');
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.addStyleTag({
    content: `body { background: linear-gradient(red, blue) }
      body::before { content: ''; display: block; height: 24px }`,
  });
  await expect(body).toHaveCSS('background-image', replacement);
  expect(await lights()).toBe('none');
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height + 24);
}
