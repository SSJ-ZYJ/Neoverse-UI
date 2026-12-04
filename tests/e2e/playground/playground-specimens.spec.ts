import type { Locator } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { chooseSearchFilter, expectSearchResults } from '../../support/e2e';
import { chooseOption, showInspector } from '../../support/playground';

test('inline project filters stay visible and retained results glide unless motion is reduced', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&material=solid&lang=en#forms-search-box');
  const form = page.locator('#forms-search-box [data-contract-searchbox]');
  const query = form.getByRole('searchbox');
  const filters = form.locator('[data-contract-searchbox-filter]');
  const retained = form.locator('[data-contract-searchbox-result="beacon-api"]');
  const offset = () =>
    retained.evaluate((node) => {
      const region = node.parentElement?.parentElement;
      if (!region) throw new Error('Project list is missing');
      return node.getBoundingClientRect().top - region.getBoundingClientRect().top;
    });
  await query.click();
  await expect(filters.nth(0)).toBeVisible();
  await expect(filters.nth(1)).toBeVisible();
  await expect(filters.nth(0)).toHaveAttribute('aria-expanded', 'false');
  await retained.evaluate(async (node) => {
    await Promise.all(node.getAnimations().map(({ finished }) => finished));
  });
  const initial = await offset();
  await form.evaluate((node) => node.style.setProperty('--neoverse-motion-spatial-duration', '1s'));
  await query.fill('beacon');
  expect(await offset()).toBeGreaterThan(1);
  await expect.poll(offset).toBeLessThan(1);
  await expectSearchResults(form, ['beacon-api', 'beacon-design']);
  await query.fill('no matches');
  await expect(form.locator('[data-contract-searchbox-empty]')).toBeVisible();
  await query.fill('beacon');
  expect(Math.abs(await offset())).toBeLessThan(1);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await query.fill('');
  expect(Math.abs((await offset()) - initial)).toBeLessThan(1);
  await chooseSearchFilter(form, 'team', 1);
  await chooseSearchFilter(form, 'status', 2);
  await expectSearchResults(form, ['atlas-archive']);
});

test('every Explorer specimen opens a nonempty, independently sized preview', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?theme=system&lang=en', { waitUntil: 'domcontentloaded' });
  const explorer = page.locator('[data-playground-navigation]');
  const links = explorer.locator('.playground-explorer__specimens a[href^="#"]');
  await expect(links.first()).toBeAttached();
  const hashes = await links.evaluateAll((items) =>
    items.flatMap((item) => (item instanceof HTMLAnchorElement ? [item.hash] : [])),
  );
  const stage = page.locator('[data-design-lab-workspace]');
  for (const hash of [...hashes, '#foundation-layout-shape']) {
    await test.step(hash, async () => {
      await page.goto(`/?theme=system&lang=en${hash}`, { waitUntil: 'domcontentloaded' });
      const docs = stage.locator(`[data-design-lab-region="docs"]${hash}`);
      const specimen = stage.locator(`[data-design-lab-region="specimen"]${hash}`);
      const region = docs.or(specimen);
      await expect(region).toBeVisible();
      await expect(page.locator(hash)).toHaveCount(1);
      await expect(
        stage.locator('[data-design-lab-region="module"], [data-qa-matrix]'),
      ).toHaveCount(0);
      const content = region
        .locator('.playground-docs__body, .playground-stage__specimen-content')
        .first();
      await expect(content.locator(':scope > *').first()).toBeAttached();
      expect(
        await content.evaluate((element) => {
          const { height, width } = element.getBoundingClientRect();
          return (
            width > 0 &&
            height > 0 &&
            Array.from(element.children).some((child) => {
              const rect = child.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0;
            })
          );
        }),
      ).toBe(true);
      expect(
        await stage.evaluate((element) => element.scrollWidth - element.clientWidth),
      ).toBeLessThanOrEqual(1);
    });
  }
});

test('foundation and comparison entries open the docs canvas without stage inspection tools', async ({
  page,
}) => {
  for (const hash of [
    '#foundation-colors',
    '#foundation-semantic-colors',
    '#foundation-typography',
    '#foundation-prose',
    '#layout-shape-spacing',
    '#layout-shape-radius',
    '#layout-shape-border',
    '#layout-shape-shadow',
    '#foundation-layout-shape',
    '#materials-core',
    '#materials-foundation',
    '#materials-presets',
    '#content-callout',
  ] as const) {
    await page.goto(`/?theme=system&lang=en${hash}`, { waitUntil: 'domcontentloaded' });
    const docs = page.locator(`[data-design-lab-region="docs"]${hash}`);
    await expect(docs).toBeVisible();
    await expect(docs.locator('#stage-title')).toBeVisible();
    await expect(page.locator('[data-stage-move-handle]')).toHaveCount(0);
    await expect(page.locator('[data-stage-zoom]')).toHaveCount(0);
    await expect(page.getByRole('radiogroup', { name: 'Stage background' })).toBeVisible();
    await expect(page.locator('#design-lab-inspector')).toHaveCount(0);
    await expect(
      page.locator('[data-design-lab-region="module"], [data-design-lab-region="specimen"]'),
    ).toHaveCount(0);
  }
});

test('the Select specimen centers its trigger in the stage', async ({ page }) => {
  await page.goto('/?theme=light&lang=en#forms-select', { waitUntil: 'domcontentloaded' });
  const content = page.locator('.playground-stage__specimen-content');
  const trigger = page.locator('[data-form-select]');
  await expect(trigger).toBeVisible();
  const [contentBox, triggerBox] = await Promise.all([
    content.boundingBox(),
    trigger.boundingBox(),
  ]);
  if (contentBox === null || triggerBox === null) throw new Error('A layout box is missing');
  // The details shell fills the stage while the trigger carries the width cap;
  // the specimen must center the capped trigger rather than align it to start.
  expect(
    Math.abs(triggerBox.x + triggerBox.width / 2 - (contentBox.x + contentBox.width / 2)),
  ).toBeLessThanOrEqual(1);
});

test('the Markdown article keeps its hierarchy usable without syntax annotations or sideways scrolling', async ({
  page,
}) => {
  await page.goto('/?lang=en#foundation-prose', { waitUntil: 'domcontentloaded' });
  const article = page.locator('[data-foundation-prose]');
  await expect(article).toHaveCount(1);
  await expect(article.locator('[data-prose-syntax]')).toHaveCount(0);
  await expect(article.locator('[data-callout="note"]')).toBeVisible();
  const samples = article.locator('[data-markdown-heading]');
  await expect(samples).toHaveCount(6);
  for (const sample of await samples.all()) await expect(sample).toBeVisible();
  const sampleSizes = await samples.evaluateAll((items) =>
    items.map((heading) => Number.parseFloat(getComputedStyle(heading).fontSize)),
  );
  await article.locator('summary').click();
  await expect(article.locator('kbd').first()).toBeVisible();
  const headings = article.getByRole('heading');
  await expect(headings).toHaveCount(6);
  const sizes = await headings.evaluateAll((items) =>
    items.map((heading) => Number.parseFloat(getComputedStyle(heading).fontSize)),
  );
  expect(sampleSizes).toEqual(sizes);
  for (let index = 1; index < sizes.length; index += 1) {
    expect(sizes[index]).toBeLessThan(sizes[index - 1] ?? 0);
  }

  const checklist = article.getByRole('checkbox');
  await expect(checklist.nth(0)).toBeChecked();
  await expect(checklist.nth(0)).toBeDisabled();
  await expect(checklist.nth(1)).not.toBeChecked();
  await expect(checklist.nth(1)).toBeDisabled();

  const columns = article.getByRole('columnheader');
  await expect(columns.nth(1)).toHaveCSS('text-align', 'center');
  await expect(columns.nth(2)).toHaveCSS('text-align', 'right');

  const reference = article.locator('[role="doc-noteref"]');
  const backlink = article.locator('[role="doc-backlink"]');
  await reference.press('Enter');
  await expect(backlink.locator('..')).toBeFocused();
  await backlink.press('Enter');
  await expect(reference).toBeFocused();

  for (const region of [article, page.locator('[data-design-lab-workspace]')]) {
    expect(
      await region.evaluate((element) => element.scrollWidth - element.clientWidth),
    ).toBeLessThanOrEqual(1);
  }
});

test('specimen titles share a clear section and subsection hierarchy across modules', async ({
  page,
}) => {
  for (const [route, sectionId, subsection] of [
    ['/?lang=zh#foundation-typography', 'foundation-typography', null],
    ['/frame?theme=light&lang=zh#materials', 'materials-surface', null],
  ] as const) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    const section = page.locator(`section#${sectionId}`);
    const sectionHeader = section.locator(':scope > header');
    await expect(sectionHeader.getByRole('heading')).toHaveCSS(
      'font-size',
      sectionId === 'foundation-typography' ? '30px' : '20px',
    );
    await expect(sectionHeader.locator('p')).toHaveCSS('font-size', '16px');
    if (subsection) {
      const subsectionHeader = section.locator(subsection).first().locator(':scope > header');
      await expect(subsectionHeader.getByRole('heading')).toHaveCSS('font-size', '18px');
      await expect(subsectionHeader.locator('p')).toHaveCSS('font-size', '14px');
    }
    expect(
      await sectionHeader.evaluate((header) => header.scrollWidth - header.clientWidth),
    ).toBeLessThanOrEqual(1);
  }
});

test('Markdown inline styles stay distinct in rendered combinations', async ({ page }) => {
  await page.goto('/?lang=en#foundation-prose', { waitUntil: 'domcontentloaded' });
  const panel = page.locator('[data-foundation-prose]');
  await panel.locator('summary').click();

  const read = (selector: string) =>
    panel
      .locator(selector)
      .first()
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          color: style.color,
          fontFamily: style.fontFamily,
          fontWeight: style.fontWeight === 'normal' ? 400 : Number(style.fontWeight),
          fontStyle: style.fontStyle,
          line: style.textDecorationLine,
        };
      });

  const body = await read('p');
  const bold = await read('p > strong');
  expect(bold.fontWeight).toBeGreaterThan(body.fontWeight);

  const italic = await read('p > em');
  expect(italic.fontStyle).toBe('italic');
  expect(italic.fontWeight).toBe(body.fontWeight);

  const boldItalic = await read('strong em');
  expect(boldItalic.fontWeight).toBeGreaterThan(body.fontWeight);
  expect(boldItalic.fontStyle).toBe('italic');

  const code = await read('p > code');
  expect(code.fontFamily).not.toBe(body.fontFamily);
  const codeBold = await read('strong > code');
  expect(codeBold.fontFamily).toBe(code.fontFamily);
  expect(codeBold.fontWeight).toBeGreaterThan(body.fontWeight);

  const strike = await read('del');
  expect(strike.line).toContain('line-through');
  expect(strike.color).not.toBe(body.color);

  expect((await read('a')).color).not.toBe(body.color);
  const linkBold = await read('a[href="#composition-reading"]');
  const nestedBold = await read('a strong');
  expect(nestedBold.fontWeight).toBeGreaterThan(body.fontWeight);
  expect(nestedBold.color).toBe(linkBold.color);

  expect(
    await panel.evaluate((element) => element.scrollWidth - element.clientWidth),
  ).toBeLessThanOrEqual(1);
});

test('blue prose links reveal their underline on hover and keyboard focus', async ({
  page,
}, testInfo) => {
  const underline = (link: Locator) =>
    link.evaluate((element) => getComputedStyle(element).backgroundImage);
  const underlineIncludes = async (link: Locator, color: string) =>
    (await underline(link)).includes(color.slice(4, -1));
  for (const [theme, blue] of [
    ['light', 'rgb(3, 105, 161)'],
    ['dark', 'rgb(56, 189, 248)'],
  ] as const) {
    await page.goto(`/?theme=${theme}&lang=en&fps=0#foundation-prose`, {
      waitUntil: 'domcontentloaded',
    });
    const panel = page.locator('[data-foundation-prose]');
    const links = panel.getByRole('link');
    await expect(links).toHaveCount(5);
    for (const link of await links.all()) {
      await expect(link).toHaveCSS('color', blue);
      expect(await underline(link)).toContain('radial-gradient');
      await expect.poll(() => underlineIncludes(link, blue)).toBe(false);
      if (!testInfo.project.use.hasTouch) {
        await link.hover();
        await expect.poll(() => underlineIncludes(link, blue)).toBe(true);
        await page.mouse.move(0, 0);
        await expect.poll(() => underlineIncludes(link, blue)).toBe(false);
      }
    }
    await panel.locator('summary').focus();
    await page.keyboard.press('Tab');
    const link = panel.locator('a[href="#foundation-typography"]');
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => underlineIncludes(link, blue)).toBe(true);
    expect(await underline(link)).toContain('radial-gradient');
  }
});

test('plain and bold inline code remain distinct on a quiet canvas without a border', async ({
  page,
}) => {
  for (const theme of ['light', 'dark'] as const) {
    await page.goto(`/?theme=${theme}&material=glass&lang=en#foundation-prose`, {
      waitUntil: 'domcontentloaded',
    });
    const panel = page.locator('[data-foundation-prose]');
    await panel.locator('summary').click();
    for (const selector of ['p > code', 'strong > code']) {
      const code = panel.locator(selector);
      await expect(code).toHaveCSS('border-width', '0px');
      const separation = await code.evaluate((element) => {
        const style = getComputedStyle(element);
        const context = new OffscreenCanvas(1, 1).getContext('2d');
        if (!context) throw new Error('Cannot resolve the inline code colors without a canvas');
        const brightness = () => {
          const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
          return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };
        context.fillStyle = style.getPropertyValue('--neoverse-color-surface-canvas').trim();
        context.fillRect(0, 0, 1, 1);
        const backdrop = brightness();
        context.fillStyle = style.backgroundColor;
        context.fillRect(0, 0, 1, 1);
        return Math.abs(brightness() - backdrop);
      });
      expect
        .soft(separation, `${selector} separates from the ${theme} canvas`)
        .toBeGreaterThanOrEqual(12);
    }
  }
});

test('global material switching restyles the same Markdown article in place', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?lang=en&material=glass#foundation-prose');
  const article = page.locator('[data-foundation-prose]');
  const table = article.getByRole('table');
  await expect(table).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  await article.locator('summary').click();
  await expect(article.getByRole('img')).toBeVisible();
  const original = await article.elementHandle();
  const mobile = testInfo.project.use.hasTouch === true;
  const control = page.locator(
    `[data-playground-material-control="${mobile ? 'cycle' : 'segments'}"]`,
  );
  for (const [name, filter] of [
    ['Solid', 'none'],
    ['Frosted', /blur\(26px\)/],
    ['Aurora Glass', /blur\(12px\)/],
  ] as const) {
    await (mobile ? control : control.getByRole('radio', { name, exact: true })).click();
    await expect(table).toHaveCSS('backdrop-filter', filter);
    await expect(article).toHaveCount(1);
    await expect(article.getByRole('img')).toBeVisible();
    expect(await article.evaluate((element, before) => element === before, original)).toBe(true);
  }
});

test('specimens sit on the stage without a painted card around them', async ({ page }) => {
  // `as const` keeps each entry a [hash, selector] tuple, so the destructured
  // selector stays a string under noUncheckedIndexedAccess.
  for (const [hash, selector] of [
    ['materials-surface', '[data-design-lab-region="specimen"] [data-surface="auto"]'],
    ['forms-input', '[data-design-lab-region="specimen"] .ui-input'],
    ['controls-button', '[data-design-lab-region="specimen"] .ui-button'],
    ['foundation-motion-page', '[data-neoverse-dissolve]'],
    ['foundation-colors', '[data-color-scale]'],
  ] as const) {
    await page.goto(`/?lang=en#${hash}`, { waitUntil: 'domcontentloaded' });
    const specimen = page.locator(selector).first();
    const layer = await specimen.evaluate((element) => {
      for (let node = element.parentElement; node; node = node.parentElement) {
        if (node.hasAttribute('data-design-lab-workspace')) return null;
        const css = getComputedStyle(node);
        if (css.backgroundColor !== 'rgba(0, 0, 0, 0)') return node.className;
        const effects = [css.backgroundImage, css.backdropFilter, css.boxShadow];
        if (effects.some((value) => value !== 'none')) return node.className;
      }
    });
    expect(layer, hash).toBeNull();
  }
});

test('compositions keep the isolated frame gallery while foundation docs stay independent', async ({
  page,
}) => {
  await page.goto('/?lang=en#composition-standard-mode', { waitUntil: 'domcontentloaded' });
  const composition = page.locator('[data-design-lab-region="docs"]#composition-standard-mode');
  await expect(composition.locator('[data-composition-surface]')).toHaveCount(2);
  await expect(composition.getByRole('heading', { name: 'Atlas workspace' })).toBeVisible();
  await expect(composition.getByRole('heading', { name: 'Aurora Atlas' })).toBeVisible();
  await expect(composition.locator('#composition-reading')).toHaveCount(0);
  await expect(composition.locator('#composition-control-cluster')).toHaveCount(0);
  const surfaces = composition.locator('[data-composition-surface]');
  await expect(surfaces.first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(surfaces.first()).toHaveCSS('backdrop-filter', 'none');
  await expect(surfaces.last()).not.toHaveCSS('backdrop-filter', 'none');

  await page.goto('/frame?theme=light&lang=en#composition', {
    waitUntil: 'domcontentloaded',
  });
  await expect(
    page.locator('#composition-standard-mode .playground-material-backdrop'),
  ).toHaveCount(0);
  await expect(page.locator('#composition-reading')).toBeVisible();
  await expect(page.locator('#composition-control-cluster')).toBeVisible();
  await expect(page.locator('#composition-floating-toolbar')).toBeVisible();
  await expect(page.locator('#composition-project-card').getByRole('progressbar')).toBeVisible();
  const docsMode = page.locator('#composition-docs-toolbar').getByRole('radiogroup');
  await docsMode.getByRole('radio', { name: 'Preview' }).press('Space');
  await expect(docsMode.getByRole('radio', { name: 'Preview' })).toBeChecked();
  await expect(page.locator('[data-specimen-control="preset"]')).toHaveCount(0);

  await page.goto('/?lang=en#foundation-layout-shape', { waitUntil: 'domcontentloaded' });
  const geometry = page.locator('[data-design-lab-region="docs"]#foundation-layout-shape');
  for (const preview of ['space', 'radius', 'border']) {
    await expect(geometry.locator(`[data-token-preview="${preview}"]`).first()).toBeVisible();
  }
  await expect(geometry.locator('[data-token-preview="layout"]')).toHaveCount(0);
  await expect(geometry.locator('#spacing-alias, #radius-alias, #border-style')).toHaveCount(0);

  await page.goto('/frame?theme=light&lang=en#foundation-layout-shape', {
    waitUntil: 'domcontentloaded',
  });
  await expect(
    page.locator('[data-design-lab-region="docs"]#foundation-layout-shape'),
  ).toBeVisible();
  for (const preview of ['space', 'radius', 'border']) {
    await expect(
      page.locator(`[data-design-lab-region="docs"] [data-token-preview="${preview}"]`).first(),
    ).toBeVisible();
  }
  await expect(page.locator('#spacing-alias, #radius-alias, #border-style')).toHaveCount(0);

  await page.goto('/frame?theme=light&lang=en#layout-shape-spacing', {
    waitUntil: 'domcontentloaded',
  });
  for (const id of ['spacing-alias']) {
    await expect(page.locator(`#${id}`)).toBeVisible();
  }
  await expect(page.locator('#radius-alias, #border-style')).toHaveCount(0);
  await page.goto('/frame?theme=light&lang=en#layout-shape-radius', {
    waitUntil: 'domcontentloaded',
  });
  await expect(page.locator('#radius-alias')).toBeVisible();
  await page.goto('/frame?theme=light&lang=en#layout-shape-border', {
    waitUntil: 'domcontentloaded',
  });
  await expect(page.locator('#border-style')).toBeVisible();
});

test('a modal stays centred in the viewport after the page scrolls', async ({ page }) => {
  await page.goto('/frame?theme=light&lang=en#overlays-dialog', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-dialog-open]').click();
  const dialog = page.locator('dialog.ui-dialog');
  await expect(dialog).toBeVisible();

  await expect
    .poll(() =>
      dialog.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return Math.max(
          Math.abs(rect.left + rect.width / 2 - window.innerWidth / 2),
          Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2),
        );
      }),
    )
    .toBeLessThan(1);
});

test('the Disclosure specimen uses the reading measure in the Design Lab', async ({ page }) => {
  await page.goto('/?theme=light&lang=en#data-display-disclosure', {
    waitUntil: 'domcontentloaded',
  });
  const disclosure = page.locator('[data-design-lab-region="specimen"] .ui-disclosure');
  await expect(disclosure).toBeVisible();
  const geometry = await page.evaluate(() => {
    const stage = document.querySelector('.playground-stage__specimen-content');
    const specimen = document.querySelector('[data-design-lab-region="specimen"] .ui-disclosure');
    if (!(stage instanceof HTMLElement) || !(specimen instanceof HTMLElement)) {
      throw new Error('The specimen stage is missing');
    }
    return {
      stage: stage.getBoundingClientRect().width,
      specimen: specimen.getBoundingClientRect().width,
    };
  });
  expect(geometry.specimen).toBeGreaterThan(300);
});

test('Code Block switches languages beside the existing fenced examples in the shell and frame', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=en#content-code-block', { waitUntil: 'domcontentloaded' });
  const stage = page.locator('[data-design-lab-region="specimen"]#content-code-block');
  const interactive = stage.locator('[data-specimen-code-block]');
  const tabs = interactive.getByRole('tab');
  await expect(tabs).toHaveCount(3);
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  await expect(interactive.locator('pre')).toHaveAttribute('data-language', 'ts');
  await expect(interactive.locator('pre')).toHaveAttribute('role', 'tabpanel');
  await expect(interactive).toHaveCSS('margin-top', '0px');

  const indicator = interactive.locator('.ui-code-block__tab-indicator');
  const indicatorAlignment = () =>
    interactive.evaluate((figure) => {
      const marker = figure.querySelector('.ui-code-block__tab-indicator');
      const active = figure.querySelector('[role="tab"][aria-selected="true"]');
      if (!marker || !active) return Number.POSITIVE_INFINITY;
      const markerBox = marker.getBoundingClientRect();
      const activeBox = active.getBoundingClientRect();
      return Math.max(
        Math.abs(markerBox.left - activeBox.left),
        Math.abs(markerBox.width - activeBox.width),
      );
    });
  await expect(indicator).toHaveAttribute('data-ready', 'true');
  const indicatorMotion = await indicator.evaluate((element) => ({
    duration: getComputedStyle(element).transitionDuration,
    offset: element.style.getPropertyValue('--neoverse-selection-offset'),
  }));
  expect(indicatorMotion.duration).not.toBe('0s');
  expect(indicatorMotion.offset).not.toBe('');
  await expect.poll(indicatorAlignment).toBeLessThanOrEqual(1);
  await tabs.nth(1).click();
  await expect
    .poll(() =>
      indicator.evaluate((element) =>
        element.style.getPropertyValue('--neoverse-selection-offset'),
      ),
    )
    .not.toBe(indicatorMotion.offset);
  await expect.poll(indicatorAlignment).toBeLessThanOrEqual(1);
  await expect(interactive.locator('pre')).toHaveAttribute('data-language', 'py');
  await expect(interactive.locator('code')).toContainText('def count_words');
  await expect(interactive.locator('[data-language-icon="py"]')).toBeVisible();

  const copy = interactive.locator('.ui-code-block__copy');
  await copy.click();
  await expect(copy).toHaveAttribute('data-copied', '');
  await expect(copy.locator('path')).toHaveAttribute('d', 'm5 12 4 4L19 6');
  await expect(interactive.getByRole('status')).toHaveText('Copied');
  const copied = await copy.evaluate((element) => ({
    color: getComputedStyle(element).color,
    background: getComputedStyle(element).backgroundColor,
    animation: element.querySelector('svg')?.getAnimations().length ?? 0,
  }));
  expect(copied.background).not.toBe('rgba(0, 0, 0, 0)');
  expect(copied.color).not.toBe(copied.background);
  expect(copied.animation).toBeGreaterThan(0);

  await expect(interactive).toHaveAttribute('data-appearance', 'stacked');
  const stacked = await interactive.evaluate((figure) => {
    const tablist = figure.querySelector('[role="tablist"]');
    const title = figure.querySelector('.neoverse-code-block__title');
    const copyControl = figure.querySelector('.ui-code-block__copy');
    const marker = figure.querySelector('.ui-code-block__tab-indicator');
    if (!tablist || !title || !copyControl || !marker) throw new Error('Missing stacked header');
    const box = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, width: rect.width };
    };
    const copyBox = box(copyControl);
    return {
      tabs: box(tablist),
      title: box(title),
      copyCenter: (copyBox.top + copyBox.bottom) / 2,
      markerWidth: box(marker).width,
      markerBackground: getComputedStyle(marker).backgroundColor,
    };
  });
  expect(stacked.tabs.bottom).toBeLessThanOrEqual(stacked.title.top + 1);
  expect(stacked.copyCenter).toBeGreaterThanOrEqual(stacked.title.top - 1);
  expect(stacked.copyCenter).toBeLessThanOrEqual(stacked.title.bottom + 1);
  expect(stacked.markerWidth).toBeGreaterThan(0);
  expect(stacked.markerBackground).not.toBe('rgba(0, 0, 0, 0)');

  const inspector = await showInspector(page, testInfo.project.name === 'mobile');
  await chooseOption(inspector, 'appearance', 'Inline');
  await expect(interactive).not.toHaveAttribute('data-appearance');
  await expect.poll(indicatorAlignment).toBeLessThanOrEqual(1);
  const inline = await indicator.evaluate((element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      width: rect.width,
      height: rect.height,
      background: style.backgroundColor,
      duration: style.transitionDuration,
    };
  });
  expect(inline.width).toBeGreaterThan(0);
  expect(inline.height).toBeGreaterThan(4);
  expect(inline.background).not.toBe('rgba(0, 0, 0, 0)');
  expect(inline.duration).not.toBe('0s');
  await chooseOption(inspector, 'appearance', 'Stacked');
  await expect(interactive).toHaveAttribute('data-appearance', 'stacked');

  const legacy = stage.locator('[data-content-code-block]');
  await expect(legacy.locator('[data-code-block]')).toHaveCount(2);
  const caption = legacy.locator('figcaption[data-code-block-header]').first();
  await expect(caption).toHaveCSS('margin-top', '0px');
  await expect(caption).toHaveCSS('text-align', 'start');
  const fence = legacy.locator('pre[data-language="bash"]');
  await expect(fence).toBeVisible();
  expect(await fence.evaluate((pre) => getComputedStyle(pre, '::after').content)).toBe('"bash"');

  await page.goto('/frame?theme=light&lang=en#content-code-block', {
    waitUntil: 'domcontentloaded',
  });
  await expect(page.locator('[data-specimen-code-block]').getByRole('tab')).toHaveCount(3);
  await expect(page.locator('[data-content-code-block] [data-code-block]')).toHaveCount(2);
});

test('Code Block language headers remain anchored during horizontal code scrolling', async ({
  page,
}) => {
  for (const theme of ['light', 'dark'] as const) {
    await page.goto('/?theme=' + theme + '&lang=en#content-code-block', {
      waitUntil: 'domcontentloaded',
    });
    const legacy = page.locator('[data-content-code-block]');
    const fence = legacy.locator('pre[data-language="bash"]');
    await expect(fence).toBeVisible();
    const standalone = await fence.evaluate((pre) => {
      const code = pre.querySelector('code');
      if (!code) throw new Error('Missing code scrollport');
      if (!(pre instanceof HTMLElement)) throw new Error('Invalid fence');
      pre.style.maxInlineSize = 'min(100%, 280px)';
      const before = pre.getBoundingClientRect();
      const header = getComputedStyle(pre, '::after');
      const content = header.content;
      const alignment = header.textAlign;
      code.scrollLeft = code.scrollWidth;
      return {
        content,
        alignment,
        outerWidth: pre.clientWidth,
        outerScrollWidth: pre.scrollWidth,
        outerScroll: pre.scrollLeft,
        codeScroll: code.scrollLeft,
        rightBefore: before.right,
        rightAfter: pre.getBoundingClientRect().right,
      };
    });
    expect(standalone.content).toBe('"bash"');
    expect(standalone.alignment).toBe('end');
    expect(standalone.outerScrollWidth).toBe(standalone.outerWidth);
    expect(standalone.outerScroll).toBe(0);
    expect(standalone.codeScroll).toBeGreaterThan(0);
    expect(standalone.rightAfter).toBe(standalone.rightBefore);

    // Measure text glyph ranges, not the line box or the scrollbar position.
    const endpoints = await fence.evaluate((pre) => {
      const code = pre.querySelector('code');
      if (!code) throw new Error('Missing code scrollport');
      const measure = (first: Text, last: Text, lastOffset: number) => {
        const start = document.createRange();
        start.setStart(first, 0);
        start.setEnd(first, 1);
        const end = document.createRange();
        end.setStart(last, lastOffset - 1);
        end.setEnd(last, lastOffset);
        const bounds = pre.getBoundingClientRect();
        code.scrollLeft = 0;
        const left = start.getBoundingClientRect().left - bounds.left;
        code.scrollLeft = code.scrollWidth;
        const right = bounds.right - end.getBoundingClientRect().right;
        return { left, right, scroll: code.scrollLeft };
      };
      const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      const textNodes: Text[] = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node instanceof Text && node.data.trim()) textNodes.push(node);
      }
      const first = textNodes[0];
      const last = textNodes.at(-1);
      if (!first || !last) throw new Error('Missing source text');
      const highlighted = measure(first, last, last.length);
      const longest = code.textContent ?? '';
      code.textContent = longest + '\nshort';
      const raw = code.firstChild;
      if (!(raw instanceof Text)) throw new Error('Missing plain source');
      const plain = measure(raw, raw, longest.length);
      return {
        highlighted,
        plain,
        startPadding: Number.parseFloat(getComputedStyle(code).paddingInlineStart),
        endPadding: Number.parseFloat(getComputedStyle(code).paddingInlineEnd),
      };
    });
    expect(endpoints.endPadding).toBe(endpoints.startPadding * 2);
    for (const endpoint of [endpoints.highlighted, endpoints.plain]) {
      expect(endpoint.scroll).toBeGreaterThan(0);
      expect(endpoint.left).toBeGreaterThanOrEqual(endpoints.startPadding - 1);
      expect(endpoint.right).toBeGreaterThanOrEqual(endpoints.endPadding - 1);
      expect(endpoint.right).toBeLessThanOrEqual(endpoints.endPadding + 1);
    }

    const structured = legacy.locator('figure[data-code-block]').first();
    const position = await structured.evaluate((figure) => {
      const pre = figure.querySelector('pre');
      const label = figure.querySelector('.neoverse-code-block__language');
      if (!pre || !label) throw new Error('Missing code header');
      if (!(figure instanceof HTMLElement)) throw new Error('Invalid figure');
      figure.style.maxInlineSize = 'min(100%, 280px)';
      const before = label.getBoundingClientRect();
      pre.scrollLeft = pre.scrollWidth;
      const after = label.getBoundingClientRect();
      return {
        scroll: pre.scrollLeft,
        before: before.right,
        after: after.right,
        edge: figure.getBoundingClientRect().right,
      };
    });
    expect(position.scroll).toBeGreaterThan(0);
    expect(position.after).toBeCloseTo(position.before, 1);
    expect(position.after).toBeLessThanOrEqual(position.edge);
  }
});

test('violet primitive palette, GFM callouts, dividers, and 3-column material comparisons render directly', async ({
  page,
}, testInfo) => {
  await page.goto('/?theme=light&lang=en#foundation-colors', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-design-lab-workspace]')).toContainText(
    '--neoverse-color-violet-*',
  );

  await page.goto('/?theme=light&lang=en#content-callout', { waitUntil: 'domcontentloaded' });
  const callouts = page.locator('[data-content-callout] [data-callout]');
  await expect(callouts).toHaveCount(5);
  for (const tone of ['note', 'tip', 'important', 'warning', 'caution'] as const) {
    await expect(page.locator(`[data-callout="${tone}"]`)).toBeVisible();
  }

  await page.goto('/?theme=light&lang=en#content-divider', { waitUntil: 'domcontentloaded' });
  const divider = page.locator('#content-divider [data-content-divider]');
  await expect(divider.locator('hr')).toHaveCount(7);
  await expect(divider.locator('[data-specimen-divider]')).toBeVisible();
  await expect(divider.locator('[data-specimen-divider]')).toHaveAttribute(
    'aria-orientation',
    'horizontal',
  );
  const inspector = await showInspector(page, testInfo.project.name === 'mobile');
  await chooseOption(inspector, 'orientation', 'Vertical');
  await expect(divider.locator('[data-specimen-divider]')).toHaveAttribute(
    'aria-orientation',
    'vertical',
  );

  await page.goto('/frame?theme=light&lang=en#content-divider', { waitUntil: 'domcontentloaded' });
  await expect(divider.locator('hr')).toHaveCount(7);
  await expect(divider.locator('[data-specimen-divider]')).toHaveAttribute(
    'aria-orientation',
    'horizontal',
  );

  if (testInfo.project.name === 'desktop') {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?theme=dark&lang=en#materials-core', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#design-lab-inspector')).toHaveCount(0);
    const cols = page.locator('[data-core-material]');
    await expect(cols).toHaveCount(3);
    const boxes = await Promise.all([
      cols.nth(0).boundingBox(),
      cols.nth(1).boundingBox(),
      cols.nth(2).boundingBox(),
    ]);
    expect(boxes[0] && boxes[1] && boxes[2]).toBeTruthy();
    if (boxes[0] && boxes[1] && boxes[2]) {
      expect(Math.abs(boxes[0].y - boxes[1].y)).toBeLessThanOrEqual(2);
      expect(Math.abs(boxes[1].y - boxes[2].y)).toBeLessThanOrEqual(2);
    }
  }
});

test('labeled dividers keep the paint off the caption without flattening their variants', async ({
  page,
}) => {
  await page.goto('/?theme=light&lang=en#content-divider', { waitUntil: 'domcontentloaded' });
  const comparisons = page.locator('[data-divider-labeled]');
  await expect(comparisons).toHaveCount(7);

  const variants = await comparisons.evaluateAll((dividers) =>
    dividers.map((divider) => {
      const caption = document.createRange();
      caption.selectNodeContents(divider);
      const box = divider.getBoundingClientRect();
      const text = caption.getBoundingClientRect();
      const row = getComputedStyle(divider);
      const side = getComputedStyle(divider, '::before');
      return {
        name: divider.getAttribute('data-divider-labeled'),
        fits: text.height > 0 && text.top >= box.top && text.bottom <= box.bottom,
        background: row.backgroundImage,
        border: row.borderBlockStartWidth,
        line: side.borderBlockStartStyle,
        weight: Number.parseFloat(side.borderBlockStartWidth),
        image: side.backgroundImage,
      };
    }),
  );

  expect(
    variants.every(
      ({ fits, background, border }) => fits && background === 'none' && border === '0px',
    ),
  ).toBe(true);
  const byName = new Map(variants.map((variant) => [variant.name, variant]));
  expect(byName.get('dashed')?.line).toBe('dashed');
  expect(byName.get('dotted')?.line).toBe('dotted');
  expect(byName.get('double')?.line).toBe('double');
  expect(byName.get('strong')?.weight).toBeGreaterThan(byName.get('solid')?.weight ?? 0);
  expect(byName.get('fade')?.image).toContain('linear-gradient');
  expect(byName.get('dots')?.image.match(/radial-gradient/g)).toHaveLength(3);
});

test('readers can compare distinct contents outlines and follow the same current section', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=en#navigation-toc');
  const stage = page.locator('#navigation-toc');
  const outlines = stage.locator('[data-specimen-contents]');
  const rail = stage.locator('[data-specimen-contents="rail"]');
  await expect(outlines).toHaveCount(1);
  await expect(rail.getByRole('list')).toHaveCSS('border-inline-start-width', '0px');
  const geometry = await rail.getByRole('link').evaluateAll(([root, , child]) => {
    if (!root || !child) throw new Error('Missing outline rows');
    const [rootLabel, childLabel] = [root, child].map((link) =>
      link.querySelector('.ui-navigation-item__label'),
    );
    if (!rootLabel || !childLabel) throw new Error('Missing outline labels');
    return {
      rootStart: rootLabel.getBoundingClientRect().left,
      childStart: childLabel.getBoundingClientRect().left,
      aligned: root.getBoundingClientRect().left === child.getBoundingClientRect().left,
      equalWidths: root.clientWidth === child.clientWidth,
    };
  });
  expect(geometry.childStart).toBeGreaterThan(geometry.rootStart);
  expect(geometry.aligned && geometry.equalWidths).toBe(true);

  const mobile = testInfo.project.name === 'mobile';
  const inspector = await showInspector(page, mobile);
  await chooseOption(inspector, 'appearance', 'Compare all three');
  if (mobile) await page.keyboard.press('Escape');
  await expect(outlines).toHaveCount(3);

  const bulleted = stage.locator('[data-specimen-contents="bulleted"]');
  const markers = await bulleted
    .locator('.ui-toc__bullet')
    .evaluateAll((bullets) =>
      bullets.slice(1, 3).map((bullet) => getComputedStyle(bullet).backgroundColor),
    );
  expect(markers[0]).not.toBe(markers[1]);
  const numbered = stage.locator('[data-specimen-contents="numbered"]');
  const numberedChild = numbered.getByRole('link', { name: 'Adapters', exact: true });
  await expect(numberedChild).toContainText('5');

  await stage.locator('[data-specimen-reading-pane]').evaluate((pane) => {
    const heading = pane.querySelector('#spec-toc-adapters');
    if (heading === null) throw new Error('The reading section is missing');
    pane.scrollTop += heading.getBoundingClientRect().top - pane.getBoundingClientRect().top - 48;
  });
  for (const outline of [rail, bulleted, numbered]) {
    const current = outline.locator('a[aria-current="location"]');
    await expect(current).toHaveAttribute('href', '#spec-toc-adapters');
    await expect(current.locator('.ui-navigation-item__indicator')).toHaveCSS('opacity', '1');
    const marker = outline.locator('.ui-navigation-selection');
    await expect(marker).toHaveCSS('border-top-width', '0px');
    await expect
      .poll(() =>
        outline.evaluate((root) => {
          const indicator = root.querySelector('.ui-navigation-selection');
          const active = root.querySelector('a[aria-current="location"]');
          if (!indicator || !active) return Number.POSITIVE_INFINITY;
          const indicatorBox = indicator.getBoundingClientRect();
          const activeBox = active.getBoundingClientRect();
          return Math.max(
            Math.abs(indicatorBox.left - activeBox.left),
            Math.abs(indicatorBox.top - activeBox.top),
            Math.abs(indicatorBox.width - activeBox.width),
            Math.abs(indicatorBox.height - activeBox.height),
          );
        }),
      )
      .toBeLessThanOrEqual(1);
    const paint = await marker.evaluate((indicator) => {
      const style = getComputedStyle(indicator);
      return {
        fill: style.backgroundColor,
        radius: Number.parseFloat(style.borderRadius),
        outlineWidth: indicator.getBoundingClientRect().width,
        duration: style.transitionDuration,
      };
    });
    expect(paint.fill).not.toBe('rgba(0, 0, 0, 0)');
    expect(paint.radius).toBeGreaterThan(0);
    expect(paint.outlineWidth).toBeGreaterThan(0);
    expect(paint.duration).not.toBe('0s');
  }
});
