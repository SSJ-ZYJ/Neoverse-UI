import { expect, type Page, test } from '@playwright/test';

type Rim = { left: number; top: number; width: number; masks: number };
type GlassWindow = typeof window & { rims: Map<number, Rim>; probes: number };

async function prepareScene(page: Page) {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const scope = window as GlassWindow;
    scope.rims = new Map();
    scope.probes = 0;
    const probe = Document.prototype.elementsFromPoint;
    Document.prototype.elementsFromPoint = function (x, y) {
      scope.probes++;
      return probe.call(this, x, y);
    };
    const gl = WebGL2RenderingContext.prototype;
    const { getUniformLocation, uniform4f, uniform1f } = gl;
    const names = new WeakMap<WebGLUniformLocation, string>();
    gl.getUniformLocation = function (program, name) {
      const location = getUniformLocation.call(this, program, name);
      if (location) names.set(location, name);
      return location;
    };
    let rim: Rim | undefined;
    gl.uniform4f = function (location, left, top, width, height) {
      if (location && names.get(location) === 'u_rect') rim = { left, top, width, masks: 0 };
      return uniform4f.call(this, location, left, top, width, height);
    };
    gl.uniform1f = function (location, value) {
      if (rim && location && names.get(location) === 'u_occluder_count') {
        rim.masks = value;
        scope.rims.set(rim.width, rim);
      }
      return uniform1f.call(this, location, value);
    };
  });
  await page.goto('/frame?theme=light&lang=en#materials');
  await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
  await page.evaluate(() => {
    const style = document.createElement('style');
    style.textContent = `
      body > :not([data-contract-scene], [data-neoverse-glass-renderer-canvas], [data-neoverse-glass-chroma-canvas]) { display: none !important; }
      html, body { margin: 0; overflow: visible; height: auto; }
      [data-contract-scene] { height: 170vh; }
      [data-contract-card] { position: absolute; z-index: 3; left: 24px; top: 100px; width: 227px; height: 110px; }
      [data-contract-neighbor] { position: absolute; left: 30px; top: 244px; width: 203px; height: 96px; }
      [data-contract-dock] { position: fixed; left: 60px; bottom: 80px; width: 212px; height: 48px; }
      [data-contract-footer] { position: fixed; left: 0; bottom: 0; width: 100%; height: 42px; background: white; z-index: 8; }
      [data-contract-footer][data-layer=behind] { z-index: 1; }
    `;
    const scene = document.createElement('section');
    scene.dataset.contractScene = '';
    scene.innerHTML = `
      <article data-contract-card class="material-glass-elevated"></article>
      <article data-contract-neighbor class="material-glass-subtle"></article>
      <nav data-contract-dock class="material-glass-subtle"></nav>
      <footer data-contract-footer></footer>`;
    // A fixed widget can have a full-page, pointer-transparent shadow
    // underlay and a small interactive button clear of the moving surfaces.
    const widget = document.createElement('div');
    widget.dataset.contractScene = '';
    widget.style.display = 'contents';
    widget.attachShadow({ mode: 'open' }).innerHTML = `
      <div style="position:fixed;inset:0;pointer-events:none"></div>
      <button style="position:fixed;top:0;right:0">Help</button>`;
    document.head.append(style);
    document.body.append(scene, widget);
    window.scrollTo(0, 0);
  });
  await expect.poll(() => rim(page, 227)).toMatchObject({ masks: 0, top: 100 });
  await expect.poll(() => rim(page, 212)).toMatchObject({ masks: 0, left: 60 });
}

function rim(page: Page, width: number) {
  return page.evaluate((width) => (window as GlassWindow).rims.get(width), width);
}

test('a lifted card and sliding Dock keep their rims without probing disjoint content', async ({
  page,
}) => {
  await prepareScene(page);
  // Even hidden Playground scrollbars mutate the scene when they auto-hide.
  await expect(page.locator('.ui-scrollbar[data-visible="true"]')).toHaveCount(0);
  await page.evaluate(() => {
    (window as GlassWindow).probes = 0;
    const card = document.querySelector('[data-contract-card]');
    const dock = document.querySelector('[data-contract-dock]');
    if (!card || !dock) throw new Error('Missing Glass scene');
    const options = { duration: 320, fill: 'forwards' } as const;
    card.animate([{ transform: 'none' }, { transform: 'translateY(-8px)' }], options);
    dock.animate([{ transform: 'none' }, { transform: 'translateX(20px)' }], options);
    card.dispatchEvent(new Event('neoverse-motion-start', { bubbles: true }));
  });
  await expect.poll(() => rim(page, 227)).toMatchObject({ masks: 0, top: 92 });
  await expect.poll(() => rim(page, 212)).toMatchObject({ masks: 0, left: 80 });
  expect(await page.evaluate(() => (window as GlassWindow).probes)).toBe(0);
  await expect(page.locator('[data-contract-card]')).toHaveCSS('backdrop-filter', /blur\(/);
});

test('a fixed footer masks a scrolling card only while stacked above its rim', async ({ page }) => {
  await prepareScene(page);
  const footer = page.locator('[data-contract-footer]');
  await footer.evaluate((node) => {
    node.style.top = '60px';
  });
  await page.evaluate(() => window.scrollTo(0, 24));
  await expect.poll(() => rim(page, 227)).toMatchObject({ top: 76, masks: 1 });
  await footer.evaluate((node) => node.setAttribute('data-layer', 'behind'));
  await expect.poll(() => rim(page, 227)).toMatchObject({ masks: 0 });
  await footer.evaluate((node) => node.removeAttribute('data-layer'));
  await expect.poll(() => rim(page, 227)).toMatchObject({ masks: 1 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await footer.evaluate((node) => node.style.removeProperty('top'));
  await expect.poll(() => rim(page, 227)).toMatchObject({ top: 100, masks: 0 });
});

test('an ordinary overlay can enter and leave a stationary Glass edge after mount', async ({
  page,
}) => {
  await prepareScene(page);
  await page.evaluate(() => {
    const cover = document.createElement('aside');
    cover.dataset.contractCover = '';
    cover.style.cssText =
      'position:fixed;z-index:10;left:280px;top:130px;width:60px;height:50px;background:white';
    document.querySelector('[data-contract-scene]')?.append(cover);
  });
  const cover = page.locator('[data-contract-cover]');
  await expect(cover).toBeVisible();
  await cover.evaluate((node) => {
    node.animate([{ translate: '0px' }, { translate: '-60px' }], {
      duration: 300,
      fill: 'forwards',
    });
    node.dispatchEvent(new Event('neoverse-motion-start', { bubbles: true }));
  });
  await expect.poll(() => rim(page, 227)).toMatchObject({ masks: 1 });
  await cover.evaluate((node) => {
    node.style.display = 'none';
  });
  await expect.poll(() => rim(page, 227)).toMatchObject({ masks: 0 });
});
