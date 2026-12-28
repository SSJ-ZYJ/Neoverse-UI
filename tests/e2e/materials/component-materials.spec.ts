import { measureContrast } from '../../support/contrast';
import { canHover, colorPixels, expect, test, themes } from '../../support/e2e';

const materials = ['solid', 'frosted', 'glass'] as const;

test.describe('component material integration', () => {
  test('dark Glass fields, selections, and reading surfaces stay translucent', async ({ page }) => {
    await page.goto('/react-fixture?theme=dark&material=glass&lang=en&contract-fixtures=1');
    for (const [selector, alpha] of [
      ['[data-react-adapter="UiInput"]', 0.13],
      ['[data-react-adapter="UiSelect"]', 0.13],
      ['[data-react-adapter="UiOTPInput"] .ui-otp__input', 0.13],
      ['[data-react-adapter="UiDisclosure"]', 0.15],
      ['[data-react-adapter="UiSegmentedControl"] .ui-segmented-control__slider', 0.28],
      ['[data-react-adapter="UiTabs"] .ui-tabs__indicator', 0.28],
      ['[data-react-adapter="UiPagination"] .ui-pagination__indicator', 0.28],
      [
        '[data-parity-dock] .ui-control-surface__indicator[data-ready="true"] .ui-dock__selection',
        0.28,
      ],
    ] as const) {
      const plate = page.locator(selector).first();
      await expect(plate).toHaveCSS('backdrop-filter', /blur\(12px\)/);
      const fill = await plate.evaluate((element) => getComputedStyle(element).backgroundColor);
      const [pixel] = await colorPixels(page, [fill]);
      expect(Number(pixel?.[3]) / 255, selector).toBeCloseTo(alpha, 2);
    }
  });

  for (const [framework, url, selector] of [
    [
      'Vue',
      '/frame?theme=light&material=glass&lang=en#status-feedback',
      '#status-feedback [role="tooltip"]',
    ],
    [
      'React',
      '/react-fixture?theme=light&material=glass&lang=en&contract-fixtures=1',
      '[data-react-adapter="UiTooltipSurface"]',
    ],
  ] as const) {
    test(`${framework}: tooltip text is clear as soon as the surface appears`, async ({ page }) => {
      // Hold any mounted CSS animation at its first frame before the stylesheet can play it.
      await page.addInitScript(() => {
        const firstFrame = new CSSStyleSheet();
        firstFrame.replaceSync(
          '[data-neoverse-tooltip-surface], [data-neoverse-tooltip-surface] * { animation-play-state: paused; }',
        );
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, firstFrame];
      });
      const tooltip = page.locator(selector).first();
      for (const reducedMotion of ['no-preference', 'reduce'] as const) {
        await page.emulateMedia({ reducedMotion });
        if (reducedMotion === 'reduce') await page.reload();
        else await page.goto(url);
        await tooltip.waitFor({ state: 'attached' });
        await expect(tooltip).not.toBeEmpty();
        const paint = await tooltip.evaluate((element) => {
          const root = getComputedStyle(element);
          const plate = getComputedStyle(element, '::before');
          const content = [element, ...element.querySelectorAll('*')].map((node) => {
            const { opacity, filter } = getComputedStyle(node);
            return { opacity, filter };
          });
          return {
            content,
            backdrop: plate.backdropFilter === 'none' ? root.backdropFilter : plate.backdropFilter,
          };
        });
        for (const style of paint.content) {
          expect(style, reducedMotion).toEqual({ opacity: '1', filter: 'none' });
        }
        expect(paint.backdrop, reducedMotion).toContain('blur(12px)');
      }
    });
  }

  for (const theme of themes) {
    test(`disabled filled buttons stay legible in Solid and Frosted (${theme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/react-fixture?theme=${theme}&lang=en`, {
        waitUntil: 'domcontentloaded',
      });
      await page.evaluate(() => {
        const variants = ['primary', 'danger', 'success', 'warning', 'accent'];
        for (const material of ['solid', 'frosted']) {
          const scope = document.createElement('div');
          scope.id = `disabled-buttons-${material}`;
          scope.dataset.neoverseMaterial = material;
          scope.style.cssText = 'display:flex;gap:8px;padding:12px;';
          for (const variant of variants) {
            const button = document.createElement('button');
            button.type = 'button';
            button.disabled = true;
            button.className = `ui-button ui-button--md ui-button--${variant} material-role-control`;
            button.dataset.surface = 'auto';
            button.dataset.disabledVariant = variant;
            button.innerHTML = `<span class="ui-button__content">${variant}</span>`;
            scope.append(button);
          }
          document.body.append(scope);
        }
      });

      for (const material of ['solid', 'frosted'] as const) {
        const selectors = ['primary', 'danger', 'success', 'warning', 'accent'].map(
          (variant) => `#disabled-buttons-${material} [data-disabled-variant="${variant}"]`,
        );
        const samples = await page.evaluate(measureContrast, selectors);
        expect(samples).toHaveLength(5);
        for (const sample of samples) {
          expect(
            sample.ratio,
            `${theme} ${material} disabled button ${sample.selector}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    test(`tooltip pointer, avatar plate, table striping, status plates and terminal adapt across materials (${theme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/react-fixture?theme=${theme}&lang=en&contract-fixtures=1`, {
        waitUntil: 'domcontentloaded',
      });

      const root = page.locator('html');
      const tooltip = page.locator('[data-react-adapter="UiTooltipSurface"]');
      const avatar = page.locator('[data-react-adapter="UiAvatar"]');
      const badge = page.locator('[data-react-adapter="UiBadge"]');
      const notice = page.locator('[data-react-adapter="UiNotice"]');
      const terminal = page.locator('[data-react-adapter="UiTerminalSurface"]');

      for (const material of ['solid', 'frosted'] as const) {
        await root.evaluate((element, next) => {
          element.setAttribute('data-neoverse-material', next);
        }, material);

        // Tooltip pointer resolves a valid bottom offset (no IACVT fallback to auto)
        // and matches the tooltip plate fill.
        const tooltipMetrics = await tooltip.evaluate((element) => {
          const body = getComputedStyle(element);
          const arrow = getComputedStyle(element, '::after');
          return {
            bodyFill: body.backgroundColor,
            bodyBorder: body.borderTopColor,
            bodyBackdrop: body.backdropFilter,
            arrowFill: arrow.backgroundColor,
            arrowBottom: arrow.bottom,
            arrowHeight: Number.parseFloat(arrow.height),
          };
        });
        expect(tooltipMetrics.arrowHeight).toBeGreaterThan(0);
        expect(tooltipMetrics.arrowBottom).not.toBe('auto');
        expect(tooltipMetrics.arrowFill).toBe(tooltipMetrics.bodyFill);
        if (material === 'solid') {
          expect(tooltipMetrics.bodyBackdrop).toBe('none');
        } else {
          expect(tooltipMetrics.bodyBackdrop).toMatch(/blur\(24px\)/);
          expect(tooltipMetrics.bodyBorder).toBe('rgba(0, 0, 0, 0)');
        }

        // Avatar clears Glass gradient background-image in Solid and Frosted.
        await expect(avatar).toHaveCSS('background-image', 'none');
        if (material === 'solid') {
          await expect(avatar).toHaveCSS('backdrop-filter', 'none');
        } else {
          await expect(avatar).toHaveCSS('backdrop-filter', /blur\(22px\)/);
        }

        // Badge never samples backdrop; standalone Notice samples in Frosted and stays opaque in Solid.
        await expect(badge).toHaveCSS('backdrop-filter', 'none');
        if (material === 'solid') {
          await expect(notice).toHaveCSS('backdrop-filter', 'none');
        } else {
          await expect(notice).toHaveCSS('backdrop-filter', /blur\(18px\)/);
        }
        const statusSamples = await page.evaluate(measureContrast, [
          '[data-react-adapter="UiBadge"]',
          '[data-react-adapter="UiNotice"]',
        ]);
        for (const sample of statusSamples) {
          expect(sample.ratio, `${theme} ${material} ${sample.selector}`).toBeGreaterThanOrEqual(
            4.5,
          );
        }

        // Terminal follows Solid/Frosted panel backdrop ownership.
        if (material === 'solid') {
          await expect(terminal).toHaveCSS('backdrop-filter', 'none');
        } else {
          await expect(terminal).toHaveCSS('backdrop-filter', /blur\(30px\)/);
        }
      }
    });
  }

  test('explicit surface="frosted" works across segmented controls, docks and terminals inside a Solid scope', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/react-fixture?theme=light&lang=en&material=solid&contract-fixtures=1', {
      waitUntil: 'domcontentloaded',
    });

    await page.evaluate(() => {
      const host = document.createElement('div');
      host.id = 'explicit-frosted-probes';
      host.innerHTML = `
        <div id="probe-dock" class="ui-control-surface ui-dock material-role-panel material-frosted" data-surface="frosted">
          <span class="ui-control-surface__group ui-control-surface__group--trailing">Actions</span>
        </div>
        <div id="probe-segmented" class="ui-segmented-control material-role-group material-frosted" data-surface="frosted">
          <span class="ui-segmented-control__slider"></span>
        </div>
        <div id="probe-terminal" class="ui-terminal-surface material-role-panel material-frosted" data-surface="frosted">
          <header class="ui-terminal-surface__header">Terminal</header>
        </div>
      `;
      document.body.append(host);
    });

    await expect(page.locator('#probe-dock')).toHaveCSS('backdrop-filter', /blur\(30px\)/);
    await expect(page.locator('#probe-segmented')).toHaveCSS('backdrop-filter', /blur\(22px\)/);
    await expect(page.locator('#probe-terminal')).toHaveCSS('backdrop-filter', /blur\(30px\)/);
    for (const id of ['#probe-dock', '#probe-segmented', '#probe-terminal']) {
      expect(
        await page.locator(id).evaluate((el) => getComputedStyle(el, '::before').content),
      ).toBe('none');
    }
  });

  for (const theme of themes) {
    test(`Glass headers cover rows only when pinned (${theme})`, async ({ page }) => {
      await page.goto(`/frame?theme=${theme}&material=glass#data-display-data-table`);
      const table = page.locator('#data-display-data-table table');
      const header = table.getByRole('columnheader').nth(1);
      const band = table.locator('thead tr');
      await expect(table).toHaveCSS('backdrop-filter', /blur\(12px\)/);
      await expect(header).toHaveCSS('backdrop-filter', 'none');
      await expect(header).toHaveCSS('background-color', /^(rgba\(.+, 0\.|color\(.+ \/ 0\.)/);
      if (await page.evaluate(() => CSS.supports('container-type: scroll-state'))) {
        await expect(band).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      }
      await table.locator('..').evaluate((port) => {
        port.style.maxHeight = '110px';
        port.scrollTop = port.scrollHeight;
      });
      await expect(band).toHaveCSS('background-color', /^rgb\(/);
    });

    test(`Prose keeps quotes distinct and keyboard labels consistent across materials (${theme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/frame?theme=${theme}&lang=en#foundation-prose`, {
        waitUntil: 'domcontentloaded',
      });
      const prose = page.locator('[data-foundation-prose]');
      const quote = prose.locator(':scope > blockquote');
      const nestedQuote = quote.locator('blockquote');
      const codeBlock = prose.locator('pre');
      const table = prose.getByRole('table');
      const disclosure = prose.locator('details');

      await prose.evaluate(
        (element, backdrop) => {
          element.style.backgroundColor = backdrop;
        },
        theme === 'light' ? '#fff' : '#09121f',
      );
      await prose.locator('summary').press('Enter');
      await expect(prose.locator('kbd').first()).toBeVisible();
      await expect(prose.locator('p code')).toHaveText(['CHANGELOG.md', 'release.png']);

      for (const material of materials) {
        await prose.evaluate((element, next) => {
          element.setAttribute('data-neoverse-material', next);
        }, material);

        await expect(disclosure.locator('summary')).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)',
        );
        await expect(quote).toHaveCSS('font-size', '16px');
        await expect(nestedQuote).toHaveCSS('border-inline-start-width', '0px');
        await expect(nestedQuote).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(nestedQuote).toHaveCSS('box-shadow', 'none');
        await expect(nestedQuote).toHaveCSS('backdrop-filter', 'none');
        const quoteRails = await page.evaluate(() => {
          const outer = document.querySelector('[data-foundation-prose] > blockquote');
          const inner = document.querySelector('[data-foundation-prose] blockquote blockquote');
          const readRail = (element: Element | null) => {
            if (element === null) return null;
            const style = getComputedStyle(element, '::before');
            return {
              content: style.content,
              width: style.width,
              radius: style.borderTopLeftRadius,
              background: style.backgroundColor,
            };
          };
          return { outer: readRail(outer), inner: readRail(inner) };
        });
        expect(quoteRails.outer).not.toBeNull();
        expect(quoteRails.outer?.content).toBe('""');
        expect(quoteRails.outer?.width).toBe('3px');
        expect(quoteRails.outer?.radius).toBe('9999px');
        expect(quoteRails.outer?.background).not.toBe('rgba(0, 0, 0, 0)');
        expect(quoteRails.inner).not.toBeNull();
        expect(quoteRails.inner?.content).toBe('""');
        expect(quoteRails.inner?.width).toBe('2px');
        expect(quoteRails.inner?.radius).toBe('9999px');
        expect(quoteRails.inner?.background).not.toBe('rgba(0, 0, 0, 0)');
        expect(
          await codeBlock.evaluate((element) => getComputedStyle(element, '::before').content),
        ).toBe('none');
        const contrasts = await page.evaluate(measureContrast, [
          '[data-foundation-prose] > blockquote',
          '[data-foundation-prose] blockquote blockquote',
        ]);
        expect(contrasts).toHaveLength(2);
        for (const { ratio } of contrasts) expect(ratio).toBeGreaterThanOrEqual(4.5);

        const inlineStyles = await prose.locator('li code, p code, kbd').evaluateAll((elements) =>
          elements.map((element) => {
            const style = getComputedStyle(element);
            return {
              fill: style.backgroundColor,
              shadow: style.boxShadow,
              font: style.fontFamily,
              radius: style.borderTopLeftRadius,
              padding: style.padding,
            };
          }),
        );
        for (const style of inlineStyles.slice(1)) expect(style).toEqual(inlineStyles[0]);
        await expect(codeBlock.locator('code')).toHaveCSS('box-shadow', 'none');

        if (material === 'solid') {
          await expect(quote).toHaveCSS('border-inline-start-width', '0px');
          await expect(quote).toHaveCSS('backdrop-filter', 'none');
          await expect(codeBlock).toHaveCSS('backdrop-filter', 'none');
          await expect(table).toHaveCSS('backdrop-filter', 'none');
          for (const surface of [quote, codeBlock]) {
            await expect(surface).toHaveCSS('--neoverse-glass-tier', '');
          }
        } else if (material === 'frosted') {
          await expect(quote).toHaveCSS('border-inline-start-width', '0px');
          await expect(quote).toHaveCSS('backdrop-filter', /blur\(16px\)/);
          await expect(codeBlock).toHaveCSS('backdrop-filter', /blur\(16px\)/);
          await expect(table).toHaveCSS('backdrop-filter', /blur\(26px\)/);
          for (const surface of [quote, codeBlock]) {
            await expect(surface).toHaveCSS('--neoverse-glass-tier', '');
          }
        } else {
          await expect(quote).toHaveCSS('border-inline-start-width', '0px');
          await expect(nestedQuote).toHaveCSS('--neoverse-glass-tier', '');
          const fill = await quote.evaluate((element) => getComputedStyle(element).backgroundColor);
          await expect(codeBlock).toHaveCSS('background-color', fill);
          for (const surface of [quote, codeBlock, disclosure]) {
            await expect(surface).toHaveCSS('backdrop-filter', /blur\(12px\)/);
            await expect(surface).toHaveCSS('--neoverse-glass-tier', 'subtle');
          }
          const tableCell = table.getByRole('cell').first();
          if (theme === 'light') {
            await expect(tableCell).toHaveCSS('background-color', fill);
            await expect(disclosure).toHaveCSS('background-color', fill);
          } else {
            const [plate] = await page.evaluate(measureContrast, [
              { fill: '[data-foundation-prose] details' },
            ]);
            expect(plate?.ratio).toBeGreaterThanOrEqual(1.2);
            const cellFill = await tableCell.evaluate(
              (node) => getComputedStyle(node).backgroundColor,
            );
            const lift = await prose.evaluate(
              (element, [reading, cell]) => {
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 1;
                const context = canvas.getContext('2d');
                if (!context) throw new Error('A 2D canvas context is required');
                const backdrop = getComputedStyle(element).backgroundColor;
                const brightness = (fill: string) => {
                  context.fillStyle = backdrop;
                  context.fillRect(0, 0, 1, 1);
                  context.fillStyle = fill;
                  context.fillRect(0, 0, 1, 1);
                  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
                  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
                };
                const brightnessLift = brightness(reading) - brightness(cell);
                context.clearRect(0, 0, 1, 1);
                context.fillStyle = reading;
                context.fillRect(0, 0, 1, 1);
                const alpha = (context.getImageData(0, 0, 1, 1).data[3] ?? 0) / 255;
                return { brightnessLift, alpha };
              },
              [fill, cellFill] as const,
            );
            // Keep the reading tint lighter without raising the shared Glass tier opacity.
            expect(lift.alpha).toBeCloseTo(0.15, 2);
            expect(lift.brightnessLift).toBeGreaterThan(0);
          }
          await expect(table).toHaveCSS('backdrop-filter', /blur\(12px\)/);
        }
      }
    });
  }

  test('Glass prose quotes and code keep their elevation without duplicating the optical edge', {
    tag: ['@chromium-materials', '@desktop-baseline'],
  }, async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en&material=glass#foundation-prose');
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    const article = page.locator('[data-foundation-prose]');
    for (const selector of [':scope > blockquote', 'pre']) {
      const surface = article.locator(selector);
      const rendererShadow = await surface.evaluate(
        (element) => getComputedStyle(element).boxShadow,
      );
      expect(rendererShadow).not.toBe('none');
      expect(rendererShadow).not.toContain('inset');
      await surface.evaluate((element) =>
        element.setAttribute('data-neoverse-glass-edge-pass', 'css'),
      );
      await expect(surface).not.toHaveCSS('box-shadow', rendererShadow);
      await expect(surface).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    }
  });

  for (const theme of themes) {
    test(
      `Glass disclosure highlights only its chevron on hover (${theme})`,
      {
        tag: '@chromium-materials',
      },
      async ({ page }, testInfo) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(`/frame?theme=${theme}&lang=en&material=glass#foundation-prose`);
        await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
        const disclosure = page.locator('[data-foundation-prose] details');
        for (const surface of [disclosure, page.locator('[data-foundation-prose] table').first()]) {
          await expect(surface).toHaveCSS('--neoverse-glass-tier', 'subtle');
        }
        await expect(disclosure).not.toHaveJSProperty('open', true);
        await expect(disclosure).toHaveCSS('backdrop-filter', /blur\(12px\)/);
        const shadow = await disclosure.evaluate((element) => getComputedStyle(element).boxShadow);
        expect(shadow).not.toBe('none');
        expect(shadow).not.toContain('inset');
        const summary = disclosure.locator('summary');
        const readChevron = () =>
          summary.evaluate((element) => getComputedStyle(element, '::after').color);
        const readFill = () =>
          disclosure.evaluate((element) => {
            const style = getComputedStyle(element);
            return [style.backgroundColor, style.backgroundImage];
          });
        const closedFill = await readFill();
        if (!testInfo.project.use.hasTouch) {
          const restingChevron = await readChevron();
          await summary.hover();
          await expect.poll(readChevron).not.toBe(restingChevron);
          expect(await readFill()).toEqual(closedFill);
          await expect(summary).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
          await expect(disclosure).toHaveCSS('box-shadow', shadow);
        }

        await summary.press('Enter');
        await expect(disclosure).toHaveJSProperty('open', true);
        await expect(disclosure).toHaveCSS('box-shadow', shadow);
        await expect(disclosure).toHaveCSS('backdrop-filter', /blur\(12px\)/);
        if (!testInfo.project.use.hasTouch) {
          const openFill = await readFill();
          await disclosure.locator('h4').hover();
          const restingChevron = await readChevron();
          await summary.hover();
          // The open indicator owns the chevron color; hovering an open
          // disclosure must still leave the fill and shadow untouched.
          await expect.poll(readChevron).toBe(restingChevron);
          expect(await readFill()).toEqual(openFill);
          await expect(disclosure).toHaveCSS('box-shadow', shadow);
        }

        await disclosure.evaluate((element) =>
          element.setAttribute('data-neoverse-glass-edge-pass', 'css'),
        );
        await expect(disclosure).toHaveCSS('box-shadow', /inset/);
        await expect(disclosure).toHaveCSS('backdrop-filter', /blur\(12px\)/);
      },
    );

    test(`focused Glass fields keep their hover fill when the pointer leaves (${theme})`, async ({
      page,
    }) => {
      test.skip(!(await canHover(page)), 'This scenario uses a mouse and hover.');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/react-fixture?theme=${theme}&lang=en&material=glass`);
      for (const adapter of ['UiInput', 'UiTextarea', 'UiSelect']) {
        const field = page.locator(`[data-react-adapter="${adapter}"]`);
        await page.mouse.move(0, 0);
        const rest = await field.evaluate((element) => {
          const style = getComputedStyle(element);
          return { color: style.backgroundColor, image: style.backgroundImage };
        });
        await field.hover();
        await expect(field).not.toHaveCSS('box-shadow', /inset/);
        await expect(field).toHaveCSS('background-image', rest.image);
        await expect(field).not.toHaveCSS('background-color', rest.color);
        const hoverColor = await field.evaluate(
          (element) => getComputedStyle(element).backgroundColor,
        );

        await page.mouse.down();
        try {
          await expect(field).toHaveCSS('background-image', rest.image);
          await expect(field).toHaveCSS('background-color', hoverColor);
        } finally {
          await page.mouse.up();
        }
        await expect(field).toHaveCSS('background-image', rest.image);
        await page.mouse.move(0, 0);
        if (adapter === 'UiSelect') {
          // Opening Select can transfer focus to its options.
          await expect(field).toHaveAttribute('aria-expanded', 'true');
          await expect(page.getByRole('listbox')).toBeVisible();
        } else {
          await expect(field).toBeFocused();
          await expect(field).not.toHaveCSS('box-shadow', /inset/);
          await expect(field).toHaveCSS('background-color', hoverColor);
          await field.blur();
          await expect(field).toHaveCSS('background-color', rest.color);
        }
        await expect(field).toHaveCSS('background-image', rest.image);
      }
    });
  }

  test(
    'Glass prose tables keep one lower rim with or without WebGL',
    {
      tag: '@chromium-materials',
    },
    async ({ page }, testInfo) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/frame?theme=light&lang=en&material=glass#foundation-prose', {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
      const table = page.locator('[data-foundation-prose]').getByRole('table');
      const lastCell = table.getByRole('cell').last();
      const rendererShadow = await table.evaluate((element) => getComputedStyle(element).boxShadow);
      expect(rendererShadow).not.toContain('inset');
      await expect(lastCell).toHaveCSS('box-shadow', 'none');
      if (!testInfo.project.use.hasTouch) {
        await lastCell.hover();
        await expect(lastCell).toHaveCSS('box-shadow', 'none');
        await page.mouse.move(0, 0);
      }
      await expect(table).toHaveCSS('backdrop-filter', /blur\(12px\)/);
      await expect(lastCell).toHaveCSS('backdrop-filter', 'none');
      await table.evaluate((element) =>
        element.setAttribute('data-neoverse-glass-edge-pass', 'css'),
      );
      await expect(table).toHaveCSS('box-shadow', /inset/);
      await expect(lastCell).toHaveCSS('box-shadow', 'none');
      const cssShadow = await table.evaluate((element) => getComputedStyle(element).boxShadow);
      await expect(table).toHaveCSS('backdrop-filter', /blur\(12px\)/);

      await table.evaluate((element) => {
        element.removeAttribute('data-neoverse-glass-edge-pass');
        const popover = document.createElement('div');
        popover.popover = 'manual';
        element.before(popover);
        popover.append(element);
        popover.showPopover();
      });
      await expect(table).toHaveCSS('box-shadow', cssShadow);
      await expect(lastCell).toHaveCSS('box-shadow', 'none');
      await expect(table).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    },
  );

  test('Frosted and Solid dialogs bridge ancestor scope immediately on open in Vue and React', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/react-fixture?theme=dark&lang=en&contract-fixtures=1', {
      waitUntil: 'domcontentloaded',
    });

    const source = page.locator('[data-react-adapter="UiDialog"]');
    await expect(source).toBeVisible();
    await source.evaluate((el) => el.setAttribute('data-neoverse-material', 'frosted'));
    await source.locator('[data-dialog-open]').click();

    const dialog = page.locator('dialog.ui-dialog[open]');
    await expect(dialog.locator('..')).toHaveAttribute('data-neoverse-material', 'frosted');
    await expect(dialog).toHaveCSS('backdrop-filter', /blur\(36px\)/);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('Pure Frosted and Solid pages keep zero Aurora Glass renderer canvases', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    for (const material of ['solid', 'frosted'] as const) {
      await page.goto(`/frame?theme=light&lang=en&fps=0&material=${material}#forms-textarea`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.locator('html')).toHaveAttribute('data-neoverse-material', material);
      await expect(page.locator('[data-neoverse-glass-renderer-canvas]')).toHaveCount(0);
    }
  });

  for (const theme of themes) {
    test(`Solid and Frosted composite fields, input groups, and hoverable tables keep non-transparent hover washes (${theme})`, async ({
      page,
    }) => {
      test.skip(!(await canHover(page)), 'This scenario uses a mouse and hover.');
      await page.emulateMedia({ reducedMotion: 'reduce' });

      const fieldProbes = [
        { hash: 'forms-otp-input', selector: '.ui-otp__input', focusFirst: true },
        { hash: 'forms-number-input', selector: '.ui-input-number .ui-input', focusFirst: false },
        { hash: 'forms-combobox', selector: '.ui-combobox__input', focusFirst: false },
        { hash: 'forms-date-picker', selector: '.ui-date-picker__field', focusFirst: false },
        { hash: 'forms-multiselect', selector: '.ui-multiselect__field', focusFirst: false },
      ] as const;

      for (const material of ['solid', 'frosted'] as const) {
        for (const probe of fieldProbes) {
          await page.goto(
            `/frame?theme=${theme}&lang=en&fps=0&material=${material}#${probe.hash}`,
            {
              waitUntil: 'domcontentloaded',
            },
          );
          const field = page.locator(probe.selector).first();
          await expect(field).toBeVisible();
          await expect(field).toHaveClass(/material-role-field/);
          await page.mouse.move(4, 4);
          const restBg = await field.evaluate((el) => getComputedStyle(el).backgroundColor);
          expect(restBg, `${theme} ${material} ${probe.hash} rest`).not.toBe('rgba(0, 0, 0, 0)');

          if (probe.focusFirst) await field.click();
          await field.hover();
          await expect(field).toHaveCSS('background-color', restBg);
          await expect(field).toHaveCSS('background-image', /linear-gradient\(/);
        }

        await page.goto(`/frame?theme=${theme}&lang=en&material=${material}#forms-file-upload`);
        const dropzone = page.locator('.ui-file-upload__dropzone').first();
        await expect(dropzone).toBeVisible();
        const fill = await dropzone.evaluate((node) => getComputedStyle(node).backgroundColor);
        await dropzone.hover();
        await expect(dropzone).toHaveCSS('background-color', fill);
        await expect(dropzone).toHaveCSS('background-image', /linear-gradient\(/);
        await page.mouse.move(0, 0);
        await expect(dropzone).toHaveCSS('background-image', 'none');

        await page.goto(
          `/frame?theme=${theme}&lang=en&fps=0&material=${material}#forms-input-group`,
          {
            waitUntil: 'domcontentloaded',
          },
        );
        const group = page.locator('.ui-input-group').first();
        const innerInput = group.locator('.ui-input').first();
        await expect(group).toBeVisible();
        await page.mouse.move(4, 4);
        const groupRestBg = await group.evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(groupRestBg).not.toBe('rgba(0, 0, 0, 0)');
        await innerInput.hover();
        await expect(group).toHaveCSS('background-color', groupRestBg);
        await expect(group).toHaveCSS('background-image', /linear-gradient\(/);
        await expect(innerInput).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(innerInput).toHaveCSS('background-image', 'none');
      }

      // Frosted hoverable table row keeps its frosted fill and layers a hover wash instead of turning transparent.
      await page.goto(`/frame?theme=${theme}&lang=en&fps=0&material=frosted#foundation-prose`, {
        waitUntil: 'domcontentloaded',
      });
      const cell = page.locator(
        '[data-foundation-prose] table tbody tr:first-child td:first-child',
      );
      await expect(cell).toBeVisible();
      await page.mouse.move(4, 4);
      const cellRestBg = await cell.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(cellRestBg).not.toBe('rgba(0, 0, 0, 0)');
      await cell.hover();
      await expect(cell).toHaveCSS('background-color', cellRestBg);
      await expect(cell).toHaveCSS('background-image', /linear-gradient\(/);
    });
  }
});
