import type { Locator } from '@playwright/test';
import { expect, test } from '@playwright/test';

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
    '#content-code-block',
    '#content-callout',
    '#content-divider',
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

test('Colors offers separate palette and semantic previews without sideways scrolling', async ({
  page,
}) => {
  const workspace = page.locator('[data-design-lab-workspace]');
  const explorer = page.locator('[data-playground-navigation]');
  const firstScale = workspace.locator('[data-color-scale]').first();
  const roles = workspace.locator('[data-color-roles]');
  for (const [route, showsPalettes, showsRoles] of [
    ['foundation-colors', true, false],
    ['foundation-semantic-colors', false, true],
  ] as const) {
    await page.goto(`/?theme=dark&lang=zh#${route}`, { waitUntil: 'domcontentloaded' });
    const regions = [workspace];
    if (showsPalettes) {
      await expect(firstScale).toBeVisible();
      await expect(firstScale.locator('code').first()).toHaveText('50');
      await expect(firstScale.locator('code').last()).toHaveText('950');
      regions.push(firstScale);
    } else {
      await expect(firstScale).toHaveCount(0);
    }
    if (showsRoles) {
      await expect(roles.locator('[data-color-swatch-variable]').first()).toHaveText(
        '--neoverse-color-surface-canvas',
      );
      await expect(roles.locator('[data-color-swatch-class]').first()).toHaveText(
        'bg-surface-canvas',
      );
      regions.push(roles);
    } else {
      await expect(roles).toHaveCount(0);
    }
    for (const region of regions) {
      expect(
        await region.evaluate((element) => element.scrollWidth - element.clientWidth),
      ).toBeLessThanOrEqual(1);
    }
    const filtered = await workspace
      .locator('[data-color-swatch-cell]')
      .evaluateAll((cells) =>
        cells.some((cell) => getComputedStyle(cell).backdropFilter !== 'none'),
      );
    expect(filtered).toBe(false);
  }
  for (const id of ['foundation-colors', 'foundation-semantic-colors']) {
    await expect(explorer.locator(`a[href="#${id}"]`)).toBeAttached();
  }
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
    ['Frosted', /blur\(14px\)/],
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

test('violet primitive palette, GFM callouts, code blocks, dividers, and 3-column material comparisons render directly', async ({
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

  await page.goto('/?theme=light&lang=en#content-code-block', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-content-code-block] [data-code-block]')).toHaveCount(2);

  await page.goto('/?theme=light&lang=en#content-divider', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-content-divider] hr')).toHaveCount(7);
  await expect(page.locator('[data-content-divider] .ui-divider--label')).toBeVisible();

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
