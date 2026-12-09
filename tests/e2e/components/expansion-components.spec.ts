import { expect, test } from '../../support/e2e';
import { showInspector } from '../../support/playground';

test.describe('Phase C expansion components and composition patterns', () => {
  test('UiTree supports keyboard expand, collapse, and selection in Design Lab', async ({
    page,
  }) => {
    await page.goto('/?theme=light&lang=en#data-display-tree', { waitUntil: 'domcontentloaded' });
    const container = page.locator('[data-specimen-tree]');
    await expect(container).toBeVisible();

    const docsItem = container.locator('[data-tree-id="docs"]');
    await docsItem.focus();
    await expect(docsItem).toHaveAttribute('aria-expanded', 'false');
    await docsItem.press('ArrowRight');
    await expect(docsItem).toHaveAttribute('aria-expanded', 'true');
    await expect(container.locator('[data-tree-id="architecture"]')).toBeVisible();

    await container.locator('[data-tree-id="architecture"] .ui-tree__row').click();
    await expect(container.locator('[data-tree-readout]')).toContainText('architecture');

    await docsItem.focus();
    await docsItem.press('ArrowLeft');
    await expect(docsItem).toHaveAttribute('aria-expanded', 'false');
  });

  test('UiCarousel navigates slides via controls, indicators, and keyboard', async ({ page }) => {
    await page.goto('/?theme=light&lang=en#data-display-carousel', {
      waitUntil: 'domcontentloaded',
    });
    const container = page.locator('[data-specimen-carousel]');
    await expect(container).toBeVisible();

    await container.getByRole('button', { name: 'Next slide' }).click();
    await expect(container.locator('[data-carousel-readout]')).toContainText('2');

    const viewport = container.locator('.ui-carousel__viewport');
    await viewport.focus();
    await viewport.press('End');
    await expect(container.locator('[data-carousel-readout]')).toContainText('4');

    await container.locator('.ui-carousel__dot').first().click();
    await expect(container.locator('[data-carousel-readout]')).toContainText('1');
  });

  test('UiFileUpload validates file types, renders errors, and supports item removal @desktop-baseline', async ({
    page,
  }) => {
    await page.goto('/?theme=light&lang=en#forms-file-upload', { waitUntil: 'domcontentloaded' });
    const container = page.locator('[data-specimen-file-upload]');
    await expect(container).toBeVisible();

    const fileInput = container.locator('input[type="file"]');
    await fileInput.setInputFiles([
      { name: 'rejected.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('bad') },
      { name: 'upload-checks.md', mimeType: 'text/markdown', buffer: Buffer.from('# Hello') },
    ]);

    await expect(container.locator('.ui-file-upload__errors')).toContainText('rejected.exe');
    await expect(container.locator('.ui-file-upload__list')).toContainText('upload-checks.md');

    await container.getByRole('button', { name: 'Remove upload-checks.md' }).click();
    await expect(container.locator('.ui-file-upload__list')).not.toContainText('upload-checks.md');
  });

  test('UiSpinner block mode fills and centers its line in the Design Lab', async ({
    page,
  }, testInfo) => {
    await page.goto('/?theme=light&lang=en#status-feedback-spinner', {
      waitUntil: 'domcontentloaded',
    });
    const spinner = page.locator('#status-feedback-spinner .ui-spinner');
    await expect(spinner).toBeVisible();
    const read = () =>
      spinner.evaluate((element) => ({
        width: element.getBoundingClientRect().width,
        parentWidth: element.parentElement?.getBoundingClientRect().width ?? 0,
        justify: getComputedStyle(element).justifyContent,
      }));
    const inline = await read();
    expect(inline.width).toBeLessThan(inline.parentWidth * 0.75);
    expect(inline.justify).toBe('normal');

    const inspector = await showInspector(page, testInfo.project.name === 'mobile');
    await inspector.locator('[data-specimen-control="block"]').getByRole('switch').press('Space');

    // The block switch replays size motion, so sample the geometry only after
    // the line has actually filled instead of at the first growth frame.
    await expect
      .poll(async () => {
        const current = await read();
        return current.parentWidth - current.width;
      })
      .toBeLessThan(1);
    const block = await read();
    expect(block.width).toBeGreaterThan(inline.parentWidth * 0.8);
    expect(block.justify).toBe('center');
  });

  test('React runtime fixture renders UiTree, UiCarousel, and UiFileUpload interactively @desktop-baseline', async ({
    page,
  }) => {
    await page.goto('/react-fixture?theme=light&lang=en', { waitUntil: 'domcontentloaded' });
    const section = page.locator('[data-phase-c-fixture]');
    await expect(section).toBeVisible();
    await expect(section.locator('[data-react-adapter="UiTree"]')).toBeVisible();
    await expect(section.locator('[data-react-adapter="UiCarousel"]')).toBeVisible();
    await expect(section.locator('[data-react-adapter="UiFileUpload"]')).toBeVisible();

    await section
      .locator('[data-react-adapter="UiCarousel"]')
      .getByRole('button', { name: 'Next slide' })
      .click();
    await expect(
      section.locator('[data-react-adapter="UiCarousel"] [data-active="true"]'),
    ).toHaveAttribute('aria-label', 'Frosted');
  });

  test('Phase C composition scenes render without overlap, clipping, or misalignment', async ({
    page,
  }) => {
    const hashes = [
      'composition-data-management',
      'composition-forms-auth',
      'composition-media-gallery',
      'composition-workspace-layout',
      'composition-settings-panel',
    ] as const;

    const overlaps = (
      a: { left: number; right: number; top: number; bottom: number },
      b: { left: number; right: number; top: number; bottom: number },
    ) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;

    for (const hash of hashes) {
      await page.goto(`/?theme=light&lang=en#${hash}`, { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, hash).toBeLessThanOrEqual(2);
    }

    // Workspace layout: header separated from body, no right-edge overflow, non-overlapping sidebar & split panes
    await page.goto('/?theme=light&lang=en#composition-workspace-layout', {
      waitUntil: 'domcontentloaded',
    });
    const workspaceBoxes = await page.evaluate(() => {
      const scene = document.querySelector('[data-composition-scene="workspace-layout"]');
      const header = scene?.querySelector('[data-workspace-header]')?.getBoundingClientRect();
      const body = scene?.querySelector('.ui-app-shell__body')?.getBoundingClientRect();
      const sidebar = scene?.querySelector('[data-workspace-sidebar]')?.getBoundingClientRect();
      const primary = scene
        ?.querySelector('[data-workspace-pane="primary"]')
        ?.getBoundingClientRect();
      const secondary = scene
        ?.querySelector('[data-workspace-pane="secondary"]')
        ?.getBoundingClientRect();
      const bounds = scene?.getBoundingClientRect();
      if (!bounds || !header || !body || !sidebar || !primary || !secondary) return null;
      return {
        bounds: { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom },
        header: { left: header.left, right: header.right, top: header.top, bottom: header.bottom },
        body: { left: body.left, right: body.right, top: body.top, bottom: body.bottom },
        sidebar: {
          left: sidebar.left,
          right: sidebar.right,
          top: sidebar.top,
          bottom: sidebar.bottom,
        },
        primary: {
          left: primary.left,
          right: primary.right,
          top: primary.top,
          bottom: primary.bottom,
        },
        secondary: {
          left: secondary.left,
          right: secondary.right,
          top: secondary.top,
          bottom: secondary.bottom,
        },
      };
    });
    expect(workspaceBoxes).not.toBeNull();
    if (workspaceBoxes) {
      expect(workspaceBoxes.header.right).toBeLessThanOrEqual(workspaceBoxes.bounds.right + 1);
      expect(workspaceBoxes.body.top - workspaceBoxes.header.bottom).toBeGreaterThanOrEqual(12);
      expect(overlaps(workspaceBoxes.sidebar, workspaceBoxes.primary)).toBe(false);
      expect(overlaps(workspaceBoxes.primary, workspaceBoxes.secondary)).toBe(false);
    }

    // Data management: filter controls do not overlap each other
    await page.goto('/?theme=light&lang=en#composition-data-management', {
      waitUntil: 'domcontentloaded',
    });
    const filterBoxes = await page.evaluate(() => {
      const primary = document.querySelector('[data-filter-primary]');
      const secondary = document.querySelector('[data-filter-secondary]');
      if (!primary || !secondary) return null;
      const toBox = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      };
      return {
        primaryRect: toBox(primary),
        secondaryRect: toBox(secondary),
        primaryChildren: Array.from(primary.children, toBox),
      };
    });
    expect(filterBoxes).not.toBeNull();
    if (filterBoxes) {
      expect(overlaps(filterBoxes.primaryRect, filterBoxes.secondaryRect)).toBe(false);
      for (let i = 0; i < filterBoxes.primaryChildren.length; i += 1) {
        for (let j = i + 1; j < filterBoxes.primaryChildren.length; j += 1) {
          const first = filterBoxes.primaryChildren[i];
          const second = filterBoxes.primaryChildren[j];
          if (first && second) expect(overlaps(first, second)).toBe(false);
        }
      }
    }

    // Forms & Settings: paired cards stay non-overlapping and align top/bottom when side by side
    for (const [hash, selector] of [
      ['composition-forms-auth', '[data-forms-panel]'],
      ['composition-settings-panel', '[data-settings-card]'],
    ] as const) {
      await page.goto(`/?theme=light&lang=en#${hash}`, { waitUntil: 'domcontentloaded' });
      const cards = await page.evaluate((sel) => {
        return Array.from(document.querySelectorAll(sel), (el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        });
      }, selector);
      expect(cards, hash).toHaveLength(2);
      const [first, second] = cards;
      if (first && second) {
        expect(overlaps(first, second), hash).toBe(false);
        if (Math.abs(first.top - second.top) <= 2) {
          expect(Math.abs(first.bottom - second.bottom), hash).toBeLessThanOrEqual(2);
        }
      }
    }
  });
});
