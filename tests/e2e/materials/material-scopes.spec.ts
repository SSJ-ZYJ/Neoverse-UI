import { expect, type Locator, type Page, test } from '@playwright/test';
import { measureContrast } from '../../support/contrast';
import { colorPixels, test as interactionTest, type Theme, themes } from '../../support/e2e';

const expected = { glass: /blur\(18px\)/, solid: 'none', frosted: /blur\(30px\)/ } as const;
const materials = ['glass', 'solid', 'frosted'] as const;

function setMaterial(target: Locator, material: string | null) {
  return target.evaluate((element, value) => {
    if (value === null) element.removeAttribute('data-neoverse-material');
    else element.setAttribute('data-neoverse-material', value);
  }, material);
}

async function openWithContrast(
  page: Page,
  theme: Theme,
  language: 'en' | 'zh',
  contrast: 'no-preference' | 'more',
) {
  // Firefox updates matchMedia on an open document but can leave its media rules stale.
  await page.emulateMedia({ contrast, reducedMotion: 'reduce' });
  await page.goto(`/frame?theme=${theme}&lang=${language}&contrast=${contrast}#materials-core`, {
    waitUntil: 'domcontentloaded',
  });
}

for (const [adapter, url] of [
  ['Vue', '/frame?theme=light&lang=en#materials'],
  ['React', '/react-fixture?theme=light&lang=en'],
] as const) {
  test(`${adapter} paints the closest valid scope for all material pairs`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    const card = page.locator('[data-contract-material="card"]');
    await card.evaluate((element) => {
      const outer = document.createElement('div');
      outer.id = 'material-outer';
      const inner = document.createElement('div');
      inner.id = 'material-inner';
      const invalid = document.createElement('div');
      invalid.setAttribute('data-neoverse-material', 'unknown');
      element.replaceWith(outer);
      outer.append(inner);
      inner.append(invalid);
      invalid.append(element);
    });
    const outer = page.locator('#material-outer');
    const inner = page.locator('#material-inner');
    for (const parent of materials) {
      await setMaterial(outer, parent);
      for (const child of materials) {
        await setMaterial(inner, child);
        await expect(card).toHaveCSS('backdrop-filter', expected[child]);
        if (child !== 'glass') {
          expect(
            await card.evaluate((element) => getComputedStyle(element, '::before').content),
          ).toBe('none');
        }
      }
      await setMaterial(inner, null);
      await expect(card).toHaveCSS('backdrop-filter', expected[parent]);
    }

    // Exercise each directional switch with a painted surface already on screen.
    const switches = ['glass', 'solid', 'glass', 'frosted', 'solid', 'frosted', 'glass'] as const;
    for (const material of switches) {
      await setMaterial(inner, material);
      await expect(card).toHaveCSS('backdrop-filter', expected[material]);
      await expect(card).toHaveAttribute('data-surface', 'auto');
    }
  });
}

test('Dock and Sidebar selections follow the closest material of the current link', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/react-fixture?lang=en&material=solid');
  for (const selector of ['[data-parity-dock]', '[data-react-adapter="UiSidebar"]']) {
    const host = page.locator(selector);
    const plate = host.locator('.ui-navigation-selection');
    const current = host.locator('a[aria-current]');
    const next = host.getByRole('link').nth(1);
    const scope = selector === '[data-parity-dock]' ? next : next.locator('..');
    await expect(plate).toBeVisible();
    const solid = await plate.evaluate((item) => getComputedStyle(item).backgroundColor);
    await setMaterial(current, 'glass');
    await expect(plate).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    await expect(current).toHaveCSS('backdrop-filter', 'none');
    await setMaterial(host, 'glass');
    await setMaterial(scope, 'frosted');
    await next.press('Enter');
    await expect(plate).toHaveCSS('backdrop-filter', 'none');
    await setMaterial(scope, 'solid');
    await expect(plate).toHaveCSS('background-color', solid);
    await setMaterial(scope, null);
    await expect(plate).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  }
});

interactionTest('dark Glass numbers preserve backdrop color and black levels', async ({ page }) => {
  await page.goto('/frame?theme=dark&material=glass&lang=en#forms-number-input');
  const selector = '#forms-number-input input[role="spinbutton"]';
  const input = page.locator(selector);
  await expect(input).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  const sampleOn = async (background: string) => {
    await input.evaluate((element, color) => {
      if (!element.parentElement) throw new Error('Missing number input backdrop');
      element.parentElement.style.background = color;
    }, background);
    const [sample] = await page.evaluate(measureContrast, [{ fill: selector }]);
    if (!sample) throw new Error('Missing number input contrast sample');
    return sample;
  };
  const black = await sampleOn('black');
  expect(black.ratio, 'black should not acquire a gray veil').toBeLessThan(1.15);
  const blue = await sampleOn('rgb(0 25 90)');
  const blueChannel = (color: string) => Number(color.match(/\d+(?=\)$)/)?.[0]);
  expect(blueChannel(blue.foreground) - blueChannel(black.foreground)).toBeGreaterThan(22);
});

for (const theme of themes) {
  interactionTest(
    `Solid and Frosted selection stays distinct and labels stay readable in ${theme}`,
    async ({ page }, testInfo) => {
      for (const contrast of ['no-preference', 'more'] as const) {
        await openWithContrast(page, theme, 'zh', contrast);
        for (const material of ['solid', 'frosted']) {
          const scene = `[data-core-material="${material}"]`;
          const tablist = `${scene} [role="tablist"]`;
          const segments = `${scene} [data-core-role="segmented"]`;
          const tabPlate = `${tablist} .ui-tabs__indicator[data-ready="true"]`;
          const segmentPlate = `${segments} .ui-segmented-control__slider[data-ready="true"]`;
          await expect(page.locator(tabPlate)).toBeVisible();
          await expect(page.locator(segmentPlate)).toBeVisible();

          const targets = [
            `${tablist} [aria-selected="false"]`,
            `${segments} [aria-checked="false"]`,
            { text: `${tablist} [aria-selected="true"]`, plate: tabPlate },
            { text: `${segments} [aria-checked="true"]`, plate: segmentPlate },
          ];
          const plates = [{ fill: tabPlate }, { fill: segmentPlate }];
          const samples = await page.evaluate(measureContrast, targets);
          expect(samples).toHaveLength(4);
          for (const sample of samples) {
            expect(sample.ratio, sample.selector).toBeGreaterThanOrEqual(4.5);
          }
          const fills = await page.evaluate(measureContrast, plates);
          expect(fills).toHaveLength(2);
          for (const fill of fills) {
            if (contrast === 'more') {
              expect(fill.ratio, fill.selector).toBeGreaterThanOrEqual(3);
            } else {
              expect(fill.ratio, fill.selector).toBeGreaterThan(1);
              expect(fill.ratio, fill.selector).toBeLessThan(3);
            }
          }
          if (contrast === 'more') continue;

          if (!testInfo.project.use.hasTouch) {
            await page.locator(segments).getByRole('radio', { checked: true }).hover();
            const hoverMetrics = await page
              .locator(segmentPlate)
              .evaluate((element, currentTheme) => {
                const canvas = document.createElement('canvas');
                canvas.width = 1;
                canvas.height = 1;
                const context = canvas.getContext('2d');
                if (!context) throw new Error('2D canvas unavailable');
                const host = element.closest('.ui-segmented-control');
                if (!host) throw new Error('Segmented control host missing');
                const base = getComputedStyle(element).backgroundColor;
                const wash = getComputedStyle(element, '::after').backgroundColor;
                const track = getComputedStyle(host).backgroundColor;
                const luminance = (color: string, overlay?: string) => {
                  context.clearRect(0, 0, 1, 1);
                  context.fillStyle = currentTheme === 'light' ? '#fbfdff' : '#19283b';
                  context.fillRect(0, 0, 1, 1);
                  context.fillStyle = color;
                  context.fillRect(0, 0, 1, 1);
                  if (overlay) {
                    context.fillStyle = overlay;
                    context.fillRect(0, 0, 1, 1);
                  }
                  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
                  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
                };
                return {
                  wash,
                  restingPlate: luminance(base),
                  hoveredPlate: luminance(base, wash),
                  trackTone: luminance(track),
                  afterInset: getComputedStyle(element, '::after').top,
                };
              }, theme);
            expect(hoverMetrics.wash, `${material} active hover wash`).not.toBe('rgba(0, 0, 0, 0)');
            expect(
              Math.abs(hoverMetrics.hoveredPlate - hoverMetrics.restingPlate),
              `${material} hovered thumb differs visibly from its resting fill`,
            ).toBeGreaterThanOrEqual(15);
            expect(
              Math.abs(hoverMetrics.hoveredPlate - hoverMetrics.trackTone),
              `${material} hovered thumb stays distinct from its track`,
            ).toBeGreaterThanOrEqual(8);
            expect(hoverMetrics.afterInset, `${material} wash covers border box`).toBe('-1px');
          }

          const tab = page.locator(tablist).getByRole('tab', { selected: true });
          await tab.press('ArrowRight');
          const activeTab = page.locator(tablist).getByRole('tab').last();
          await expect(activeTab).toBeFocused();
          await expect(activeTab).toHaveAttribute('aria-selected', 'true');
          await page.locator(segments).getByRole('radio', { checked: true }).press('ArrowRight');
          const activeSegment = page.locator(segments).getByRole('radio').last();
          await expect(activeSegment).toBeChecked();
          await expect(activeSegment).toBeFocused();
        }
      }
    },
  );

  test(`Solid and Frosted navigation selections stay matte, readable, and non-optical in ${theme}`, async ({
    page,
  }) => {
    for (const contrast of ['no-preference', 'more'] as const) {
      await openWithContrast(page, theme, 'en', contrast);
      for (const material of ['solid', 'frosted'] as const) {
        const dock = `[data-core-material="${material}"] [data-core-role="dock"]`;
        const activeSelector = `${dock} .ui-navigation-item--active`;
        const restSelector = `${dock} .ui-navigation-item:not(.ui-navigation-item--active)`;
        const plateSelector = `${dock} .ui-dock__selection`;
        const selection = page.locator(plateSelector);
        const active = page.locator(activeSelector);
        await expect(active).toBeVisible();
        await expect(selection).toBeVisible();
        if (contrast === 'no-preference') {
          await expect(selection).toHaveCSS('background-image', 'none');
          await expect(selection).toHaveCSS('box-shadow', 'none');
          await expect(selection).toHaveCSS('backdrop-filter', 'none');
          const fill = await selection.evaluate((item) => getComputedStyle(item).backgroundColor);
          const [pixel] = await colorPixels(page, [fill]);
          const alpha = (pixel?.[3] ?? 0) / 255;
          if (material === 'solid') {
            expect(alpha, 'solid plate stays opaque').toBe(1);
          } else {
            expect(alpha, 'frosted plate stays translucent').toBeGreaterThan(0.25);
            expect(alpha, 'frosted plate stays translucent').toBeLessThan(0.7);
          }
        }

        const samples = await page.evaluate(measureContrast, [
          { text: activeSelector, plate: plateSelector },
          restSelector,
        ]);
        expect(samples).toHaveLength(2);
        for (const sample of samples) {
          expect(sample.ratio, `${material} ${contrast} ${sample.selector}`).toBeGreaterThanOrEqual(
            4.5,
          );
        }
        const [plateFill] = await page.evaluate(measureContrast, [{ fill: plateSelector }]);
        expect(plateFill).toBeDefined();
        if (contrast === 'more') {
          expect(plateFill?.ratio, `${material} high-contrast plate`).toBeGreaterThanOrEqual(3);
        } else {
          expect(plateFill?.ratio, `${material} resting plate separation`).toBeGreaterThan(1);
        }
      }
      if (contrast === 'no-preference') {
        const glassSelection = page.locator(
          '[data-core-material="glass"] [data-core-role="dock"] .ui-dock__selection',
        );
        await expect(glassSelection).toHaveCSS('backdrop-filter', /blur\(12px\)/);
      }
    }
  });

  interactionTest(`Standard Tabs keep the shared Glass edge in ${theme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [url, outerScope, innerScope] of [
      [
        `/frame?theme=${theme}&lang=en#materials-foundation`,
        '[data-specimen-material-tabs="inherited"]',
        '[data-specimen-material-tabs="glass"]',
      ],
      [
        `/react-fixture?theme=${theme}&lang=en&material=solid`,
        '[data-tabs-sample="standard"]',
        '[data-tabs-local-material="glass"]',
      ],
    ] as const) {
      await page.goto(url);
      const picked = page.locator(outerScope).getByRole('tablist');
      const localGlass = page.locator(innerScope).getByRole('tablist');
      await localGlass.waitFor({ state: 'attached' });
      await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
      const solidSelection = picked.locator('.ui-tabs__indicator');
      const glassSelection = localGlass.locator('.ui-tabs__indicator');
      await expect(picked).toHaveCSS('backdrop-filter', 'none');
      await expect(solidSelection).toHaveCSS('backdrop-filter', 'none');
      await expect(solidSelection).not.toHaveCSS('border-bottom-left-radius', '0px');
      await expect(glassSelection).toHaveCSS(
        'border-bottom-left-radius',
        await solidSelection.evaluate(
          (element) => getComputedStyle(element).borderBottomLeftRadius,
        ),
      );
      await expect(glassSelection).toHaveCSS('backdrop-filter', /blur\(12px\)/);
      await expect(localGlass).toHaveCSS('backdrop-filter', /blur\(12px\)/);

      const edge = await localGlass.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          tier: style.getPropertyValue('--neoverse-glass-tier').trim(),
          border: style.getPropertyValue('--neoverse-material-border').trim(),
          glassBorder: style.getPropertyValue('--neoverse-material-glass-subtle-border').trim(),
          fieldDisplay: getComputedStyle(element, '::before').display,
        };
      });
      expect(edge.tier, `${innerScope} Glass tier`).toBe('subtle');
      expect(edge.border, `${innerScope} track border`).toBe(edge.glassBorder);
      expect(edge.fieldDisplay, `${innerScope} CSS edge ownership`).toBe('none');

      const first = picked.getByRole('tab').first();
      await first.press('ArrowRight');
      await expect(first).toHaveAttribute('aria-selected', 'false');
      await expect(picked.getByRole('tab', { selected: true })).toBeFocused();
    }
  });
}

test('Standard Tabs fall back to the CSS Glass edge without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind,
      ...arguments_
    ) {
      if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') {
        return null;
      }
      return Reflect.apply(getContext, this, [kind, ...arguments_]);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/frame?theme=light&lang=en#materials-foundation', {
    waitUntil: 'domcontentloaded',
  });
  const track = page.locator('[data-specimen-material-tabs="glass"] [role="tablist"]');
  await expect(track).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
  const edge = await track.evaluate((element) => {
    const field = getComputedStyle(element, '::before');
    return {
      display: field.display,
      filter: field.backdropFilter,
      mask: field.maskImage,
    };
  });
  expect(edge.display).toBe('block');
  expect(edge.filter).not.toBe('none');
  expect(edge.mask).not.toBe('none');
});

test('Frosted paint becomes genuinely opaque with reduced transparency or forced colors without resetting state', {
  tag: '@chromium-materials',
}, async ({ page }) => {
  await page.goto('/frame?theme=light&lang=en&material=frosted#forms');
  const panel = page.locator('#forms-textarea');
  const field = page.locator('#forms-notes');
  await field.fill('Keep my draft intact');
  await expect(panel).toHaveCSS('backdrop-filter', /blur\(30px\)/);
  await expect(field).toHaveCSS('backdrop-filter', 'none');

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  });
  await expect(panel).toHaveCSS('backdrop-filter', 'none');
  await expect(field).toHaveCSS('backdrop-filter', 'none');
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const alpha = (selector: string) => {
          const el = document.querySelector(selector);
          const ctx = new OffscreenCanvas(1, 1).getContext('2d');
          if (!el || !ctx) return 0;
          ctx.fillStyle = getComputedStyle(el).backgroundColor;
          ctx.fillRect(0, 0, 1, 1);
          return ctx.getImageData(0, 0, 1, 1).data[3] ?? 0;
        };
        return { panel: alpha('#forms-textarea'), field: alpha('#forms-notes') };
      }),
    )
    .toEqual({ panel: 255, field: 255 });
  await expect(page.locator('html')).toHaveAttribute('data-neoverse-material', 'frosted');
  await expect(field).toHaveValue('Keep my draft intact');

  await cdp.send('Emulation.setEmulatedMedia', { features: [] });
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(panel).toHaveCSS('backdrop-filter', 'none');
  await expect(field).toHaveCSS('backdrop-filter', 'none');
  await field.focus();
  await expect(field).toHaveCSS('outline-style', 'solid');
});

test('a Frosted preview initializes before either framework bundle runs', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.route('**/assets/*.js', (route) => route.abort());
  for (const path of ['/frame', '/react-fixture']) {
    await page.goto(`${path}?theme=light&lang=en&material=frosted`);
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-material', 'frosted');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  }
});

test('a Glass surface can borrow an ancestor across a Solid boundary without adding a second blur', async ({
  page,
}) => {
  await page.goto('/frame?theme=light&lang=en&material=solid#forms-textarea');
  await page.locator('#forms-notes').waitFor();
  await page.evaluate(() => {
    const region = document.createElement('section');
    region.setAttribute('data-neoverse-material', 'glass');
    region.innerHTML = `
      <div class="material-role-panel" id="material-plane">
        <span class="ui-skeleton" id="material-skeleton">Loading</span>
        <div data-neoverse-material="solid">
          <div class="material-glass-subtle" id="material-borrower" data-neoverse-glass-nesting="inherit">Label</div>
          <div class="material-glass-subtle" id="material-local">Independent label</div>
        </div>
      </div>`;
    document.body.append(region);
  });
  await expect(page.locator('#material-plane')).toHaveCSS('backdrop-filter', /blur\(18px\)/);
  await expect(page.locator('#material-skeleton')).toHaveCSS('backdrop-filter', 'none');
  await expect(page.locator('#material-skeleton')).not.toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  );
  await expect(page.locator('#material-borrower')).toHaveCSS('backdrop-filter', 'none');
  await expect(page.locator('#material-local')).toHaveCSS('backdrop-filter', /blur\(12px\)/);
});

for (const theme of themes) {
  test(`all seven Surface Roles, Frosted isolation, and contrast hold across three materials in ${theme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/frame?theme=${theme}&lang=en#materials`);

    const solidCol = page.locator('[data-foundation-column="solid"]');
    const frostedCol = page.locator('[data-foundation-column="frosted"]');
    const glassCol = page.locator('[data-foundation-column="glass"]');
    await frostedCol.waitFor({ state: 'visible' });

    // Solid stays fully opaque and never samples the backdrop on any role.
    for (const role of [
      'panel',
      'group',
      'control-primary',
      'control-secondary',
      'field',
      'table',
      'standalone-field',
      'standalone-group',
      'standalone-control',
      'overlay',
      'compact-overlay',
    ]) {
      await expect(solidCol.locator(`[data-foundation-role="${role}"]`)).toHaveCSS(
        'backdrop-filter',
        'none',
      );
    }

    // Frosted assigns role-specific blur & saturation across all seven roles without Glass optics.
    const frostedPanel = frostedCol.locator('[data-foundation-role="panel"]');
    const frostedTable = frostedCol.locator('[data-foundation-role="table"]');
    const frostedField = frostedCol.locator('[data-foundation-role="standalone-field"]');
    const frostedGroup = frostedCol.locator('[data-foundation-role="standalone-group"]');
    const frostedControl = frostedCol.locator('[data-foundation-role="standalone-control"]');
    const frostedOverlay = frostedCol.locator('[data-foundation-role="overlay"]');
    const frostedCompact = frostedCol.locator('[data-foundation-role="compact-overlay"]');
    const frostedGhost = frostedCol.locator('[data-foundation-role="control-ghost"]');
    const frostedBadge = frostedCol.locator('[data-foundation-role="badge"]');
    const frostedSkeleton = frostedCol.locator('[data-foundation-role="skeleton"]');

    await expect(frostedPanel).toHaveCSS('backdrop-filter', /blur\(30px\) saturate\(1\.1\)/);
    await expect(frostedGroup).toHaveCSS('backdrop-filter', /blur\(22px\) saturate\(1\.06\)/);
    await expect(frostedControl).toHaveCSS('backdrop-filter', /blur\(18px\) saturate\(1\.06\)/);
    await expect(frostedField).toHaveCSS('backdrop-filter', /blur\(16px\) saturate\(1\.06\)/);
    await expect(frostedTable).toHaveCSS('backdrop-filter', /blur\(26px\) saturate\(1\.1\)/);
    await expect(frostedTable.locator('td').first()).toHaveCSS('backdrop-filter', 'none');
    await expect(frostedOverlay).toHaveCSS('backdrop-filter', /blur\(36px\) saturate\(1\.14\)/);
    await expect(frostedCompact).toHaveCSS('backdrop-filter', /blur\(24px\) saturate\(1\.1\)/);
    await expect(frostedGhost).toHaveCSS('backdrop-filter', 'none');
    await expect(frostedGhost).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(frostedBadge).toHaveCSS('backdrop-filter', 'none');
    await expect(frostedSkeleton).toHaveCSS('backdrop-filter', 'none');

    for (const plate of [
      frostedPanel,
      frostedGroup,
      frostedControl,
      frostedOverlay,
      frostedCompact,
    ]) {
      await expect(plate).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    }
    for (const plate of [
      frostedField,
      solidCol.locator('[data-foundation-role="standalone-field"]'),
    ]) {
      await expect(plate).not.toHaveCSS('box-shadow', /inset/);
    }
    const panelFill = await frostedPanel.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    const [pixel] = await colorPixels(page, [panelFill]);
    const panelAlpha = (pixel?.[3] ?? 0) / 255;
    expect(panelAlpha).toBeGreaterThan(0.5);
    expect(panelAlpha).toBeLessThan(0.65);

    // Non-optical isolation: Frosted never owns a Glass tier or refraction mask.
    const frostedOptics = await frostedPanel.evaluate((element) => ({
      tier: getComputedStyle(element).getPropertyValue('--neoverse-glass-tier').trim(),
      beforeContent: getComputedStyle(element, '::before').content,
      afterMask: getComputedStyle(element, '::after').maskImage,
    }));
    expect(frostedOptics.tier).toBe('');
    expect(frostedOptics.beforeContent).toBe('none');
    expect(frostedOptics.afterMask).toBe('none');

    // Glass keeps Aurora Glass optical tiers intact.
    await expect(glassCol.locator('[data-foundation-role="panel"]')).toHaveCSS(
      'backdrop-filter',
      /blur\(18px\)/,
    );

    // Contrast checks across Solid and Frosted in both Light and Dark themes.
    const samples = await page.evaluate(measureContrast, [
      '[data-foundation-column="solid"] [data-foundation-role="control-primary"]',
      '[data-foundation-column="solid"] [data-foundation-role="control-secondary"]',
      '[data-foundation-column="solid"] [data-foundation-role="field"]',
      '[data-foundation-column="solid"] [data-foundation-role="table"] :is(th, td)',
      '[data-foundation-column="solid"] [data-foundation-role="badge"]',
      '[data-foundation-column="frosted"] [data-foundation-role="control-primary"]',
      '[data-foundation-column="frosted"] [data-foundation-role="control-secondary"]',
      '[data-foundation-column="frosted"] [data-foundation-role="field"]',
      '[data-foundation-column="frosted"] [data-foundation-role="table"] :is(th, td)',
      '[data-foundation-column="frosted"] [data-foundation-role="badge"]',
    ]);
    expect(samples.length).toBeGreaterThanOrEqual(10);
    for (const sample of samples) {
      expect(sample.ratio, `${theme} ${sample.selector} contrast`).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test('same-material nesting avoids Frosted double-blur, steps Solid panels, and isolates all 9 mixed pairs', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/frame?theme=light&lang=en#materials', {
    waitUntil: 'domcontentloaded',
  });

  // Frosted-in-Frosted: outer panel samples, inner descendants skip blur, floating overlay samples.
  const frostedNesting = page.locator('[data-same-nesting="frosted"]');
  await expect(frostedNesting.locator('[data-nesting-level="outer-panel"]')).toHaveCSS(
    'backdrop-filter',
    /blur\(30px\)/,
  );
  for (const inner of [
    'inner-panel',
    'inner-group',
    'inner-control',
    'inner-field',
    'inherit-surface',
  ]) {
    await expect(frostedNesting.locator(`[data-nesting-level="${inner}"]`)).toHaveCSS(
      'backdrop-filter',
      'none',
    );
  }
  await expect(frostedNesting.locator('[data-nesting-level="floating-overlay"]')).toHaveCSS(
    'backdrop-filter',
    /blur\(36px\)/,
  );

  // Solid-in-Solid: nested panel steps tonal fill from outer panel without blur.
  const solidNesting = page.locator('[data-same-nesting="solid"]');
  const solidFills = await solidNesting.evaluate((root) => {
    const outer = root.querySelector('[data-nesting-level="outer-panel"]');
    const inner = root.querySelector('[data-nesting-level="inner-panel"]');
    return {
      outer: outer ? getComputedStyle(outer).backgroundColor : '',
      inner: inner ? getComputedStyle(inner).backgroundColor : '',
    };
  });
  expect(solidFills.outer).not.toBe(solidFills.inner);

  // Full 3x3 mixed-material nesting matrix (all 9 parent x child pairs).
  for (const parent of materials) {
    for (const child of materials) {
      const card = page.locator(`[data-nesting-child="${parent}-${child}"]`);
      await expect(card).toHaveCSS('backdrop-filter', expected[child]);
    }
  }

  // Changing material must not shrink the rows inside the scrollport.
  const rowHeights = new Set<number>();
  for (const material of materials) {
    const scroller = page.locator(`[data-scroll-stage="${material}"]`);
    const [offset, ...heights] = await scroller.evaluate((el) => {
      el.scrollTop = 64;
      return [el.scrollTop, ...Array.from(el.children, (row) => row.clientHeight)];
    });
    expect(offset).toBeGreaterThan(0);
    for (const height of heights) rowHeights.add(height);
  }
  expect(rowHeights.size).toBe(1);
});

test('automatic Glass roles match explicit subtle controls and restore top-layer WebGL optics', {
  tag: '@chromium-materials',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/react-fixture?theme=dark&lang=en&material=glass&contract-fixtures=1', {
    waitUntil: 'domcontentloaded',
  });
  await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');

  const parity = await page.evaluate(() => {
    const host = document.createElement('div');
    host.id = 'glass-role-parity-probes';
    host.innerHTML = `
      <button id="probe-btn-auto" type="button" class="ui-button ui-button--md ui-button--secondary material-role-control" data-surface="auto">Auto</button>
      <button id="probe-btn-explicit" type="button" class="ui-button ui-button--md ui-button--secondary material-glass-subtle" data-surface="glass-subtle">Explicit</button>
      <div id="probe-overlay" class="ui-overlay-panel material-role-overlay" data-surface="auto">
        <button id="probe-btn-nested" type="button" class="ui-button ui-button--md ui-button--secondary material-role-control" data-surface="auto">Nested</button>
      </div>
      <div id="probe-css-card" class="ui-card material-role-panel" data-surface="auto" data-neoverse-glass-edge-pass="css" style="width:160px;height:64px;">Card</div>
      <div id="probe-css-seg" class="ui-segmented-control material-role-group" data-surface="auto" data-neoverse-glass-edge-pass="css" style="width:160px;height:36px;"></div>
      <div id="probe-popover" popover="manual" class="ui-overlay-panel material-role-overlay" data-surface="auto" style="inset:24px auto auto 24px;padding:12px;">
        <div id="probe-top-card" class="ui-card material-role-panel" data-surface="auto" style="width:160px;height:64px;">Card</div>
        <div id="probe-top-seg" class="ui-segmented-control material-role-group" data-surface="auto" style="width:160px;height:36px;"></div>
      </div>
    `;
    document.body.append(host);
    const popover = document.getElementById('probe-popover') as HTMLElement & {
      showPopover(): void;
      hidePopover(): void;
    };
    popover.showPopover();
    const read = (id: string) => {
      const element = document.getElementById(id);
      if (!element) throw new Error(`Missing ${id}`);
      const style = getComputedStyle(element);
      return {
        backgroundColor: style.backgroundColor,
        backdropFilter: style.backdropFilter,
        boxShadow: style.boxShadow,
        beforeDisplay: getComputedStyle(element, '::before').display,
      };
    };
    const result = {
      autoBtn: read('probe-btn-auto'),
      explicitBtn: read('probe-btn-explicit'),
      nestedBtn: read('probe-btn-nested'),
      cssCard: read('probe-css-card'),
      cssSeg: read('probe-css-seg'),
      topCard: read('probe-top-card'),
      topSeg: read('probe-top-seg'),
    };
    popover.hidePopover();
    host.remove();
    return result;
  });

  // Automatic dark Glass buttons must compose local button tint and subtle blur even inside elevated overlays.
  expect(parity.autoBtn.backgroundColor).toBe(parity.explicitBtn.backgroundColor);
  expect(parity.autoBtn.backdropFilter).toBe(parity.explicitBtn.backdropFilter);
  expect(parity.nestedBtn.backgroundColor).toBe(parity.explicitBtn.backgroundColor);
  expect(parity.nestedBtn.backdropFilter).toBe(parity.explicitBtn.backdropFilter);
  expect(parity.nestedBtn.backdropFilter).toMatch(/blur\(6px\)/);

  // Top-layer Glass descendants restore CSS edge refraction and ambient bloom where the document WebGL canvas cannot paint.
  expect(parity.topCard.beforeDisplay).toBe('block');
  expect(parity.topSeg.beforeDisplay).toBe('block');
  expect(parity.topCard.boxShadow).toBe(parity.cssCard.boxShadow);
  expect(parity.topSeg.boxShadow).toBe(parity.cssSeg.boxShadow);
});
