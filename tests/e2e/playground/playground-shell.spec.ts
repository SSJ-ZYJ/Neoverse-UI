import { expect, type Page, test } from '@playwright/test';
import { chooseOption, compactToolbar, showInspector } from '../../support/playground';

test.describe('playground shell navigation and links', () => {
  test('the Explorer and Inspector soften their top and bottom as content scrolls', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.setViewportSize({ width: mobile ? 390 : 1440, height: 440 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const theme = mobile ? 'dark' : 'light';
    await page.goto(`/?theme=${theme}&lang=en&material=glass#forms-input`);
    await expect(page.locator('[data-design-lab-workspace]')).toHaveCSS('scrollbar-width', 'none');

    for (const name of ['navigation', 'inspector'] as const) {
      if (mobile) {
        const trigger =
          name === 'navigation'
            ? 'data-playground-nav-trigger'
            : 'data-playground-inspector-trigger';
        await page.locator(`[${trigger}]`).click();
      }
      const pane = page.locator(`#design-lab-${name}`);
      const scroll = pane.locator('.ui-scroll-top');
      const heading = pane.getByRole('heading', { level: 2 }).first();
      const header = pane.locator('.playground-shell__panel-header');
      const body = pane.locator('.playground-shell__panel-body');
      await expect(heading).toBeVisible();
      await expect(body).toHaveCSS('scrollbar-width', 'none');
      const initialTop = await heading.evaluate((element) => element.getBoundingClientRect().top);
      await expect(body).toHaveCSS('mask-image', /linear-gradient/);
      // The Glass frame must not turn the bottom fade into a shadow behind the header.
      const bottomInset = await body.evaluate(
        (element) => getComputedStyle(element).marginBlockEnd,
      );
      await expect
        .poll(() =>
          scroll.evaluate((element) => {
            const fade = getComputedStyle(element, '::after');
            return {
              blur: fade.backdropFilter,
              bottom: fade.insetBlockEnd,
              shadow: fade.boxShadow,
            };
          }),
        )
        .toEqual({ blur: expect.stringMatching(/blur\(/), bottom: bottomInset, shadow: 'none' });
      await body.evaluate((element) => element.scrollTo(0, 100));
      await expect(body).toHaveCSS('mask-image', /linear-gradient/);
      await expect
        .poll(() =>
          header.evaluate((element) => {
            const effect = getComputedStyle(element, '::after');
            const overlap =
              element.getBoundingClientRect().height - Number.parseFloat(effect.insetBlockStart);
            return {
              blur: effect.backdropFilter,
              mask: effect.maskImage,
              coversHeaderMargin: overlap >= 12,
              reachesIntoList: Number.parseFloat(effect.blockSize) - overlap >= 32,
            };
          }),
        )
        .toEqual({
          blur: expect.stringMatching(/blur\(/),
          mask: expect.stringMatching(
            /^linear-gradient\((?:to bottom, )?(?:transparent|rgba\(0, 0, 0, 0\))(?: 0%)?,/,
          ),
          coversHeaderMargin: true,
          reachesIntoList: true,
        });
      expect(await heading.evaluate((element) => element.getBoundingClientRect().top)).toBeCloseTo(
        initialTop,
        0,
      );
      await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);

      await page.emulateMedia({ forcedColors: 'active' });
      await expect(body).toHaveCSS('mask-image', 'none');
      await page.emulateMedia({ forcedColors: 'none' });
      await expect(body).toHaveCSS('mask-image', /linear-gradient/);
      await body.evaluate((element) => element.scrollTo(0, element.scrollHeight));
      await expect
        .poll(() => scroll.evaluate((element) => getComputedStyle(element, '::after').content))
        .toBe('none');
      await body.evaluate((element) => element.scrollTo(0, 0));
      await expect
        .poll(() => header.evaluate((element) => getComputedStyle(element, '::after').content))
        .toBe('none');
      if (name === 'navigation') {
        const search = pane.getByRole('searchbox');
        await search.fill('no-component-matches-this-search');
        await expect(body).toHaveCSS('mask-image', 'none');
        await search.clear();
        await expect(body).toHaveCSS('mask-image', /linear-gradient/);
      }

      if (mobile) {
        await page.keyboard.press('Escape');
        await expect(pane).not.toBeVisible();
      }
    }
  });

  test('the Inspector opens the selected specimen in an isolated frame', async ({
    page,
  }, testInfo) => {
    const reactiveComponentWarnings: string[] = [];
    page.on('console', (message) => {
      if (
        message.type() === 'warning' &&
        message.text().includes('Vue received a Component that was made a reactive object')
      ) {
        reactiveComponentWarnings.push(message.text());
      }
    });
    await page.goto('/?theme=dark&lang=en#controls-button', { waitUntil: 'domcontentloaded' });
    if (testInfo.project.name === 'mobile') {
      await page.getByRole('button', { name: 'Open Inspector' }).click();
    }
    await page.getByRole('link', { name: 'Open isolated preview' }).click();
    await expect(page).toHaveURL(/\/frame\?theme=dark&lang=en#controls-button$/);
    await expect(page.locator('#controls-button')).toBeVisible();
    await expect(page.locator('#controls-button .ui-button').first()).toBeVisible();
    await expect(page.locator('[data-design-lab-region="specimen"]')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('[data-design-lab-workspace]')).toHaveCount(0);
    expect(reactiveComponentWarnings).toEqual([]);
  });

  test('the isolated preview link keeps its label and arrow on one line when switching to English', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.goto('/?theme=light&lang=zh&fps=0#controls-button', {
      waitUntil: 'domcontentloaded',
    });
    const inspector = await showInspector(page, mobile);
    const link = inspector.locator('a[href^="/frame"]');
    await expect(link).toHaveAccessibleName('打开独立预览');
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const measure = () =>
      link.evaluate((element) => {
        const label = element.querySelector('.truncate');
        const arrow = element.querySelector('svg');
        if (!label || !arrow) throw new Error('Preview link must have a label and arrow');
        const text = document.createRange();
        text.selectNodeContents(label);
        const box = text.getBoundingClientRect();
        return {
          width: element.getBoundingClientRect().width,
          lines: new Set(Array.from(text.getClientRects(), ({ top }) => top)).size,
          extraGap:
            arrow.getBoundingClientRect().left -
            box.right -
            Number.parseFloat(getComputedStyle(element).columnGap),
          clipped: label.scrollWidth > label.clientWidth,
        };
      });
    const before = await measure();
    expect(before.lines).toBe(1);
    expect(before.clipped).toBe(false);
    expect(before.extraGap).toBeCloseTo(0, 0);

    if (mobile) {
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: /切换语言/ }).click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await showInspector(page, mobile);
    } else {
      await page
        .getByRole('radiogroup', { name: '语言' })
        .getByRole('radio', { name: '英文' })
        .click();
    }
    await expect(link).toHaveAccessibleName('Open isolated preview');
    expect((await measure()).lines).toBe(1);
    await expect.poll(async () => (await measure()).clipped).toBe(false);
    const after = await measure();
    expect(after.lines).toBe(1);
    expect(after.clipped).toBe(false);
    expect(after.extraGap).toBeCloseTo(0, 0);
    expect(after.width).toBeGreaterThan(before.width);
  });

  test('the desktop toolbar switches theme and language without resizing the stage', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?theme=light&lang=en#controls-button', { waitUntil: 'domcontentloaded' });
    const explorer = page.locator('#design-lab-navigation .playground-explorer');
    const groupLabel = page.locator('.playground-explorer__section-label').first();
    const pageLink = page.locator('.playground-explorer__leaf').first();

    // English shows one language; the Chinese interface adds an English line.
    await expect(groupLabel).toHaveText('Color & typography');
    await expect(page.locator('.playground-catalogue-label__secondary')).toHaveCount(0);
    await expect(pageLink).toContainText('Primitive palettes');
    await expect(explorer).not.toContainText('（');
    expect(
      await explorer.evaluate((element) => element.scrollWidth - element.clientWidth),
    ).toBeLessThanOrEqual(1);

    const stage = page.locator('[data-design-lab-workspace]');
    const toolbar = page.locator('#app .playground-shell__toolbar');
    const original = await stage.boundingBox();
    await toolbar
      .getByRole('radiogroup', { name: 'Playground theme' })
      .getByRole('radio', { name: 'Dark' })
      .click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await toolbar
      .getByRole('radiogroup', { name: 'Language' })
      .getByRole('radio', { name: '中文' })
      .click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');

    await expect(groupLabel).toContainText('色彩与排版');
    await expect(groupLabel.locator('.playground-catalogue-label__secondary')).toHaveText(
      'Color & typography',
    );

    const measureDisclosure = (id: string) =>
      explorer.locator(`#${id}`).evaluate((toggle) => {
        const count = toggle.querySelector('.playground-explorer__count');
        const chevron = toggle.querySelector('svg');
        if (count === null || chevron === null) throw new Error('Disclosure has no count or icon');
        const countBox = count.getBoundingClientRect();
        const iconBox = chevron.getBoundingClientRect();
        return {
          countEnd: countBox.right,
          iconCenter: iconBox.x + iconBox.width / 2,
          centerOffset: countBox.y + countBox.height / 2 - (iconBox.y + iconBox.height / 2),
        };
      });
    const disclosures = await Promise.all([
      measureDisclosure('explorer-family-foundations'),
      measureDisclosure('explorer-family-actions'),
    ]);
    const [section, module] = disclosures;
    expect(Math.abs(section.countEnd - module.countEnd)).toBeLessThan(1);
    expect(Math.abs(section.iconCenter - module.iconCenter)).toBeLessThan(1);
    for (const { centerOffset } of disclosures) expect(Math.abs(centerOffset)).toBeLessThan(1);

    await expect(pageLink.locator('.playground-catalogue-label__secondary')).toHaveText(
      'Primitive palettes',
    );
    await expect(explorer).not.toContainText('（');
    const measureLabel = (selector: string) =>
      explorer.locator(selector).evaluate((element) => {
        const suffix = element.querySelector('.playground-catalogue-label__secondary');
        const row = element.closest('a, button')?.getBoundingClientRect();
        if (suffix === null || row === undefined || element.firstChild === null) {
          throw new Error('Bilingual label must be laid out in a row');
        }
        const range = document.createRange();
        range.selectNodeContents(element.firstChild);
        const primary = range.getBoundingClientRect();
        range.selectNodeContents(suffix);
        const secondary = range.getBoundingClientRect();
        return {
          start: primary.left,
          secondaryStart: secondary.left,
          lineGap: secondary.top - primary.bottom,
          primarySize: Number.parseFloat(getComputedStyle(element).fontSize),
          suffixSize: Number.parseFloat(getComputedStyle(suffix).fontSize),
          inlineOverflow: secondary.right - element.getBoundingClientRect().right,
          blockOverflow: secondary.bottom - row.bottom,
        };
      });
    const labels = await Promise.all([
      measureLabel('#explorer-family-foundations .playground-explorer__section-label'),
      measureLabel('#explorer-family-actions .playground-explorer__section-label'),
    ]);
    for (const label of labels) {
      expect(label.suffixSize).toBeLessThan(label.primarySize);
      expect(label.lineGap).toBeGreaterThanOrEqual(-1);
      expect(Math.abs(label.secondaryStart - label.start)).toBeLessThan(1);
      expect(label.inlineOverflow).toBeLessThan(1);
      expect(label.blockOverflow).toBeLessThan(1);
    }
    expect(Math.abs(labels[0].start - labels[1].start)).toBeLessThan(1);

    expect(
      await explorer.evaluate((element) => element.scrollWidth - element.clientWidth),
    ).toBeLessThanOrEqual(1);
    await expect(page).toHaveURL(/theme=light&lang=zh#controls-button$/);
    await expect(page.getByRole('complementary', { name: '检查器' })).toBeVisible();
    expect(await stage.boundingBox()).toEqual(original);
  });

  test('English Explorer labels stay complete without resizing the stage', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?theme=dark&lang=en', { waitUntil: 'domcontentloaded' });
    const explorer = page.locator('#design-lab-navigation .playground-explorer');
    await expect(explorer).toBeVisible();

    const clippedLabels = await explorer.evaluate((element) =>
      [...element.querySelectorAll('.ui-navigation-item__label')]
        .filter((label) => label.scrollWidth - label.clientWidth > 1)
        .map((label) => label.textContent?.trim() ?? ''),
    );
    expect(clippedLabels).toEqual([]);

    const stage = page.locator('[data-design-lab-workspace]');
    const original = await stage.boundingBox();
    await page
      .getByRole('radiogroup', { name: 'Language' })
      .getByRole('radio', { name: '中文' })
      .click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    expect(await stage.boundingBox()).toEqual(original);
  });

  test('the compact toolbar cycles the theme and switches the language', async ({ page }) => {
    test.skip(!compactToolbar(page), 'The compact toolbar only appears below the sm breakpoint.');
    await page.goto('/?theme=dark&lang=en', { waitUntil: 'domcontentloaded' });
    const themeButton = page.getByRole('button', { name: /Cycle theme/ });
    const languageButton = page.getByRole('button', { name: /Switch language/ });

    await themeButton.click();
    await expect
      .poll(() =>
        page.evaluate(() => ({
          mode: document.documentElement.dataset.theme ?? 'system',
          stored: JSON.parse(window.localStorage.getItem('neoverse-design-lab.preferences') ?? '{}')
            .theme,
        })),
      )
      .toEqual({ mode: 'system', stored: 'system' });
    await expect(page).toHaveURL(/theme=dark/);

    await languageButton.click();
    await expect(page).toHaveURL(/lang=zh/);
  });

  test('the Giscus module previews both widget themes with the shipped CSS', async ({
    page,
    hasTouch,
  }) => {
    await page.goto('/frame?theme=light&lang=en#giscus', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#giscus-themes')).toBeVisible();
    await expect(page.locator('iframe[data-giscus-preview]')).toHaveCount(2);

    const canvases: string[] = [];
    for (const theme of ['light', 'dark'] as const) {
      const frame = page.frameLocator(`iframe[data-giscus-preview="${theme}"]`);
      await expect(frame.locator('.gsc-comment')).toBeVisible();
      await expect(frame.locator('.gsc-comment-box')).toBeVisible();
      await expect(frame.locator('.gsc-comment-box-textarea')).toBeVisible();
      const reaction = frame.locator('.gsc-reactions-button');
      const fill = () => reaction.evaluate((node) => getComputedStyle(node).backgroundColor);
      const rest = await fill();
      await reaction.hover();
      expect((await fill()) === rest).toBe(hasTouch);
      await expect(reaction).toHaveCSS('transform', 'none');
      await expect(frame.locator('.gsc-comment')).toHaveCSS('backdrop-filter', /blur\(/);
      canvases.push(
        await frame
          .locator('.giscus-preview-surface')
          .evaluate((element) => getComputedStyle(element).backgroundColor),
      );
    }
    expect(canvases[0]).not.toBe(canvases[1]);
  });

  test('the Materials presets leaf opens its editable Inspector session', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.goto('/?theme=light&lang=en#materials-surface', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page).toHaveURL(/#materials-surface$/);
    const stage = page.locator('[data-design-lab-region="specimen"]');
    await expect(stage.locator('[data-surface="auto"]')).toBeVisible();

    const inspector = await showInspector(page, mobile);
    await chooseOption(inspector, 'surface', 'Elevated');
    await expect(stage.locator('[data-surface="elevated"]')).toBeVisible();
    await expect(stage.locator('[data-surface="auto"]')).toHaveCount(0);
    if (mobile) await page.keyboard.press('Escape');
    await expect(stage.locator('[data-surface="elevated"]')).toBeVisible();
  });

  test('component pages expose their owning family in the stage header', async ({ page }) => {
    for (const [pageId, family] of [
      ['card-card', 'Surfaces & containers'],
      ['dock-component', 'Navigation'],
      ['scrollbar-component', 'Surfaces & containers'],
      ['terminal-composition', 'Terminal'],
    ] as const) {
      await page.goto(`/?lang=en#${pageId}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('[data-design-lab-region="specimen"]')).toBeVisible();
      await expect(page.locator(`#${pageId}`)).toBeVisible();
      await expect(page.locator(`#${pageId} .playground-stage__heading p`)).toHaveText(family);
    }
  });

  test('the Explorer selection plate stays on its page while a family above expands', async ({
    page,
  }, testInfo) => {
    await page.goto('/?lang=en#data-display-disclosure', { waitUntil: 'domcontentloaded' });
    if (testInfo.project.name === 'mobile') {
      await page.getByRole('button', { name: 'Open Explorer' }).click();
    }
    const explorer = page.locator('[data-playground-navigation]');
    await expect(explorer.locator('.ui-navigation-selection')).toHaveAttribute(
      'data-ready',
      'true',
    );
    await explorer.evaluate((element) => {
      const track = element.querySelector('.playground-explorer');
      if (track !== null) track.scrollTop = track.scrollHeight;
    });

    await explorer.locator('#explorer-family-navigation').click();
    await expect(explorer.locator('#explorer-pages-navigation')).toBeVisible();
    // The family list animates to its natural height and pushes the selected
    // page down; the plate has to land with it instead of keeping the geometry
    // it measured when the run started.
    await page.waitForTimeout(400);

    const gap = await explorer.evaluate((element) => {
      const track = element.querySelector('.playground-explorer');
      const plate = track?.querySelector('.ui-navigation-selection');
      const active = track?.querySelector('.ui-navigation-item--active');
      if (plate === null || plate === undefined || active === null || active === undefined) {
        throw new Error('The Explorer has no selection plate or active page');
      }
      const plateBox = plate.getBoundingClientRect();
      const activeBox = active.getBoundingClientRect();
      return Math.max(
        Math.abs(plateBox.top - activeBox.top),
        Math.abs(plateBox.left - activeBox.left),
      );
    });
    expect(gap).toBeLessThan(1);
  });

  test('demo actions navigate to their real destinations', async ({ page }) => {
    await page.goto('/?lang=en#composition-reading', { waitUntil: 'domcontentloaded' });
    const action = page.locator('[data-reading-surface-link]');
    await expect(action).toHaveAttribute('href', '#materials-surface');
    await action.click();
    await expect(page).toHaveURL(/#materials-surface$/);
    await expect(page.locator('#materials-surface')).toBeVisible();

    await page.goto('/react-fixture?lang=en', { waitUntil: 'domcontentloaded' });
    const reactAction = page.locator('[data-react-adapter="UiAction"]');
    await expect(reactAction).toHaveAttribute('href', '#react-runtime-fixture');
    await reactAction.click();
    await expect(page).toHaveURL(/\/react-fixture\?lang=en$/);
    expect(await page.locator('a[href^="https://github.com/"]').count()).toBe(0);
  });

  test('the React runtime fixture links back to the consumer parity section', async ({ page }) => {
    for (const locale of ['en', 'zh'] as const) {
      await page.goto(`/react-fixture?lang=${locale}`, { waitUntil: 'domcontentloaded' });
      const returnLink = page.getByRole('link', {
        name: locale === 'zh' ? '返回设计实验室' : 'Back to Design Lab',
      });
      await expect(returnLink).toHaveAttribute('href', `/?lang=${locale}#lab-consumer-parity`);
      await returnLink.click();
      await expect(page).toHaveURL(new RegExp(`\\?lang=${locale}#lab-consumer-parity$`));
      await expect(page.locator('[data-contract-runtime-entry]')).toBeVisible();
    }
  });

  test('a deep link adapts the pre-paint shell before the app bundle loads', async ({
    page,
  }, testInfo) => {
    await page.route('**/assets/playground.js', (route) => route.abort());
    const desktop = testInfo.project.name === 'desktop';
    for (const [hash, canvas, showsChrome] of [
      ['#foundation-prose', 'docs', false],
      ['#foundation-typography', 'docs', false],
      ['#controls-button', 'stage', true],
    ] as const) {
      await page.goto(`/?lang=en&prepaint=${hash.slice(1)}${hash}`, {
        waitUntil: 'domcontentloaded',
      });
      const startup = page.locator('[data-playground-startup]');
      await expect(startup).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-startup-canvas', canvas);
      if (canvas === 'docs') {
        await expect(page.locator('html')).toHaveAttribute('data-startup-background', 'canvas');
      }
      if (showsChrome) {
        await expect(startup.locator('.playground-stage__chrome')).toBeVisible();
      } else {
        await expect(startup.locator('.playground-stage__chrome')).not.toBeVisible();
      }
      if (desktop) {
        if (showsChrome) {
          await expect(startup.locator('.playground-shell__inspector')).toBeVisible();
        } else {
          await expect(startup.locator('.playground-shell__inspector')).not.toBeVisible();
        }
        expect(
          await startup.evaluate(
            (element) =>
              getComputedStyle(element).gridTemplateColumns.split(/\s+/).filter(Boolean).length,
          ),
        ).toBe(showsChrome ? 3 : 2);
      }
    }
  });

  const geometryCases = {
    overview: [
      ['', 'en', 'glass'],
      ['', 'zh', 'solid'],
    ],
    stage: [
      ['controls-button', 'en', 'glass'],
      ['forms-input', 'zh', 'frosted'],
      ['controls-segmented-control', 'zh', 'glass'],
      ['data-display-timeline', 'zh', 'glass'],
      ['composition-control-cluster', 'en', 'glass'],
      ['composition-control-cluster', 'zh', 'glass'],
    ],
    docs: [
      ['foundation-prose', 'en', 'glass'],
      ['foundation-colors', 'zh', 'solid'],
      ['materials-presets', 'en', 'glass'],
      ['materials-core', 'zh', 'glass'],
      ['composition-accessibility-mode', 'zh', 'solid'],
      ['layout-shape-radius', 'en', 'glass'],
    ],
  } as const;

  for (const [canvas, cases] of Object.entries(geometryCases)) {
    test(`the pre-paint skeleton matches the live ${canvas} layout`, async ({ page }, testInfo) => {
      await compareLayout(page, testInfo.project.name === 'desktop', canvas, cases);
    });
  }

  async function compareLayout(
    page: Page,
    desktop: boolean,
    canvas: string,
    cases: (typeof geometryCases)[keyof typeof geometryCases],
  ) {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const measure = () =>
      page.evaluate(() => {
        const box = (selector: string) => {
          const element = document.querySelector<HTMLElement>(selector);
          if (!element) return null;
          const rect = element.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return null;
          return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
        };
        const handoff = (key: string) => box(`[data-neoverse-layout-handoff="${key}"]`);
        return {
          toolbar: box('.playground-shell__toolbar'),
          toolbarActions: box('.playground-shell__toolbar-actions'),
          explorer: box('.playground-shell__explorer .playground-shell__panel-header'),
          navigation: handoff('explorer-body'),
          firstFamily: box('.playground-explorer__section'),
          firstLeaf: box('.playground-explorer__section[data-active] .playground-explorer__leaf'),
          totals: box('.playground-explorer__totals'),
          inspector: box('.playground-shell__inspector .playground-shell__panel-header'),
          info: handoff('inspector-info'),
          properties: handoff('inspector-props'),
          states: box('.playground-inspector > section:nth-child(3)'),
          example: box('.playground-stage__specimen-content > :not(.sr-only)'),
          packages: box('.playground-overview-inspector__package'),
          tier: box('.playground-overview-inspector .ui-segmented-control'),
          chrome: handoff('stage-chrome'),
          intro: handoff('hero-intro'),
          actions: box('.playground-overview-hero__actions'),
          target: handoff('hero-stage'),
          sample: box('.playground-overview-hero__sample'),
          stageHeading: handoff('stage-heading'),
          stageContent: handoff('stage-content'),
          docs: box('.playground-docs'),
          docsHeading: handoff('docs-heading'),
          backdrop: box('.playground-docs__backdrop'),
          docsBody: handoff('docs-body'),
        };
      });

    for (const [id, lang, material] of cases) {
      const entry = /\/(?:assets\/playground\.js|src\/main\.ts)(?:\?.*)?$/;
      const gate = Promise.withResolvers<void>();
      await page.route(entry, async (route) => {
        await gate.promise;
        await route.continue();
      });
      const url = `/?theme=light&lang=${lang}&material=${material}&prepaint=${id}#${id}`;
      const before = await (async () => {
        try {
          await page.goto(url, { waitUntil: 'commit' });
          await expect(page.locator('[data-playground-startup]')).toHaveCSS('display', 'grid');
          await expect(page.locator('html')).toHaveAttribute('data-startup-canvas', canvas);
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          return await measure();
        } finally {
          gate.resolve();
        }
      })();
      await expect(page.locator('[data-playground-startup]')).toHaveCount(0);
      await expect(page.locator('[data-design-lab-workspace]')).toBeVisible();
      if (id) await expect(page.locator(`#${id} [data-playground-preview-enter]`)).toBeVisible();
      await page.unroute(entry);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const after = await measure();

      const aligned = (key: keyof typeof after, checkHeight = true) => {
        const initial = before[key];
        const ready = after[key];
        const context = `${url} ${key}`;
        if (!initial || !ready) throw new Error(`Missing layout region: ${context}`);
        for (const axis of ['left', 'top', 'width', 'height'] as const) {
          if (axis === 'height' && !checkHeight) continue;
          expect(Math.abs(initial[axis] - ready[axis]), `${context} ${axis}`).toBeLessThanOrEqual(
            2,
          );
        }
      };
      aligned('toolbar');
      aligned('toolbarActions');
      if (desktop) {
        aligned('explorer');
        aligned('navigation');
        aligned('firstFamily');
        aligned('totals');
        if (id) aligned('firstLeaf');
        if (canvas !== 'docs') {
          aligned('inspector');
          aligned('info');
          const readOnly = id === 'data-display-timeline';
          aligned('properties', canvas === 'overview' || readOnly);
          if (readOnly) aligned('states');
          if (canvas === 'overview') {
            aligned('packages');
            if (material === 'glass') aligned('tier');
            else expect(before.tier).toBeNull();
          }
        }
      }
      if (canvas === 'docs') {
        aligned('docs', false);
        aligned('docsHeading');
        aligned('backdrop');
        aligned('docsBody', id === 'composition-accessibility-mode');
      } else {
        aligned('chrome');
        if (canvas === 'overview') {
          aligned('intro');
          aligned('actions');
          aligned('target');
          aligned('sample');
        } else {
          aligned('stageHeading');
          aligned('stageContent', false);
          if (id === 'forms-input' || id === 'controls-segmented-control') aligned('example');
        }
      }
    }
  }

  test('changing the language animates the new description height', async ({ page }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en&fps=0#foundation-motion-page', {
      waitUntil: 'domcontentloaded',
    });
    const heading = page.locator('#foundation-motion-page .playground-docs__heading');
    await expect(heading).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const motionStarted = page.evaluate(
      () =>
        new Promise<boolean>((resolve) => {
          const timer = window.setTimeout(() => resolve(false), 1500);
          document.addEventListener(
            'neoverse-motion-start',
            () => {
              window.clearTimeout(timer);
              resolve(true);
            },
            { once: true },
          );
        }),
    );

    if (mobile) {
      await page.getByRole('button', { name: /Switch language/ }).click();
    } else {
      await page
        .getByRole('radiogroup', { name: 'Language' })
        .getByRole('radio', { name: '中文' })
        .click();
    }
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    expect(await motionStarted).toBe(true);
  });
});
