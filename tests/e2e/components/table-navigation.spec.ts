import { adapters, expect, test, themes } from '../../support/e2e';

for (const theme of themes) {
  test(`Glass headers cover rows only when pinned (${theme})`, async ({ page }) => {
    // Size the scrollport before mount so a resize animation cannot reset the scroll.
    await page.addInitScript(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync('#data-display-data-table [data-ui-table-region] { max-height: 110px; }');
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    });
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
    const port = table.locator('..');
    await port.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    expect(await port.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await expect(band).toHaveCSS('background-color', /^rgb\(/);
  });
}

for (const adapter of adapters) {
  test(`${adapter.name}: long tables share one backdrop while scrolling`, async ({ page }) => {
    await page.goto(adapter.url('light', 'data-display'));
    const table = page.locator('[data-contract-rows]');
    const body = table.locator('tbody');
    await body.evaluate((element) => {
      const row = element.querySelector('tr');
      if (!row) throw new Error('Missing table row');
      const cell = row.querySelector('td');
      if (!cell) throw new Error('Missing table cell');
      cell.innerHTML =
        '<span class="ui-avatar material-role-control">AB</span><span class="ui-badge">Active</span>';
      for (let i = 1; i < 50; i++) element.append(row.cloneNode(true));
    });
    const last = body.locator('tr').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    const plates = body.locator('.ui-avatar, .ui-badge');
    await expect(plates).toHaveCount(100);
    expect(
      await plates.evaluateAll((nodes) =>
        nodes.every((node) => getComputedStyle(node).backdropFilter === 'none'),
      ),
    ).toBe(true);
    await last.evaluate((row) => row.setAttribute('data-neoverse-material', 'glass'));
    await expect(last.locator('.ui-avatar')).toHaveCSS('backdrop-filter', /blur\(/);
    await expect(plates.first()).toHaveCSS('backdrop-filter', 'none');
  });

  test(`${adapter.name}: readers can change columns and use actions as the table narrows and widens`, async ({
    page,
  }) => {
    await page.goto(adapter.url('light', 'data-display').replace('lang=en', 'lang=zh'));
    const table = page.locator('[data-contract-rows]');
    const port = table.locator('..');
    const headings = table.getByRole('columnheader');
    const cells = table.getByRole('cell');
    const action = table.getByRole('button');
    await expect(action).toBeVisible();
    await port.evaluate((element) => {
      element.style.inlineSize = '248px';
    });
    await expect(table.locator('thead')).toHaveCSS('clip-path', 'inset(50%)');
    for (const columns of [4, 3, 4]) {
      await expect(headings).toHaveCount(columns);
      await expect(cells).toHaveCount(columns);
      const names = await headings.allTextContents();
      const layout = await cells.evaluateAll((nodes) =>
        nodes.map((node) => ({
          label: getComputedStyle(node, '::before').content,
          top: node.getBoundingClientRect().top,
          bottom: node.getBoundingClientRect().bottom,
        })),
      );
      for (const [index, name] of names.entries()) {
        expect(layout[index]?.label).toContain(name.trim());
      }
      // Firefox reports adjacent cell edges with sub-pixel rounding differences.
      for (const [index, cell] of layout.entries()) {
        const previous = layout[index - 1];
        if (!previous) continue;
        // Only the trailing action shares a line with its status.
        if (index === columns - 1) expect(cell.top).toBeCloseTo(previous.top);
        else expect(cell.top - previous.bottom).toBeGreaterThan(-0.01);
      }
      expect(await port.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
      await action.focus();
      await expect(action).toBeFocused();
      await action.press('Space');
    }
    await expect(cells).toHaveCount(3);
    await page.setViewportSize({ width: 1600, height: 900 });
    await port.evaluate((element) => {
      element.style.inlineSize = '900px';
      element.style.maxInlineSize = 'none';
    });
    await expect(table.locator('thead')).toHaveCSS('clip-path', 'none');
    await expect(cells.first()).toHaveCSS('display', 'table-cell');
    const tops = await cells.evaluateAll((nodes) =>
      nodes.map((cell) => cell.getBoundingClientRect().top),
    );
    expect(new Set(tops).size).toBe(1);
    await expect(action).toBeFocused();
  });

  test(`${adapter.name}: readers move only to available adjacent results with the keyboard`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto(adapter.url('dark', 'data-display'));
    const nav = page.locator('[data-contract-cursor]');
    const buttons = nav.getByRole('button');
    const previous = buttons.first();
    const next = buttons.last();
    const status = nav.getByRole('status');
    const result = page.locator('[data-contract-rows]').getByRole('cell').first();
    await expect(nav).toHaveAccessibleName(/\S/);
    await expect(buttons).toHaveCount(2);
    await expect(previous).toBeDisabled();
    await expect(next).toHaveAccessibleName(/\S/);
    await expect(status).toHaveText(/\D+1$/);
    await next.press('Enter');
    await expect(status).toHaveText(/\D+2$/);
    await expect(previous).toBeEnabled();
    await expect(next).toBeEnabled();
    const middle = await result.innerText();
    await next.press('Space');
    await expect(status).toHaveText(/\D+3$/);
    await expect(next).toBeDisabled();
    await expect(result).not.toHaveText(middle);
    await previous.press('Enter');
    await expect(status).toHaveText(/\D+2$/);
    await expect(result).toHaveText(middle);
    await expect(buttons).toHaveCount(2);
  });
}
