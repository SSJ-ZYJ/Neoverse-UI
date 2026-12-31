import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import {
  adapters,
  colorPixels,
  disableWebGL,
  expectNoPageOverflow,
  themes,
} from '../../support/e2e';
import { requireViewTransition } from '../../support/motion';
import { compactToolbar } from '../../support/playground';

const path = fileURLToPath(new URL('../../../packages/tailwind/dist/index.css', import.meta.url));
const alpha = async (page: Page, color: string) => (await colorPixels(page, [color]))[0]?.[3];

const materialControl = (page: Page, mobile: boolean) =>
  page.locator(`[data-playground-material-control="${mobile ? 'cycle' : 'segments'}"]`);

test.describe('material switching', () => {
  for (const [adapter, url, selector] of [
    ['Vue', '/frame?theme=light&lang=en#materials', '[data-scroll-stage="glass"] > .ui-card'],
    ['React', '/react-fixture?theme=dark&lang=en', '[data-contract-material="nested-glass"]'],
  ] as const) {
    test(`${adapter} keeps the card glass and its actions readable without a second blur`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(url);
      const card = page.locator(selector).last();
      const action = card.getByRole('button');
      await card.scrollIntoViewIfNeeded();
      await expect(action).toBeInViewport();
      await expect(card).toHaveCSS('backdrop-filter', /blur\(18px\)/);
      await expect(action).toHaveCSS('backdrop-filter', 'none');
      await expect(action).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(action).toHaveCSS('display', /^(inline-)?flex$/);
      await action.focus();
      await expect(action).toBeFocused();

      await action.evaluate((node) => node.setAttribute('data-neoverse-material', 'glass'));
      await expect(action).toHaveCSS('backdrop-filter', /blur\(/);
      await action.evaluate((node) => node.removeAttribute('data-neoverse-material'));
      await expect(action).toHaveCSS('backdrop-filter', 'none');
      await card.evaluate((node) => node.classList.remove('ui-solid-content'));
      await expect(action).toHaveCSS('backdrop-filter', /blur\(/);
    });
  }

  test('long card lists keep one backdrop per card across material changes', async ({ page }) => {
    const row = `<article class="ui-card material-role-panel ui-solid-content">
      <div><span class="ui-avatar material-role-control">AB</span>
        <span class="ui-badge">Active</span></div>
      <button class="ui-button ui-button--secondary ui-button--sm material-role-control">Edit</button>
    </article>`;
    await page.setContent(`<!doctype html><main>${row.repeat(50)}</main>`);
    await page.addStyleTag({ path });
    const cards = page.getByRole('article');
    await cards.last().scrollIntoViewIfNeeded();
    await expect(cards.last()).toBeInViewport();
    await expect(cards.first()).not.toBeInViewport();
    for (const [material, filter] of [
      ['glass', /blur\(18px\)/],
      ['frosted', /blur\(30px\)/],
      ['solid', 'none'],
    ] as const) {
      await page
        .locator('main')
        .evaluate((node, value) => node.setAttribute('data-neoverse-material', value), material);
      await expect(cards.last()).toHaveCSS('backdrop-filter', filter);
      const descendants = cards.locator('*');
      expect(
        await descendants.evaluateAll((nodes) =>
          nodes.every((node) => getComputedStyle(node).backdropFilter === 'none'),
        ),
      ).toBe(true);
    }
  });

  test('standalone panels keep their backdrop on text selection and pointer exit', {
    tag: '@desktop-baseline',
  }, async ({ page, browserName }) => {
    // Use the consumer bundle alone: a Design Lab rule must not mask a missing boundary.
    await page.setContent(`<!doctype html><main style="height:200vh;padding:92px 12px 0">
      <header class="ui-surface material-role-panel"
        style="position:fixed;inset:12px 12px auto;height:64px">
        <button class="ui-button ui-button--secondary ui-button--md material-role-control">Edit</button>
      </header>
      <article class="ui-card material-role-panel">Selectable account details</article>
    </main>`);
    await page.addStyleTag({ path });
    const root = page.locator('html');
    const panel = page.locator('header');
    const boundary = browserName === 'chromium' ? 'blur(0px)' : 'none';
    // A screenshot redraws the whole frame, concealing Chromium's partial-swap seam.
    await expect(panel).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await expect(root).toHaveCSS('filter', boundary);
    const before = await panel.boundingBox();
    const card = page.getByRole('article');
    await card.selectText();
    expect(await page.evaluate(() => window.getSelection()?.isCollapsed)).toBe(false);
    await expect(root).toHaveCSS('filter', boundary);
    await expect(panel).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await expect(panel.getByRole('button')).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    await card.click();
    expect(await page.evaluate(() => window.getSelection()?.isCollapsed)).toBe(true);
    await page.mouse.move(36, 36);
    await page.mouse.move(36, -1);
    await page.evaluate(() => window.scrollTo(0, 200));
    expect(await page.evaluate(() => window.scrollY)).toBe(200);
    expect(await panel.boundingBox()).toEqual(before);

    await root.evaluate((node) => node.setAttribute('data-neoverse-material', 'solid'));
    await expect(panel).toHaveCSS('backdrop-filter', 'none');
    await expect(root).toHaveCSS('filter', 'none');
    for (const [material, blur] of [
      ['frosted', /blur\(30px\)/],
      ['glass', /blur\(18px\)/],
    ] as const) {
      await panel.evaluate(
        (node, value) => node.setAttribute('data-neoverse-material', value),
        material,
      );
      await page.mouse.move(36, 36);
      await page.mouse.move(-1, 36);
      await expect(panel).toHaveCSS('backdrop-filter', blur);
      await expect(panel).toHaveCSS('filter', 'none');
      await expect(root).toHaveCSS('filter', boundary);
    }
    await panel.evaluate((node) => {
      node.removeAttribute('data-neoverse-material');
      node.classList.replace('material-role-panel', 'material-glass-immersive');
    });
    await expect(panel).toHaveCSS('backdrop-filter', /blur\(24px\)/);
    await expect(root).toHaveCSS('filter', boundary);
    if (browserName === 'chromium') {
      const client = await page.context().newCDPSession(page);
      await client.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
      });
      await expect(root).toHaveCSS('filter', 'none');
      await expect(panel).toHaveCSS('backdrop-filter', 'none');
    }
  });

  for (const theme of themes) {
    test(`table rows keep a single divider and distinct bands across materials in ${theme}`, async ({
      page,
    }, testInfo) => {
      await page.goto(`/frame?theme=${theme}&lang=en#data-display-table`);
      const table = page.locator('[data-data-display-table]').first();
      const header = table.locator('thead th').first();
      const body = table.locator('tbody tr');
      const first = body.first().locator('td').first();
      const second = body.nth(1).locator('td').first();
      const last = body.last().locator('td').last();

      for (const material of ['solid', 'frosted', 'glass']) {
        await table.evaluate((element, value) => {
          element.setAttribute('data-neoverse-material', value);
        }, material);
        const base = await first.evaluate((cell) => getComputedStyle(cell).backgroundColor);
        const stripe = await second.evaluate((cell) => getComputedStyle(cell).backgroundColor);
        expect(stripe).not.toBe(base);
        await expect(header).not.toHaveCSS('background-color', base);
        await expect(header).not.toHaveCSS('background-color', stripe);
        await expect(header).toHaveCSS('border-inline-end-width', '0px');
        await expect(first).toHaveCSS('border-inline-end-width', '0px');
        await expect(second).toHaveCSS('border-block-start-width', '1px');
        await expect(last).toHaveCSS('border-block-end-width', '0px');
        await expect(last).toHaveCSS('box-shadow', 'none');
        await expect(second).toHaveCSS('backdrop-filter', 'none');
        if (!testInfo.project.use.hasTouch) {
          await second.hover();
          if (material === 'frosted') {
            await expect(second).toHaveCSS('background-color', stripe);
            await expect(second).toHaveCSS('background-image', /linear-gradient/);
          } else {
            await expect(second).not.toHaveCSS('background-color', stripe);
          }
          await header.hover();
          await expect(second).toHaveCSS('background-color', stripe);
        }
      }
    });
  }

  test('a resizing header pauses only its own sample and restores the current palette', async ({
    page,
    browserName,
  }) => {
    await page.goto('/frame?theme=light&lang=en&material=glass#materials');
    const root = page.locator('html');
    const header = page.locator('[data-contract-material="chrome"]');
    const toggle = header.getByRole('button');
    const records = page.locator('[data-contract-material="records"]');
    const fill = () => header.evaluate((node) => getComputedStyle(node).backgroundColor);
    await header.scrollIntoViewIfNeeded();
    await expect(header).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    const original = await fill();
    const paused = await header.evaluate(async (node) => {
      const motion = node.animate([{ width: '95%' }, { width: '100%' }], 1000);
      motion.pause();
      motion.currentTime = 450;
      node.querySelector('button')?.click();
      await Promise.resolve();
      const style = getComputedStyle(node);
      const result = { filter: style.backdropFilter, color: style.backgroundColor };
      motion.cancel();
      return result;
    });
    expect(paused.filter).toBe('none');
    expect(paused.color).not.toBe(original);
    expect(await alpha(page, paused.color)).toBe(255);
    await expect(records).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await expect(toggle).toHaveCSS('backdrop-filter', /blur\(/);
    await expect(root).toHaveAttribute('data-neoverse-material', 'glass');
    await root.evaluate((node) => node.setAttribute('data-theme', 'dark'));
    await expect(header).not.toHaveCSS('background-color', paused.color);
    expect(await alpha(page, await fill())).toBe(255);
    await toggle.click();
    await expect(header).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await expect.poll(async () => alpha(page, await fill())).toBeLessThan(255);
    await toggle.click();
    await expect(header).toHaveCSS('backdrop-filter', 'none');
    await header.evaluate((node) => node.setAttribute('data-neoverse-material', 'frosted'));
    await expect(header).toHaveCSS('backdrop-filter', /blur\(30px\)/);
    await header.evaluate((node) => node.removeAttribute('data-neoverse-material'));
    await expect(header).toHaveCSS('backdrop-filter', 'none');
    if (browserName === 'chromium') {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
      });
      await toggle.click();
      await expect(header).toHaveCSS('backdrop-filter', 'none');
      await cdp.send('Emulation.setEmulatedMedia', { features: [] });
      await expect(header).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    }
  });

  test('an embedded table borrows only its card while scrolling and changing selection', async ({
    page,
  }, testInfo) => {
    await page.goto('/frame?theme=light&lang=en&material=glass#materials');
    const card = page.locator('[data-contract-material="records"]');
    const port = card.locator('[data-ui-table-region]');
    const table = card.getByRole('table');
    const standalone = page.locator('[data-core-material="glass"] [data-core-role="table"]');
    const expectBorrowed = async () => {
      await expect(port).toHaveCSS('box-shadow', 'none');
      await expect(table).toHaveCSS('box-shadow', 'none');
      await expect(table).toHaveCSS('backdrop-filter', 'none');
      await expect(card).toHaveCSS('backdrop-filter', /blur\(18px\)/);
      expect(await card.evaluate((node) => getComputedStyle(node, '::after').boxShadow)).not.toBe(
        'none',
      );
      await expect(standalone).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    };
    await table.scrollIntoViewIfNeeded();
    await expectBorrowed();
    const rows = table.locator('tbody tr');
    const first = rows.first().getByRole('cell').first();
    const stripe = rows.nth(1).getByRole('cell').first();
    const base = await first.evaluate((node) => getComputedStyle(node).backgroundColor);
    const selected = await rows
      .last()
      .getByRole('cell')
      .first()
      .evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(selected).not.toBe(base);
    await expect(stripe).not.toHaveCSS('background-color', base);
    await expect(stripe).toHaveCSS('border-block-start-width', '1px');
    await expect(table.getByRole('columnheader').first()).not.toHaveCSS('background-color', base);
    if (!testInfo.project.use.hasTouch) {
      await first.hover();
      await expect(first).not.toHaveCSS('background-color', base);
      await expectBorrowed();
    }
    await table.evaluate((node) => node.style.setProperty('min-width', '300%'));
    const action = rows.first().getByRole('button');
    await action.scrollIntoViewIfNeeded();
    await action.focus();
    await expect(action).toBeFocused();
    expect(await port.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
    await page.keyboard.press('Enter');
    await expect(first).toHaveCSS('background-color', selected);
    await expectBorrowed();
    await card.evaluate((node) => node.setAttribute('data-neoverse-glass-edge-pass', 'css'));
    await expectBorrowed();
  });

  for (const adapter of adapters) {
    test(`${adapter.name} keeps long table tint during scroll`, async ({ page }, testInfo) => {
      const touch = testInfo.project.use.hasTouch;
      if (touch) await disableWebGL(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const url = adapter.url(touch ? 'dark' : 'light', 'data-display');
      await page.goto(url.replace('lang=en', 'lang=en&long-table=1'));
      const table = page.locator('[data-contract-rows]');
      const card = page.locator('.ui-card').filter({ has: table });
      const rows = table.locator('tbody tr');
      const action = rows.first().getByRole('button');
      for (const count of [25, 50]) {
        await expect(rows).toHaveCount(count);
        await expect(rows.first()).toHaveCSS('display', touch ? 'grid' : 'table-row');
        if (!touch) await action.hover();
        await action.focus();
        await expect(card).toHaveCSS('backdrop-filter', /blur\(18px\)/);
        const { idle, moving, capture } = await card.evaluate(async (node) => {
          const body = node.querySelector('[data-contract-rows] tbody');
          const button = body?.querySelector('button');
          if (!button) throw new Error('Missing table action');
          const sample = () => ({
            color: getComputedStyle(node).backgroundColor,
            shadow: getComputedStyle(node, '::after').boxShadow,
            filter: getComputedStyle(node).backdropFilter,
            action: getComputedStyle(button).backdropFilter,
          });
          const idle = sample();
          const scroll = Promise.withResolvers<Event>();
          window.addEventListener('scroll', scroll.resolve, { once: true });
          window.scrollBy({ top: 80, behavior: 'instant' });
          await scroll.promise;
          const moving = sample();
          node.setAttribute('data-neoverse-glass-sampling', 'paused');
          const capture = sample();
          node.removeAttribute('data-neoverse-glass-sampling');
          return { idle, moving, capture };
        });
        expect(idle.shadow).not.toBe('none');
        expect(moving).toEqual({ ...idle, filter: 'none', action: 'none' });
        expect(await alpha(page, idle.color)).toBeLessThan(255);
        expect(await alpha(page, capture.color)).toBe(255);
        await expect(action).toBeFocused();
        await expect(action).toHaveCSS('backdrop-filter', 'none');
        await expect(table).toHaveCSS('backdrop-filter', 'none');
        await expect(card).toHaveCSS('backdrop-filter', /blur\(18px\)/);
        await expect(card).toHaveCSS('background-color', idle.color);
        await page.locator('[data-contract-cursor] button').last().press('Enter');
      }
      await expect(rows).toHaveCount(1);
    });
  }

  test('material switching preserves the specimen session, zoom and scroll', async ({ page }) => {
    const mobile = compactToolbar(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en&fps=0#forms-textarea');
    // The initial preview schedules route focus after mounting; let it land
    // before setting up the draft and testing toolbar focus retention.
    await expect(
      page.locator('[data-design-lab-region="specimen"], [data-design-lab-region="docs"]'),
    ).toBeFocused();
    const textarea = page.locator('#forms-textarea').getByRole('textbox');
    await textarea.fill('Solid keeps state');
    await textarea.focus();
    const zoom = page.locator('[data-stage-zoom="range"]').getByRole('slider');
    await zoom.fill('750');
    const workspace = page.locator('[data-design-lab-workspace]');
    await workspace.evaluate((element) => element.scrollTo({ top: 260, behavior: 'instant' }));
    const scrollTop = await workspace.evaluate((element) => element.scrollTop);
    const control = materialControl(page, mobile);
    const root = page.locator('html');

    const materialTrigger = (name: string) =>
      mobile ? control : control.getByRole('radio', { name, exact: true });
    const selectMaterial = async (name: string) => {
      const trigger = materialTrigger(name);
      await trigger.focus();
      await expect(trigger).toBeFocused();
      await page.keyboard.press('Space');
    };
    await selectMaterial('Solid');
    await expect(root).toHaveAttribute('data-neoverse-material', 'solid');
    await expect(page.locator('[data-neoverse-glass-renderer-canvas]')).toHaveCount(0);
    await expect(textarea).toHaveValue('Solid keeps state');
    await expect(zoom).toHaveValue('750');
    expect(await workspace.evaluate((element) => element.scrollTop)).toBe(scrollTop);
    await expect(materialTrigger('Solid')).toBeFocused();

    await selectMaterial('Frosted');
    await expect(root).toHaveAttribute('data-neoverse-material', 'frosted');
    await expect(page.locator('[data-neoverse-glass-renderer-canvas]')).toHaveCount(0);
    await expect(textarea).toHaveValue('Solid keeps state');
    await selectMaterial('Aurora Glass');
    await expect(root).toHaveAttribute('data-neoverse-material', 'glass');
    await expect(page.locator('[data-neoverse-glass-renderer-canvas]')).toHaveCount(1);
    await expect(textarea).toHaveValue('Solid keeps state');
    await expect(zoom).toHaveValue('750');
    expect(await workspace.evaluate((element) => element.scrollTop)).toBe(scrollTop);
  });

  test('rapid material switching settles on the last choice', async ({ page }) => {
    const mobile = compactToolbar(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en&fps=0#forms-textarea');
    const root = page.locator('html');
    const canvas = page.locator('[data-neoverse-glass-renderer-canvas]');

    const control = materialControl(page, mobile);
    for (const [steps, choices, material, canvases] of [
      [4, ['Frosted', 'Aurora Glass', 'Solid'], 'solid', 0],
      [2, ['Aurora Glass', 'Solid', 'Aurora Glass'], 'glass', 1],
    ] as const) {
      // Keep each burst inside one task so a stale switch cannot win.
      await control.evaluate(
        async (host: HTMLElement, { cycles, labels }) => {
          if (cycles) {
            for (let step = 0; step < cycles; step++) {
              if (step) await Promise.resolve();
              host.click();
            }
            return;
          }
          for (const name of labels) {
            host.querySelector<HTMLElement>(`[role="radio"][aria-label="${name}"]`)?.click();
          }
        },
        { cycles: mobile ? steps : 0, labels: choices },
      );
      await expect(root).toHaveAttribute('data-neoverse-material', material);
      await expect(root).not.toHaveAttribute('data-neoverse-appearance-motion');
      await expect(canvas).toHaveCount(canvases);
    }
    await expectNoPageOverflow(page);
  });

  test('a material switch uses one fade snapshot and clears its overlay state', async ({
    page,
  }) => {
    const mobile = compactToolbar(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en&fps=0#forms-textarea');
    await requireViewTransition(page, 'snapshot');
    const root = page.locator('html');
    const control = materialControl(page, mobile);
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as Window & { __materialMotionKinds?: string[] }).__materialMotionKinds = seen;
      new MutationObserver(() => {
        const kind = document.documentElement.getAttribute('data-neoverse-appearance-motion');
        const snapshot = document.documentElement.hasAttribute(
          'data-neoverse-theme-view-transitioning',
        );
        if (kind !== null && snapshot) seen.push(kind);
      }).observe(document.documentElement, {
        attributes: true,
        attributeFilter: [
          'data-neoverse-appearance-motion',
          'data-neoverse-theme-view-transitioning',
        ],
      });
    });

    await (mobile ? control : control.getByRole('radio', { name: 'Solid' })).click();
    await expect(root).toHaveAttribute('data-neoverse-material', 'solid');
    await expect(root).not.toHaveAttribute('data-neoverse-appearance-motion');
    await expect(root).not.toHaveAttribute('data-neoverse-theme-view-transitioning');
    expect(
      await page.evaluate(
        () => (window as Window & { __materialMotionKinds?: string[] }).__materialMotionKinds,
      ),
    ).toContain('material-fade');
    await expect(page.locator('[data-neoverse-glass-renderer-canvas]')).toHaveCount(0);
  });

  test('Solid keeps the Glass foreground hierarchy for status', async ({ page }) => {
    const read = async (theme: string, material: string) => {
      await page.goto(
        `/react-fixture?theme=${theme}&lang=en&contract-fixtures=1&material=${material}`,
        { waitUntil: 'domcontentloaded' },
      );
      await page.locator('[data-react-adapter="UiBadge"]').first().waitFor();
      return page.evaluate(() => {
        const style = (selector: string) => {
          const element = document.querySelector(selector);
          return element ? getComputedStyle(element).color : null;
        };
        return {
          notice: style('.ui-notice--info'),
          badgeInfo: style('.ui-badge--info'),
          badgeSuccess: style('.ui-badge--success'),
        };
      });
    };

    for (const theme of ['dark', 'light'] as const) {
      const glass = await read(theme, 'glass');
      const solid = await read(theme, 'solid');
      expect(solid.notice, `${theme} neutral status ink`).toBe(glass.notice);
      expect(solid.badgeInfo, `${theme} info badge keeps its hue`).not.toBe(solid.notice);
      expect(solid.badgeSuccess, `${theme} success badge keeps its hue`).not.toBe(solid.notice);
      expect(solid.badgeInfo).not.toBe(solid.badgeSuccess);
    }
  });

  test('toolbar selections and the unchecked Dock switch stay visible across appearances', async ({
    page,
  }) => {
    test.skip(compactToolbar(page), 'The compact toolbar uses cycle buttons instead of sliders.');
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.goto('/?theme=light&material=glass&lang=en&fps=0#dock-component');
    const theme = page.locator('[data-playground-theme-control="segments"]');
    const material = page.locator('[data-playground-material-control="segments"]');
    const slider = material.locator('.ui-segmented-control__slider');
    const compact = page.getByRole('switch', { name: 'Compact', exact: true });
    const thumb = compact.locator('..').locator('.ui-switch__thumb');
    const root = page.locator('html');
    const stage = page.locator('[data-design-lab-workspace]');

    await expect(compact).not.toBeChecked();
    const originalStage = await stage.boundingBox();
    for (const name of ['Aurora Glass', 'Solid', 'Frosted']) {
      await material.getByRole('radio', { name, exact: true }).press('Space');
      for (const [mode, palette] of [
        ['Light', 'light'],
        ['Dark', 'dark'],
        ['System', 'dark'],
        ['System', 'light'],
      ] as const) {
        if (mode === 'System') await page.emulateMedia({ colorScheme: palette });
        await theme.getByRole('radio', { name: mode, exact: true }).press('Space');
        await expect(root).toHaveCSS('color-scheme', palette);
        // Solid paints the selected plate with an opaque fill and a shadow ring;
        // its border stays transparent by design.
        if (name === 'Solid') await expect(slider).toHaveCSS('background-color', /^rgb\(/);
        await expect(thumb).toHaveCSS('background-color', /^rgb\(/);
        if (palette === 'light') {
          if (name === 'Aurora Glass') {
            await expect(thumb).toHaveCSS('background-color', 'rgb(255, 255, 255)');
          } else {
            await expect(thumb).not.toHaveCSS('background-color', 'rgb(255, 255, 255)');
          }
        }
        expect(await stage.boundingBox()).toEqual(originalStage);
      }
    }
  });

  test('all six directed material switches preserve the DOM instance and Glass canvas lifecycle', async ({
    page,
  }) => {
    test.skip(compactToolbar(page), 'The cycle button cannot select arbitrary material pairs.');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en&fps=0#forms-input', { waitUntil: 'domcontentloaded' });
    const root = page.locator('html');
    const canvas = page.locator('[data-neoverse-glass-renderer-canvas]');
    const input = page.locator('#forms-input input');
    await expect(page.locator('[data-design-lab-region="specimen"]')).toBeFocused();
    await input.fill('Persistent value');
    await expect(input).toHaveValue('Persistent value');
    const handle = await input.elementHandle();
    const control = page.locator('[data-playground-material-control="segments"]');

    // Visit every directed edge: glass -> solid -> frosted -> glass -> frosted -> solid -> glass
    const transitions = [
      ['Solid', 'solid', 0],
      ['Frosted', 'frosted', 0],
      ['Aurora Glass', 'glass', 1],
      ['Frosted', 'frosted', 0],
      ['Solid', 'solid', 0],
      ['Aurora Glass', 'glass', 1],
    ] as const;

    for (const [label, expectedMaterial, expectedCanvas] of transitions) {
      await control.getByRole('radio', { name: label, exact: true }).press('Space');
      await expect(root).toHaveAttribute('data-neoverse-material', expectedMaterial);
      await expect(canvas).toHaveCount(expectedCanvas);
      await expect(input).toHaveValue('Persistent value');
      expect(await input.evaluate((node, before) => node === before, handle)).toBe(true);
    }
  });

  test('simultaneous Theme and Material switching settles cleanly and persists across reload', async ({
    page,
  }) => {
    const compact = compactToolbar(page);
    const material = compact ? 'solid' : 'frosted';
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&material=glass&lang=en&fps=0#forms-textarea', {
      waitUntil: 'domcontentloaded',
    });
    const root = page.locator('html');
    const textarea = page.locator('#forms-textarea').getByRole('textbox');
    // The specimen receives scheduled route focus after mounting. Wait for it
    // before filling so the pending focus change cannot interrupt native input.
    await expect(
      page.locator('[data-design-lab-region="specimen"], [data-design-lab-region="docs"]'),
    ).toBeFocused();
    const draft = 'Theme and material together';
    await textarea.fill(draft);
    await expect(textarea).toHaveValue(draft);
    const handle = await textarea.elementHandle();

    const kind = compact ? 'cycle' : 'segments';
    const themeControl = page.locator(`[data-playground-theme-control="${kind}"]`);
    const materialControl = page.locator(`[data-playground-material-control="${kind}"]`);
    const dark = compact ? themeControl : themeControl.getByRole('radio', { name: 'Dark' });
    const next = compact
      ? materialControl
      : materialControl.getByRole('radio', { name: 'Frosted' });
    await expect(dark).toBeVisible();
    await expect(next).toBeVisible();
    // Dispatch both requests in one task, before the theme snapshot can commit.
    await dark.evaluate(
      (button, other) => {
        if (!(button instanceof HTMLElement && other instanceof HTMLElement)) {
          throw new Error('Both toolbar controls must be interactive');
        }
        button.click();
        other.click();
      },
      await next.elementHandle(),
    );

    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(root).toHaveAttribute('data-neoverse-material', material);
    await expect(root).not.toHaveAttribute('data-neoverse-appearance-motion');
    await expect(page.locator('[data-neoverse-glass-renderer-canvas]')).toHaveCount(0);
    await expect(textarea).toHaveValue(draft);
    expect(await textarea.evaluate((node, before) => node === before, handle)).toBe(true);

    // Reload must preserve the persisted interactive choices rather than reverting to URL query.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(textarea).toBeVisible();
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(root).toHaveAttribute('data-neoverse-material', material);
    await expect(page.locator('[data-neoverse-glass-renderer-canvas]')).toHaveCount(0);
  });

  test('page view transitions isolate blended WebGL rims without dropping tier blur', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=dark&lang=en&material=glass#forms-textarea', {
      waitUntil: 'domcontentloaded',
    });
    const canvas = page.locator('[data-neoverse-glass-renderer-canvas]');
    await expect(canvas).toBeVisible();
    await requireViewTransition(page, 'snapshot');

    const observed = await page.evaluate(
      () =>
        new Promise<{ during: Array<[string, string]>; after: string }>((resolve) => {
          const root = document.documentElement;
          const glass = document.querySelector<HTMLElement>('.ui-card, .material-role-panel');
          if (!glass) throw new Error('Expected a Glass panel on the page');
          const samples: Array<[string, string]> = [];
          const transition = document.startViewTransition(() => {
            root.setAttribute('data-neoverse-view-transitioning', '');
          });
          const record = () => {
            if (!root.hasAttribute('data-neoverse-view-transitioning')) return;
            const canvasEl = document.querySelector<HTMLElement>(
              '[data-neoverse-glass-renderer-canvas]',
            );
            if (canvasEl) {
              samples.push([
                getComputedStyle(canvasEl).display,
                getComputedStyle(glass).backdropFilter,
              ]);
            }
          };
          const observer = new MutationObserver(record);
          observer.observe(root, {
            attributes: true,
            attributeFilter: ['data-neoverse-view-transitioning'],
          });
          record();
          void transition.finished.then(() => {
            observer.disconnect();
            root.removeAttribute('data-neoverse-view-transitioning');
            requestAnimationFrame(() => {
              const canvasEl = document.querySelector<HTMLElement>(
                '[data-neoverse-glass-renderer-canvas]',
              );
              resolve({
                during: samples,
                after: canvasEl ? getComputedStyle(canvasEl).display : 'missing',
              });
            });
          });
        }),
    );

    expect(observed.during.length).toBeGreaterThan(0);
    for (const [canvasDisplay, filter] of observed.during) {
      expect(canvasDisplay).toBe('none');
      expect(filter).toContain('blur(');
    }
    expect(observed.after).toBe('block');
  });
});
