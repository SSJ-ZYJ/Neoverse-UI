import { expect, type Locator, test } from '@playwright/test';
import { cornerSupport } from '../../support/material';
import { chooseOption, showInspector } from '../../support/playground';

const box = (locator: Locator) =>
  locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      width: rect.width,
      height: rect.height,
      radius: Number.parseFloat(style.borderTopLeftRadius),
      fontSize: Number.parseFloat(style.fontSize),
      paddingInline: Number.parseFloat(style.paddingInlineStart),
      zoom: style.zoom,
    };
  });

test.describe('layout', () => {
  test('buttons, icon buttons and segmented options keep their token baseline', async ({
    page,
  }) => {
    await page.goto('/frame?theme=light&lang=en#controls', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#controls-button')).toBeVisible();

    const rootFont = await page.evaluate(() =>
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
    expect(rootFont).toBeCloseTo(16, 1);

    const circles = page.locator('#controls-button [data-button-shape="circle"]');
    await expect(circles).toHaveCount(3);
    const sizes = [28, 36, 44];
    for (let index = 0; index < sizes.length; index += 1) {
      const shape = await box(circles.nth(index));
      expect(shape.width).toBeCloseTo(sizes[index] ?? 0, 0);
      expect(shape.height).toBeCloseTo(shape.width, 0);
      expect(shape.radius).toBeGreaterThanOrEqual(shape.width / 2);
      expect(shape.zoom).toBe('1');
    }

    for (const [index, size] of ['sm', 'md', 'lg'].entries()) {
      const row = page.locator(`#controls-button [data-button-size="${size}"]`);
      const command = await box(row.locator('button:not(.ui-icon-button)'));
      const link = await box(row.getByRole('link'));
      const icon = await box(row.locator('.ui-icon-button'));
      expect(command.height).toBeCloseTo(sizes[index] ?? 0, 0);
      expect(link).toEqual(command);
      expect(icon.width).toBe(command.height);
      expect(icon.height).toBe(command.height);
      expect((await box(row.locator('.ui-icon-button svg'))).width).toBe(size === 'lg' ? 20 : 16);
    }

    const button = await box(page.locator('#controls-button .ui-button').first());
    expect(button.height).toBeCloseTo(36, 0);
    const { continuous } = await cornerSupport(page);
    expect(button.radius).toBe(continuous ? 12 : 8);
    expect(button.paddingInline).toBeCloseTo(12, 0);
    expect(button.fontSize).toBeCloseTo(14, 0);

    const segment = await box(
      page.locator('#controls-segmented-control .ui-segmented-control__option').first(),
    );
    expect(segment.height).toBeCloseTo(32, 0);
    expect(segment.fontSize).toBeCloseTo(14, 0);
  });

  test('form controls keep the 40px input baseline', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#forms', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.ui-input').first()).toBeVisible();

    const input = await box(page.locator('.ui-input').first());
    expect(input.height).toBeCloseTo(40, 0);
    const { continuous } = await cornerSupport(page);
    expect(input.radius).toBe(continuous ? 16 : 12);
    expect(input.fontSize).toBeCloseTo(14, 0);
    expect(input.zoom).toBe('1');
  });

  test('badge sizes follow the 13/14/16 scale with one weight and family', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#status-feedback', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('.ui-badge').first()).toBeVisible();

    const typography = await page.locator('.ui-badge').evaluateAll((badges) =>
      badges.map((badge) => {
        const style = getComputedStyle(badge);
        return { size: style.fontSize, weight: style.fontWeight, family: style.fontFamily };
      }),
    );
    expect(new Set(typography.map((entry) => entry.size))).toEqual(
      new Set(['13px', '14px', '16px']),
    );
    expect(new Set(typography.map((entry) => entry.weight))).toEqual(new Set(['650']));
    expect(new Set(typography.map((entry) => entry.family)).size).toBe(1);
  });

  test('badge labels stay centered across scripts, sizes and page languages', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=zh#status-feedback');
    const badges = page.locator('[data-contract-badge-label]');
    await page.addStyleTag({
      content: `:root { --neoverse-badge-font-family: 'Noto Sans SC Variable', 'Noto Sans SC', sans-serif }`,
    });
    await expect(badges.first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const measure = () =>
      badges.evaluateAll((elements) =>
        elements.map((badge) => {
          const label = badge.firstElementChild;
          if (!label) throw new Error('Missing badge label');
          const cap = document.createElement('span');
          cap.style.cssText = 'display:inline-block;width:0;height:1cap';
          label.append(cap);
          const { top, bottom, height } = badge.getBoundingClientRect();
          const ink = cap.getBoundingClientRect();
          cap.remove();
          const style = getComputedStyle(badge);
          const inset = parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth);
          return {
            height,
            expected: parseFloat(style.lineHeight) + 2 * inset,
            offset: (ink.top + ink.bottom - top - bottom) / 2,
          };
        }),
      );
    const initial = await measure();
    for (const sample of initial) {
      expect(Math.abs(sample.height - sample.expected)).toBeLessThan(0.1);
      expect(Math.abs(sample.offset)).toBeLessThan(0.75);
    }
    await page.locator('html').evaluate((root) => root.setAttribute('lang', 'en'));
    expect(await measure()).toEqual(initial);
    await badges.first().evaluate((badge) => {
      badge.style.setProperty('--neoverse-badge-label-optical-offset', '2px');
    });
    expect((await measure())[0]?.offset).toBeCloseTo((initial[0]?.offset ?? 0) + 2);
  });

  test('interface title roles stay ordered and distinct at every width', async ({ page }) => {
    for (const width of [390, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/?lang=en#foundation-typography', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('[data-type-scale="Title Small"]')).toBeVisible();
      const scale = page.locator('.typography-scale');
      const samples = scale.locator('[data-type-scale]');
      await expect(samples).toHaveCount(13);
      const labelSizes = await scale
        .locator('section dt')
        .evaluateAll((labels) => labels.map((label) => getComputedStyle(label).fontSize));
      expect(new Set(labelSizes).size, `${width}px`).toBe(1);
      const reference = scale.locator('details');
      await expect(reference).not.toHaveAttribute('open');
      await reference.locator('summary').click();
      await expect(reference).toHaveAttribute('open');
      await expect(reference.locator('code').first()).toBeVisible();
      expect(
        await scale.evaluate((element) => element.scrollWidth - element.clientWidth),
      ).toBeLessThanOrEqual(1);
      await reference.locator('summary').click();
      await expect(reference).not.toHaveAttribute('open');

      const sizes = await page
        .locator('[data-type-scale]')
        .evaluateAll((rows) =>
          Object.fromEntries(
            rows.map((row) => [
              row.getAttribute('data-type-scale') ?? '',
              Number.parseFloat(getComputedStyle(row).fontSize),
            ]),
          ),
        );
      expect(sizes['Title Small'], `${width}px`).toBeCloseTo(16, 1);
      expect(sizes['Title Medium'], `${width}px`).toBeCloseTo(18, 1);
      expect(sizes['Title Large'], `${width}px`).toBeCloseTo(20, 1);
      expect(sizes['Title Large'] ?? 0).toBeGreaterThan(sizes['Title Medium'] ?? 0);
      expect(sizes['Title Medium'] ?? 0).toBeGreaterThan(sizes['Title Small'] ?? 0);
    }
  });

  test('interactive controls keep a 24px minimum target', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#controls', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#controls-button')).toBeVisible();

    const undersized = await page
      .locator('.ui-button, .ui-icon-button, .ui-segmented-control__option')
      .evaluateAll((elements) =>
        elements
          .map((element) => {
            const rect = element.getBoundingClientRect();
            return {
              label: (element.textContent ?? element.getAttribute('aria-label') ?? '').trim(),
              width: rect.width,
              height: rect.height,
            };
          })
          .filter((entry) => entry.width > 0 && Math.min(entry.width, entry.height) < 24),
      );
    expect(undersized).toEqual([]);
  });

  test('component pages render at their natural scale', async ({ page }) => {
    for (const pageId of [
      'controls-button',
      'forms-select',
      'status-feedback-notice',
      'terminal-composition',
    ] as const) {
      await page.goto(`/?lang=en#${pageId}`, { waitUntil: 'domcontentloaded' });
      const region = page.locator('[data-design-lab-region="specimen"]');
      await expect(region).toBeVisible();
      const scale = await region.evaluate((element) => ({
        zoom: getComputedStyle(element).zoom,
        fontSize: getComputedStyle(document.documentElement).fontSize,
      }));
      expect(scale.zoom, `${pageId} must not scale its specimen`).toBe('1');
      expect(Number.parseFloat(scale.fontSize), `${pageId} root size`).toBeCloseTo(16, 1);
    }
  });

  test('narrow tables scroll inside the port before short labels stack vertically', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    for (const lang of ['zh', 'en']) {
      await page.goto(`/frame?theme=light&lang=${lang}#data-display-table`);
      const table = page.locator('[data-data-display-table]').first();
      const team = table.locator('tbody tr').nth(1).locator('td').nth(1);
      await expect(team).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const lines = await team.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getClientRects().length;
      });
      expect(lines).toBe(1);
      const port = page.locator('.ui-table-region').first();
      await table.getByRole('button').first().scrollIntoViewIfNeeded();
      expect(await port.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        390,
      );
    }
  });

  test('React table corners follow the last row group rather than each body', async ({ page }) => {
    await page.goto('/react-fixture?theme=light&material=solid&lang=en&contract-fixtures=1');
    const table = page.locator('table[data-react-adapter="UiTable"]');
    const radius = await table.evaluate((node: HTMLTableElement) => {
      const row = node.createTBody().insertRow();
      row.insertCell().textContent = 'Review';
      const total = node.createTFoot().insertRow().insertCell();
      total.colSpan = node.rows[0]?.cells.length ?? 1;
      total.textContent = 'Total';
      return getComputedStyle(node).borderEndStartRadius;
    });
    expect(radius).not.toBe('0px');
    await expect(table.locator('tbody td:first-child').last()).toHaveCSS(
      'border-end-start-radius',
      '0px',
    );
    const footer = table.locator('tfoot td');
    await expect(footer).toHaveCSS('border-end-start-radius', radius);
    await expect(footer).toHaveCSS('border-end-end-radius', radius);
    await expect(footer).toHaveCSS('border-block-end-width', '0px');
    await expect(footer).toHaveCSS('box-shadow', 'none');
  });

  test('prose table captions stay outside the filtered plate', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#foundation-prose', {
      waitUntil: 'domcontentloaded',
    });
    const table = page.locator('[data-foundation-prose]').getByRole('table');
    await expect(table).toBeVisible();
    const geometry = await table.evaluate((element) => {
      const caption = element.querySelector('caption');
      const header = element.querySelector('thead th');
      const previous = element.previousElementSibling;
      if (!caption || !header) return null;
      const tableRect = element.getBoundingClientRect();
      const captionRect = caption.getBoundingClientRect();
      const previousRect = previous?.getBoundingClientRect();
      return {
        captionPosition: getComputedStyle(caption).position,
        captionBackground: getComputedStyle(caption).backgroundColor,
        captionWidth: captionRect.width,
        tableWidth: tableRect.width,
        captionTop: captionRect.top,
        captionBottom: captionRect.bottom,
        tableTop: tableRect.top,
        headerTop: header.getBoundingClientRect().top,
        previousBottom: previousRect?.bottom ?? null,
        backdropFilter: getComputedStyle(element).backdropFilter,
      };
    });
    expect(geometry, 'prose table must render a caption').not.toBeNull();
    // The caption is a label on the page, not a band inside the Glass plate:
    // its box ends above the table's filter and shadow box, while the reserved
    // block start keeps it clear of the previous block.
    expect(geometry?.captionPosition).toBe('absolute');
    expect(geometry?.captionBackground).toBe('rgba(0, 0, 0, 0)');
    expect(geometry?.captionWidth).toBeCloseTo(geometry?.tableWidth ?? 0, 1);
    expect(geometry?.captionBottom ?? 0).toBeLessThanOrEqual(geometry?.tableTop ?? 0);
    expect(geometry?.headerTop).toBeCloseTo(geometry?.tableTop ?? 0, 1);
    if (geometry?.previousBottom != null) {
      expect(geometry.previousBottom).toBeLessThanOrEqual((geometry.captionTop ?? 0) + 0.5);
    }
    expect(geometry?.backdropFilter).toContain('blur');
  });

  test('table captions sit above one rounded plate in previews and composition scenes', async ({
    page,
  }) => {
    for (const route of [
      '/?theme=light&lang=en#data-display-table',
      '/?theme=light&lang=en#composition-reading',
      '/?theme=light&lang=en#lab-consumer-parity',
    ]) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const region = page.locator('.ui-table-region').first();
      await expect(region).toBeVisible();
      const geometry = await region.evaluate((element) => {
        const table = element.querySelector('table');
        const caption = table?.querySelector('caption');
        const firstHeader = table?.querySelector('thead th:first-child');
        const lastFirst = table?.querySelector('tbody tr:last-child td:first-child');
        const lastLast = table?.querySelector('tbody tr:last-child td:last-child');
        if (!table || !caption || !firstHeader || !lastFirst || !lastLast) return null;
        return {
          portTopStart: getComputedStyle(element).borderTopLeftRadius,
          portBottomStart: getComputedStyle(element).borderBottomLeftRadius,
          portBottomEnd: getComputedStyle(element).borderBottomRightRadius,
          regionOverflow: getComputedStyle(element).overflowX,
          captionPosition: getComputedStyle(caption).position,
          captionBackground: getComputedStyle(caption).backgroundColor,
          gap: table.getBoundingClientRect().top - caption.getBoundingClientRect().bottom,
          topRadius: getComputedStyle(firstHeader).borderTopLeftRadius,
          bottomStart: getComputedStyle(lastFirst).borderBottomLeftRadius,
          bottomEnd: getComputedStyle(lastLast).borderBottomRightRadius,
        };
      });
      expect(geometry, `${route} must render a table caption`).not.toBeNull();
      // The scroll port repeats the plate radius so its clip owns the bottom
      // corners: a table cannot clip its own cell fills, and a square port leaves
      // their silhouette with right angles. The top corners stay square because
      // the caption occupies that band and a rounded clip would shave its first
      // glyph; the plate's own top corners sit below the band.
      expect(geometry?.portBottomStart, `${route} scroll port bottom-start`).toBe(
        geometry?.topRadius,
      );
      expect(geometry?.portBottomEnd, `${route} scroll port bottom-end`).toBe(geometry?.topRadius);
      expect(geometry?.portTopStart, `${route} caption band clearance`).toBe('0px');
      expect(geometry?.regionOverflow, `${route} scroll port clip`).toBe('auto');
      expect(geometry?.captionPosition, `${route} caption placement`).toBe('absolute');
      expect(geometry?.captionBackground, `${route} caption background`).toBe('rgba(0, 0, 0, 0)');
      expect(geometry?.gap ?? 0, `${route} caption clearance`).toBeGreaterThan(0);
      expect(geometry?.bottomStart, `${route} bottom-start corner`).toBe(geometry?.topRadius);
      expect(geometry?.bottomEnd, `${route} bottom-end corner`).toBe(geometry?.topRadius);
    }
  });
});

test('React adapters keep the shared control baseline', async ({ page }) => {
  await page.goto('/react-fixture?theme=light&lang=en', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-react-adapter="UiButton"]')).toBeVisible();

  const button = await box(page.locator('[data-react-adapter="UiButton"]'));
  expect(button.height).toBeCloseTo(36, 0);
  expect(button.paddingInline).toBeCloseTo(12, 0);
  expect(button.fontSize).toBeCloseTo(14, 0);
  expect(button.zoom).toBe('1');
  for (const selector of [
    '[data-react-adapter="UiAction"]',
    '[data-react-adapter="UiPopover"] .ui-popover__trigger',
    '[data-react-adapter="UiDropdownMenu"] .ui-dropdown-menu__trigger',
  ]) {
    const trigger = await box(page.locator(selector));
    expect(trigger.height, selector).toBe(button.height);
    expect(trigger.fontSize, selector).toBe(button.fontSize);
    expect(trigger.paddingInline, selector).toBe(button.paddingInline);
  }
  const icon = await box(page.locator('[data-react-adapter="UiIconButton"]'));
  expect(icon.width).toBe(button.height);
  expect(icon.height).toBe(button.height);

  const input = await box(page.locator('[data-react-adapter="UiInput"]'));
  expect(input.height).toBeCloseTo(40, 0);
  expect(input.fontSize).toBeCloseTo(14, 0);

  const segment = await box(
    page.locator('[data-react-adapter="UiSegmentedControl"] .ui-segmented-control__option').first(),
  );
  expect(segment.height).toBeCloseTo(32, 0);
});

test('the extended button palette keeps green, amber, and purple distinct in both themes', async ({
  page,
}) => {
  for (const theme of ['light', 'dark']) {
    await page.goto(`/react-fixture?theme=${theme}&lang=en`);
    for (const variant of ['success', 'warning', 'accent'] as const) {
      const button = page.locator(`[data-button-palette="${variant}"]`);
      await expect(button).toBeVisible();
      const { red, green, blue } = await button.evaluate((element) => {
        const fill = getComputedStyle(element).backgroundImage;
        const match = fill.match(/(?:color\(srgb |rgba?\()([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
        if (match === null) throw new Error(`Expected a colored fill, received ${fill}`);
        return { red: Number(match[1]), green: Number(match[2]), blue: Number(match[3]) };
      });
      if (variant === 'success') expect(green).toBeGreaterThan(Math.max(red, blue));
      else if (variant === 'warning') {
        expect(red).toBeGreaterThan(green);
        expect(green).toBeGreaterThan(blue);
      } else {
        expect(blue).toBeGreaterThan(red);
        expect(red).toBeGreaterThan(green);
      }
    }
  }
});

test('control surface scales step smoothly from medium to large without altering dock scales', async ({
  page,
}, testInfo) => {
  await page.goto('/frame?theme=light&lang=en#controls', {
    waitUntil: 'domcontentloaded',
  });
  const frameSurfaces = page.locator('#controls-surface .ui-control-surface');
  await expect(frameSurfaces.first()).toBeVisible();

  const scaleSamples = await frameSurfaces.evaluateAll((elements) =>
    elements.map((element) => ({
      text: element.textContent?.trim() ?? '',
      zoom: getComputedStyle(element).zoom,
    })),
  );
  const mediumFrame = scaleSamples.find((entry) => entry.text.includes('scale="md"'));
  const largeFrame = scaleSamples.find((entry) => entry.text.includes('scale="lg"'));
  expect(mediumFrame?.zoom).toBe('1.08');
  expect(largeFrame?.zoom).toBe('1.18');

  await page.goto('/frame?theme=light&lang=en#dock', { waitUntil: 'domcontentloaded' });
  const dockLocator = page.locator('[data-dock-specimen="standard"] .ui-dock');
  const dock = await box(dockLocator);
  expect(dock.zoom).toBe('1.1');
  const dockInsets = await dockLocator.evaluate((element) => {
    const style = getComputedStyle(element);
    const zoom = Number.parseFloat(style.zoom) || 1;
    const border = Number.parseFloat(style.borderLeftWidth) * zoom;
    const surfaceRect = element.getBoundingClientRect();
    const items = Array.from(element.querySelectorAll('.ui-navigation-item')).map((item) =>
      item.getBoundingClientRect(),
    );
    const first = items[0];
    if (!first) throw new Error('Missing dock navigation item');
    return {
      paddingLeft: Number.parseFloat(style.paddingLeft),
      left: first.left - (surfaceRect.left + border),
      top: first.top - (surfaceRect.top + border),
      bottom: surfaceRect.bottom - border - first.bottom,
    };
  });
  expect(dockInsets.paddingLeft).toBeCloseTo(6, 1);
  expect(dockInsets.left).toBeCloseTo(6 * 1.1, 0);
  expect(dockInsets.top).toBeCloseTo(6 * 1.1, 0);
  expect(dockInsets.bottom).toBeCloseTo(6 * 1.1, 0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?theme=light&lang=en#controls-surface', { waitUntil: 'domcontentloaded' });
  const specimenSurface = page.locator('#controls-surface .ui-control-surface');
  const firstItem = specimenSurface.locator('.ui-navigation-item').first();
  await expect(specimenSurface).toBeVisible();

  const mediumSurface = await box(specimenSurface);
  const mediumItem = await box(firstItem);
  expect(mediumSurface.zoom).toBe('1.08');
  expect(mediumItem.height).toBeCloseTo(32 * 1.08, 1);
  expect(mediumItem.fontSize).toBeCloseTo(14, 1);

  const surfaceInsets = await specimenSurface.evaluate((element) => {
    const style = getComputedStyle(element);
    const zoom = Number.parseFloat(style.zoom) || 1;
    const border = Number.parseFloat(style.borderLeftWidth) * zoom;
    const surfaceRect = element.getBoundingClientRect();
    const items = Array.from(element.querySelectorAll('.ui-navigation-item')).map((item) =>
      item.getBoundingClientRect(),
    );
    const first = items[0];
    const second = items[1];
    const last = items.at(-1);
    if (!first || !second || !last) throw new Error('Missing control-surface navigation items');
    return {
      paddingLeft: Number.parseFloat(style.paddingLeft),
      paddingTop: Number.parseFloat(style.paddingTop),
      left: first.left - (surfaceRect.left + border),
      right: surfaceRect.right - border - last.right,
      top: first.top - (surfaceRect.top + border),
      bottom: surfaceRect.bottom - border - first.bottom,
      gap: second.left - first.right,
    };
  });
  expect(surfaceInsets.paddingLeft).toBeCloseTo(4, 1);
  expect(surfaceInsets.paddingTop).toBeCloseTo(4, 1);
  expect(surfaceInsets.left).toBeCloseTo(4 * 1.08, 0);
  expect(surfaceInsets.right).toBeCloseTo(4 * 1.08, 0);
  expect(surfaceInsets.top).toBeCloseTo(4 * 1.08, 0);
  expect(surfaceInsets.bottom).toBeCloseTo(4 * 1.08, 0);
  expect(surfaceInsets.gap).toBeCloseTo(4 * 1.08, 0);

  const inspector = await showInspector(page, testInfo.project.name === 'mobile');
  await chooseOption(inspector, 'scale', 'Large');

  await expect.poll(async () => (await box(specimenSurface)).zoom).toBe('1.18');
  const largeSurface = await box(specimenSurface);
  const largeItem = await box(firstItem);
  expect(largeItem.height).toBeCloseTo(32 * 1.18, 1);
  expect(largeItem.fontSize).toBeCloseTo(14, 1);
  expect(largeSurface.height).toBeGreaterThan(mediumSurface.height);
});

for (const fixture of [
  { framework: 'Vue', path: '/frame?theme=light&lang=en#layout-primitives' },
  { framework: 'React', path: '/react-fixture?theme=light&lang=en&contract-fixtures=1' },
]) {
  test(`${fixture.framework} readers retain card order and can use the layout at each breakpoint`, async ({
    page,
  }) => {
    await page.goto(fixture.path, { waitUntil: 'domcontentloaded' });
    const root = page.locator('[data-contract-layout]');
    const fixed = root.locator('[data-contract-layout-fixed]');
    const auto = root.locator('[data-contract-layout-auto]');
    const stack = root.locator('[data-contract-layout-stack]');
    await expect(fixed.getByRole('button')).toHaveCount(3);
    const stressTile = auto.locator(':scope > *').last();
    const previousText = await stressTile.evaluate((el) => {
      const node = el.lastElementChild ?? el;
      const original = node.textContent;
      node.textContent = 'UnbrokenLayoutIdentifier'.repeat(3);
      return original;
    });
    for (const width of [320, 767, 768, 769, 1279, 1280, 1281, 1440, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      // Some engines reserve a native scrollbar on the frame document, so
      // their media query viewport can be narrower than window.innerWidth.
      const matches = await page.evaluate(() => ({
        md: matchMedia('(min-width: 48rem)').matches,
        xl: matchMedia('(min-width: 80rem)').matches,
      }));
      await expect
        .poll(() =>
          fixed.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
        )
        .toBe(matches.xl ? 3 : matches.md ? 2 : 1);
      await expect(stack).toHaveCSS('flex-direction', matches.md ? 'row' : 'column');
      const noOverflow = await auto.evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
      expect(noOverflow).toBe(true);
    }
    await stressTile.evaluate((el, value) => {
      (el.lastElementChild ?? el).textContent = value;
    }, previousText);
    await fixed.getByRole('button').first().focus();
    await page.keyboard.press('Tab');
    await expect(fixed.getByRole('button').nth(1)).toBeFocused();
    await expect(root).toHaveCSS('box-shadow', 'none');
  });
}

for (const fixture of [
  { framework: 'Vue', path: '/frame?theme=light&lang=en#layout-split-pane' },
  { framework: 'React', path: '/react-fixture?theme=light&lang=en&contract-fixtures=1' },
]) {
  test(`${fixture.framework} split pane resizes via pointer and keyboard, clamps minimums, restores on Enter/double-click, and stacks narrowly`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(fixture.path, { waitUntil: 'domcontentloaded' });
    const splitRoot = page.locator('[data-contract-split-pane-root]').first();
    await expect(splitRoot).toBeVisible();
    const separator = splitRoot.getByRole('separator');
    await expect(separator).toBeVisible();
    await expect(separator).toHaveAttribute('aria-valuenow', '38');

    await separator.focus();
    await page.keyboard.press('ArrowRight');
    await expect(separator).toHaveAttribute('aria-valuenow', '42');
    await page.keyboard.press('End');
    await expect(separator).toHaveAttribute('aria-valuenow', '75');
    await page.keyboard.press('Home');
    await expect(separator).toHaveAttribute('aria-valuenow', '20');
    await page.keyboard.press('Enter');
    await expect(separator).toHaveAttribute('aria-valuenow', '38');

    // Enter updates the ratio before the grid transition finishes moving the separator.
    await separator.hover();
    const rootBox = await splitRoot.boundingBox();
    expect(rootBox).not.toBeNull();
    if (rootBox) {
      await page.mouse.down();
      await page.mouse.move(rootBox.x + rootBox.width * 0.62, rootBox.y + rootBox.height / 2);
      await page.mouse.up();
      const afterDrag = Number(await separator.getAttribute('aria-valuenow'));
      expect(afterDrag).toBeGreaterThanOrEqual(55);
      expect(afterDrag).toBeLessThanOrEqual(70);

      await separator.dblclick();
      await expect(separator).toHaveAttribute('aria-valuenow', '38');
    }

    if (fixture.framework === 'React') {
      await page.setViewportSize({ width: 520, height: 900 });
      await expect(separator).toBeHidden();
      await page.setViewportSize({ width: 1280, height: 900 });
      await expect(separator).toBeVisible();
      await expect(separator).toHaveAttribute('aria-valuenow', '38');
    }
  });
}

test('Vue split pane keeps the top and bottom ratio and applies horizontal stack thresholds @desktop-baseline', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/?theme=light&lang=en#layout-split-pane', { waitUntil: 'domcontentloaded' });
  const example = page.locator('#layout-split-pane [data-contract-split-pane]');
  const root = example.locator('[data-contract-split-pane-root]');
  const divider = root.locator('.ui-split-pane__handle');
  const orientation = example.locator('[data-contract-split-orientation]');
  const stack = example.locator('[data-contract-split-stack]');
  const settle = () =>
    expect
      .poll(() => example.evaluate((element) => element.getAnimations({ subtree: true }).length))
      .toBe(0);
  await expect(divider).toBeVisible();

  await stack.getByRole('radio').nth(2).click();
  await expect(divider).toBeHidden();
  await settle();
  await stack.getByRole('radio').nth(1).click();
  await expect(divider).toBeVisible();
  await settle();

  await orientation.getByRole('radio').nth(1).click();
  await expect(divider).toBeVisible();
  await settle();
  await expect(stack.getByRole('radio').first()).toBeDisabled();
  await expect(example.locator('[data-split-stack-hint]')).toBeVisible();

  const geometry = await root.evaluate((element) => {
    const style = getComputedStyle(element);
    const panes = Array.from(element.querySelectorAll('.ui-split-pane__pane')).map((pane) =>
      pane.getBoundingClientRect(),
    );
    const handle = element.querySelector('.ui-split-pane__handle')?.getBoundingClientRect();
    const rootBox = element.getBoundingClientRect();
    const gap = Number.parseFloat(style.rowGap) || 0;
    const available = rootBox.height - (handle?.height ?? 0) - gap * 2;
    const primary = panes[0];
    const secondary = panes[1];
    if (!primary || !secondary) throw new Error('Missing split pane geometry');
    return {
      height: rootBox.height,
      primaryRatio: primary.height / available,
      sameWidth: Math.abs(primary.width - secondary.width) <= 1,
      primaryBottom: primary.bottom,
      secondaryTop: secondary.top,
    };
  });
  expect(geometry.height).toBeCloseTo(352, 0);
  expect(geometry.primaryRatio).toBeCloseTo(0.38, 2);
  expect(geometry.sameWidth).toBe(true);
  expect(geometry.secondaryTop).toBeGreaterThan(geometry.primaryBottom);
});

test('Vue layout primitives hide children outside the container visibility range @desktop-baseline', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/frame?theme=light&lang=en#layout-primitives', {
    waitUntil: 'domcontentloaded',
  });
  const sandbox = page.locator('[data-contract-layout-sandbox]');
  const showFromMd = sandbox.locator('[data-nv-container-show-from="md"]');
  const hideFromMd = sandbox.locator('[data-nv-container-hide-from="md"]');
  await expect(showFromMd).toBeVisible();
  await expect(hideFromMd).toBeHidden();

  await sandbox
    .locator('input[type="range"]')
    .first()
    .evaluate((element, value) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      setter?.call(element, value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    }, '30');

  await expect(showFromMd).toBeHidden();
  await expect(hideFromMd).toBeVisible();
});
