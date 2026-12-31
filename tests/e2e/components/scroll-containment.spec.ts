import { adapters, expect, test } from '../../support/e2e';

test.describe('navigation and segmented control scrollbar containment', () => {
  for (const adapter of adapters) {
    test(`${adapter.name}: a fitting segmented control adds no scroll to its surrounding scroller`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(
        adapter.name === 'Vue'
          ? '/frame?theme=light&material=glass&lang=en#controls'
          : adapter.url('light', 'controls'),
      );
      await page.evaluate(() => document.fonts.ready);
      const results = await page.evaluate(() => {
        const maxScroll = (element: Element, horizontal: boolean): number => {
          if (horizontal) {
            element.scrollLeft = 9999;
            const value = element.scrollLeft;
            element.scrollLeft = 0;
            return value;
          }
          element.scrollTop = 9999;
          const value = element.scrollTop;
          element.scrollTop = 0;
          return value;
        };
        const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
        return (async () => {
          const seen = new Set<string>();
          const samples: HTMLElement[] = [];
          for (const el of document.querySelectorAll<HTMLElement>('.ui-segmented-control')) {
            if (el.closest('.ui-control-surface__group') || el.getBoundingClientRect().width < 20)
              continue;
            const key = `${el.dataset.variant}:${el.dataset.surface}`;
            if (seen.has(key)) continue;
            seen.add(key);
            samples.push(el);
          }
          const rows: Array<{
            key: string;
            maxSL: number;
            maxST: number;
            pseudoOutside: number;
            neighborOverlap: number;
          }> = [];
          for (const source of samples) {
            const box = source.getBoundingClientRect();
            const host = document.createElement('div');
            host.style.cssText =
              'position:fixed;left:8px;top:8px;z-index:99999;display:flex;flex-direction:column;align-items:flex-start;overflow:auto;padding:0;border:0;';
            host.style.width = `${box.width}px`;
            host.style.height = `${box.height}px`;
            const clone = source.cloneNode(true) as HTMLElement;
            host.append(clone);
            document.body.append(host);
            await sleep(40);
            const maxSL = maxScroll(host, true);
            const maxST = maxScroll(host, false);
            const cr = clone.getBoundingClientRect();
            let pseudoOutside = 0;
            let neighborOverlap = 0;
            const buttons = [
              ...clone.querySelectorAll<HTMLElement>('.ui-segmented-control__option'),
            ];
            buttons.forEach((button, index) => {
              const pseudo = getComputedStyle(button, '::before');
              if (pseudo.content === 'none' || pseudo.position === 'static') return;
              const br = button.getBoundingClientRect();
              const bl = Number.parseFloat(getComputedStyle(button).borderLeftWidth) || 0;
              const brWidth = Number.parseFloat(getComputedStyle(button).borderRightWidth) || 0;
              const bt = Number.parseFloat(getComputedStyle(button).borderTopWidth) || 0;
              const bb = Number.parseFloat(getComputedStyle(button).borderBottomWidth) || 0;
              const left = br.left + bl + (Number.parseFloat(pseudo.left) || 0);
              const right = br.right - brWidth - (Number.parseFloat(pseudo.right) || 0);
              const top = br.top + bt + (Number.parseFloat(pseudo.top) || 0);
              const bottom = br.bottom - bb - (Number.parseFloat(pseudo.bottom) || 0);
              pseudoOutside = Math.max(
                pseudoOutside,
                cr.left - left,
                right - cr.right,
                cr.top - top,
                bottom - cr.bottom,
              );
              const next = buttons[index + 1];
              if (next && Math.abs(next.getBoundingClientRect().top - br.top) < 2) {
                neighborOverlap = Math.max(
                  neighborOverlap,
                  right - next.getBoundingClientRect().left,
                );
              }
            });
            rows.push({
              key: `${clone.dataset.variant}:${clone.dataset.surface}`,
              maxSL,
              maxST,
              pseudoOutside,
              neighborOverlap,
            });
            host.remove();
          }
          return rows;
        })();
      });
      expect(results.length, 'standalone segmented specimens render').toBeGreaterThan(2);
      for (const row of results) {
        expect(row.maxSL, `${row.key} horizontal scroll`).toBeLessThanOrEqual(1);
        expect(row.maxST, `${row.key} vertical scroll`).toBeLessThanOrEqual(1);
        if (hasTouch) {
          expect(row.pseudoOutside, `${row.key} touch area outside control`).toBeLessThanOrEqual(
            0.5,
          );
          expect(row.neighborOverlap, `${row.key} touch area over neighbour`).toBeLessThanOrEqual(
            0.5,
          );
        }
      }
    });
  }

  test('narrow tabs scroll inside their list instead of widening the page or drifting vertically', async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/frame?theme=light&material=solid&lang=en#data-display');
    await page.evaluate(() => document.fonts.ready);
    const lists = page.locator('.ui-tabs__list:visible');
    const count = await lists.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const list = lists.nth(index);
      await expect
        .poll(() => list.evaluate((node) => node.scrollHeight - node.clientHeight))
        .toBeLessThanOrEqual(1);
    }
    if (hasTouch) {
      const firstList = lists.first();
      await firstList.getByRole('tab').last().click();
      expect(await firstList.evaluate((node) => node.scrollTop)).toBe(0);
    }

    const narrow = await page.evaluate(() => {
      const source = [...document.querySelectorAll<HTMLElement>('.ui-tabs--stretch')].find(
        (node) => node.getBoundingClientRect().width > 20,
      );
      if (!source) throw new Error('Missing tabs specimen');
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:0;top:0;display:grid;width:356px;padding:16px;';
      const innerGrid = document.createElement('div');
      innerGrid.style.cssText = 'display:grid;gap:8px;';
      const clone = source.cloneNode(true) as HTMLElement;
      innerGrid.append(clone);
      host.append(innerGrid);
      document.body.append(host);
      const list = clone.querySelector<HTMLElement>('.ui-tabs__list');
      if (!list) throw new Error('Missing cloned tab list');
      const before = {
        innerW: innerGrid.getBoundingClientRect().width,
        listClientW: list.clientWidth,
        listScrollW: list.scrollWidth,
      };
      clone.style.setProperty('--neoverse-tabs-tab-font-size', '2.25rem');
      const after = {
        innerW: innerGrid.getBoundingClientRect().width,
        listClientW: list.clientWidth,
        listScrollW: list.scrollWidth,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
      host.remove();
      return { before, after };
    });
    expect(narrow.before.innerW).toBeLessThanOrEqual(325);
    expect(narrow.before.listClientW).toBeLessThanOrEqual(325);
    expect(narrow.after.innerW).toBeLessThanOrEqual(325);
    expect(narrow.after.listClientW).toBeLessThanOrEqual(325);
    expect(narrow.after.listScrollW).toBeGreaterThan(narrow.after.listClientW);
    expect(narrow.after.pageOverflow).toBeLessThanOrEqual(1);
  });

  for (const adapter of adapters) {
    test(`${adapter.name}: a breadcrumb inside a scroll container adds neither horizontal nor vertical bars`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(
        adapter.name === 'Vue'
          ? '/frame?theme=light&material=solid&lang=en#controls'
          : '/react-fixture?theme=light&lang=en',
      );
      await page.evaluate(() => document.fonts.ready);
      const breadcrumb = page.locator('.ui-breadcrumb:visible').first();
      await expect(breadcrumb).toBeVisible();
      const results = await breadcrumb.evaluate((source) => {
        const maxScroll = (element: Element, horizontal: boolean): number => {
          if (horizontal) {
            element.scrollLeft = 9999;
            const value = element.scrollLeft;
            element.scrollLeft = 0;
            return value;
          }
          element.scrollTop = 9999;
          const value = element.scrollTop;
          element.scrollTop = 0;
          return value;
        };
        const out: Array<{
          dir: string;
          posSL: number;
          negSL: number;
          maxST: number;
          labelOffset: number;
        }> = [];
        for (const dir of ['ltr', 'rtl']) {
          const host = document.createElement('div');
          host.setAttribute('dir', dir);
          host.style.cssText = `position:fixed;left:40px;top:40px;display:block;overflow:auto;padding:0;border:0;width:200px;z-index:99999;direction:${dir};`;
          const clone = source.cloneNode(true) as HTMLElement;
          host.append(clone);
          document.body.append(host);
          const posSL = maxScroll(host, true);
          host.scrollLeft = -9999;
          const negSL = host.scrollLeft;
          const maxST = maxScroll(host, false);
          host.scrollLeft = 0;
          host.scrollTop = 0;
          const hr = host.getBoundingClientRect();
          const label = clone.querySelector<HTMLElement>(
            '.ui-breadcrumb__label, .ui-breadcrumb__current',
          );
          if (!label) throw new Error('Missing breadcrumb label');
          const lr = label.getBoundingClientRect();
          const labelOffset = dir === 'ltr' ? lr.left - hr.left : hr.right - lr.right;
          out.push({ dir, posSL, negSL, maxST, labelOffset });
          host.remove();
        }
        return out;
      });
      for (const row of results) {
        expect(Math.abs(row.posSL), `${row.dir} positive horizontal scroll`).toBeLessThanOrEqual(1);
        expect(Math.abs(row.negSL), `${row.dir} negative horizontal scroll`).toBeLessThanOrEqual(1);
        expect(row.maxST, `${row.dir} vertical scroll`).toBeLessThanOrEqual(1);
        expect(Math.abs(row.labelOffset), `${row.dir} label alignment`).toBeLessThanOrEqual(1);
      }
    });
  }

  for (const adapter of adapters) {
    test(`${adapter.name}: pagination never adds horizontal scroll or overlaps neighbour buttons`, async ({
      page,
      hasTouch,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(
        adapter.name === 'Vue'
          ? '/frame?theme=light&material=solid&lang=en#data-display'
          : adapter.url('light'),
      );
      await page.evaluate(() => document.fonts.ready);
      const results = await page.evaluate(() => {
        const maxScroll = (element: Element, horizontal: boolean): number => {
          if (horizontal) {
            element.scrollLeft = 9999;
            const value = element.scrollLeft;
            element.scrollLeft = 0;
            return value;
          }
          element.scrollTop = 9999;
          const value = element.scrollTop;
          element.scrollTop = 0;
          return value;
        };
        const out: Array<{ maxSL: number; maxST: number; neighborOverlap: number }> = [];
        const samples = [...document.querySelectorAll<HTMLElement>('.ui-pagination')]
          .filter((node) => node.getBoundingClientRect().width > 20)
          .slice(0, 3);
        for (const source of samples) {
          const box = source.getBoundingClientRect();
          const host = document.createElement('div');
          host.style.cssText =
            'position:fixed;left:8px;top:8px;z-index:99999;display:flex;flex-direction:column;align-items:flex-start;overflow:auto;padding:0;border:0;';
          host.style.width = `${box.width}px`;
          host.style.height = `${box.height}px`;
          const clone = source.cloneNode(true) as HTMLElement;
          host.append(clone);
          document.body.append(host);
          const maxSL = maxScroll(host, true);
          const maxST = maxScroll(host, false);
          const buttons = [...clone.querySelectorAll<HTMLElement>('.ui-pagination__button')];
          let neighborOverlap = 0;
          buttons.forEach((button, index) => {
            const pseudo = getComputedStyle(button, '::before');
            if (pseudo.content === 'none' || pseudo.position === 'static') return;
            const br = button.getBoundingClientRect();
            const brWidth = Number.parseFloat(getComputedStyle(button).borderRightWidth) || 0;
            const right = br.right - brWidth - (Number.parseFloat(pseudo.right) || 0);
            const next = buttons[index + 1];
            if (next && Math.abs(next.getBoundingClientRect().top - br.top) < 2) {
              neighborOverlap = Math.max(
                neighborOverlap,
                right - next.getBoundingClientRect().left,
              );
            }
          });
          out.push({ maxSL, maxST, neighborOverlap });
          host.remove();
        }
        return out;
      });
      expect(results.length).toBeGreaterThan(0);
      for (const row of results) {
        expect(row.maxSL).toBeLessThanOrEqual(1);
        expect(row.maxST).toBeLessThanOrEqual(1);
        if (hasTouch) expect(row.neighborOverlap).toBeLessThanOrEqual(0.5);
      }
    });
  }

  for (const adapter of adapters) {
    for (const material of ['glass', 'frosted']) {
      test(`${adapter.name}: collapsed ${material} sidebar links fill the rail and accept taps outside the icon`, async ({
        page,
        hasTouch,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const url = adapter.url('light', 'navigation-sidebar');
        await page.goto(url.replace('?', `?material=${material}&`));
        const sidebar = page.locator(
          adapter.name === 'Vue'
            ? '#navigation-sidebar .ui-sidebar'
            : '[data-react-adapter="UiSidebar"]',
        );
        await sidebar.getByRole('button', { expanded: true }).click();
        const track = sidebar.locator('.ui-sidebar__nav');
        const link = track.locator('a[href*="sidebar=projects"]');
        const square = track.locator('a[href*="sidebar=members"]');
        await link.scrollIntoViewIfNeeded();
        const rail = await track.evaluate((nav) => {
          const style = getComputedStyle(nav);
          return {
            width:
              nav.clientWidth -
              Number.parseFloat(style.paddingLeft) -
              Number.parseFloat(style.paddingRight),
            overflow: nav.scrollWidth - nav.clientWidth,
          };
        });
        const row = await link.boundingBox();
        const icon = await link.locator('.ui-action__leading').boundingBox();
        const compact = await square.boundingBox();
        if (!row || !icon || !compact) throw new Error('Missing sidebar link or icon');
        expect(rail.overflow).toBe(0);
        expect(row.width).toBeCloseTo(rail.width, 0);
        expect(compact.width).toBeCloseTo(compact.height, 0);
        expect(row.width).toBeGreaterThanOrEqual(compact.width);
        const inset = icon.x - row.x;
        expect(inset).toBeCloseTo((row.width - icon.width) / 2, 0);
        expect(icon.y - row.y).toBeCloseTo((row.height - icon.height) / 2, 0);
        expect(inset).toBeGreaterThan(0);
        const position = { x: inset / 2, y: row.height / 2 };
        if (hasTouch) await link.tap({ position });
        else await link.click({ position });
        await expect(page).toHaveURL(/[?&]sidebar=projects\b/);
        await expect(link).toHaveAttribute('aria-current', 'page');
        const plate = track.locator('.ui-navigation-selection');
        await expect.poll(() => plate.boundingBox()).toEqual(await link.boundingBox());
      });
    }
  }

  test('sidebar navigation never mounts or reveals a horizontal scrollbar', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/frame?theme=light&material=solid&lang=en#composition');
    const sidebar = page.locator('.ui-sidebar:visible').first();
    await expect(sidebar).toBeVisible();
    const readState = () =>
      sidebar.evaluate((root) => {
        const maxScroll = (element: Element, horizontal: boolean): number => {
          if (horizontal) {
            element.scrollLeft = 9999;
            const value = element.scrollLeft;
            element.scrollLeft = 0;
            return value;
          }
          element.scrollTop = 9999;
          const value = element.scrollTop;
          element.scrollTop = 0;
          return value;
        };

        const nav = root.querySelector<HTMLElement>('.ui-sidebar__nav');
        if (!nav?.parentElement) throw new Error('Missing sidebar scrollport');
        const maxSL = maxScroll(nav, true);
        return {
          overflowX: getComputedStyle(nav).overflowX,
          maxSL,
          horizontalRails: nav.parentElement.querySelectorAll(
            ':scope > .ui-scrollbar-origin .ui-scrollbar[data-orientation="horizontal"]',
          ).length,
        };
      });
    const initial = await readState();
    expect(['clip', 'hidden']).toContain(initial.overflowX);
    expect(initial.horizontalRails).toBe(0);
    expect(initial.maxSL).toBeLessThanOrEqual(1);
    const toggle = sidebar.locator('.ui-sidebar__toggle');
    await toggle.click();
    await expect
      .poll(() =>
        sidebar.evaluate(
          (root) =>
            new Promise<number>((resolve) => {
              const width = root.getBoundingClientRect().width;
              requestAnimationFrame(() => {
                requestAnimationFrame(() =>
                  resolve(Math.abs(root.getBoundingClientRect().width - width)),
                );
              });
            }),
        ),
      )
      .toBe(0);
    const afterToggle = await readState();
    expect(afterToggle.horizontalRails).toBe(0);
    expect(afterToggle.maxSL).toBeLessThanOrEqual(1);
  });

  test('command results never mount a horizontal scrollbar', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/react-fixture?theme=light&lang=en&contract-fixtures=1');
    await page.locator('[data-contract-command-trigger]').click();
    const list = page.locator('dialog.ui-command[open] .ui-command__list');
    await expect(list).toBeVisible();
    const state = await list.evaluate((node) => {
      const maxScroll = (element: Element, horizontal: boolean): number => {
        if (horizontal) {
          element.scrollLeft = 9999;
          const value = element.scrollLeft;
          element.scrollLeft = 0;
          return value;
        }
        element.scrollTop = 9999;
        const value = element.scrollTop;
        element.scrollTop = 0;
        return value;
      };

      const maxSL = maxScroll(node, true);
      return {
        overflowX: getComputedStyle(node).overflowX,
        maxSL,
        horizontalRails: (node.parentElement ?? node).querySelectorAll(
          ':scope > .ui-scrollbar-origin .ui-scrollbar[data-orientation="horizontal"]',
        ).length,
      };
    });
    expect(['clip', 'hidden']).toContain(state.overflowX);
    expect(state.horizontalRails).toBe(0);
    expect(state.maxSL).toBeLessThanOrEqual(1);
  });

  test('long unbroken menu labels wrap instead of creating a horizontal scrollbar', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/frame?theme=light&material=glass&lang=en#overlays');
    const trigger = page.locator('.ui-dropdown-menu__trigger:visible').first();
    await trigger.click();
    const panel = page.locator('.ui-dropdown-menu__panel:visible').first();
    await expect(panel).toBeVisible();
    const dropdown = await panel.evaluate((node) => {
      const maxScroll = (element: Element, horizontal: boolean): number => {
        if (horizontal) {
          element.scrollLeft = 9999;
          const value = element.scrollLeft;
          element.scrollLeft = 0;
          return value;
        }
        element.scrollTop = 9999;
        const value = element.scrollTop;
        element.scrollTop = 0;
        return value;
      };

      const item = node.querySelector<HTMLElement>('.ui-dropdown-menu__item');
      const label = item?.querySelector<HTMLElement>('.ui-dropdown-menu__label');
      let injected: HTMLElement | undefined;
      if (label && item) {
        const copy = item.cloneNode(true) as HTMLElement;
        const copyLabel = copy.querySelector<HTMLElement>('.ui-dropdown-menu__label');
        if (copyLabel) copyLabel.textContent = `https://example.com/${'segment'.repeat(16)}`;
        node.append(copy);
        injected = copy;
      }
      const maxSL = maxScroll(node, true);
      const horizontalRails = node.querySelectorAll(
        '.ui-scrollbar[data-orientation="horizontal"]',
      ).length;
      injected?.remove();
      return { maxSL, horizontalRails, injectedLabel: Boolean(label) };
    });
    expect(dropdown.injectedLabel).toBe(true);
    expect(dropdown.horizontalRails).toBe(0);
    expect(dropdown.maxSL).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');

    const zone = page.locator('[data-context-menu-zone]:visible').first();
    await zone.scrollIntoViewIfNeeded();
    const box = await zone.boundingBox();
    if (!box) throw new Error('Missing context menu zone');
    await page.mouse.click(box.x + 24, box.y + 16, { button: 'right' });
    const contextMenu = page.locator('.ui-context-menu:visible').first();
    await expect(contextMenu).toBeVisible();
    const context = await contextMenu.evaluate((node) => {
      const maxScroll = (element: Element, horizontal: boolean): number => {
        if (horizontal) {
          element.scrollLeft = 9999;
          const value = element.scrollLeft;
          element.scrollLeft = 0;
          return value;
        }
        element.scrollTop = 9999;
        const value = element.scrollTop;
        element.scrollTop = 0;
        return value;
      };

      const label = node.querySelector<HTMLElement>('.ui-context-menu__label');
      let injected: HTMLElement | undefined;
      const item = label?.closest<HTMLElement>('.ui-context-menu__item');
      if (item) {
        const clone = item.cloneNode(true) as HTMLElement;
        const cloneLabel = clone.querySelector<HTMLElement>('.ui-context-menu__label');
        if (cloneLabel) cloneLabel.textContent = `https://example.com/${'segment'.repeat(16)}`;
        node.append(clone);
        injected = clone;
      }
      const maxSL = maxScroll(node, true);
      const horizontalRails = node.querySelectorAll(
        '.ui-scrollbar[data-orientation="horizontal"]',
      ).length;
      injected?.remove();
      return { maxSL, horizontalRails };
    });
    expect(context.horizontalRails).toBe(0);
    expect(context.maxSL).toBeLessThanOrEqual(1);
  });
});
