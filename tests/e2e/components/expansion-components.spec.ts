import type { Locator } from '@playwright/test';
import { measureContrast } from '../../support/contrast';
import { adapters, colorPixels, expect, test, themes } from '../../support/e2e';
import { expectGlassRim } from '../../support/material';
import { showInspector } from '../../support/playground';

async function expectCurrentSlide(carousel: Locator, index: number) {
  const slide = carousel.locator('.ui-carousel__slide').nth(index);
  // A controlled value can change before the scroller reaches its snap point.
  await expect
    .poll(() =>
      slide.evaluate((element) => {
        const viewport = element.parentElement;
        if (!viewport) throw new Error('Missing carousel viewport');
        return Math.abs(
          element.getBoundingClientRect().left - viewport.getBoundingClientRect().left,
        );
      }),
    )
    .toBeLessThan(1);
  await expect(slide).toHaveAttribute('data-active', 'true');
  await expect(carousel.locator('.ui-carousel__dot').nth(index)).toHaveAttribute(
    'aria-current',
    'true',
  );
}

test.describe('Phase C expansion components and composition patterns', () => {
  for (const adapter of adapters) {
    const vue = adapter.name === 'Vue';
    const treeSelector = vue ? '[data-specimen-tree]' : '[data-react-adapter="UiTree"]';
    const uploadSelector = vue
      ? '[data-specimen-file-upload]'
      : '[data-react-adapter="UiFileUpload"]';
    const specimenUrl = (hash: string) =>
      vue ? `/?theme=light&lang=en#${hash}` : adapter.url('light');

    test(`${adapter.name}: keyboard users can expand a tree branch, select its first child and collapse it`, async ({
      page,
    }) => {
      await page.goto(specimenUrl('data-display-tree'));
      const tree = page.locator(treeSelector);
      const branch = tree.locator('[data-tree-id="docs"]');
      const child = branch.getByRole('treeitem').first();
      await expect(branch).toHaveAttribute('aria-expanded', 'false');
      await branch.press('ArrowRight');
      await expect(branch).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('ArrowRight');
      await expect(child).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(child).toHaveAttribute('aria-selected', 'true');
      await expect(tree.getByRole('treeitem', { selected: true })).toHaveCount(1);
      if (vue) await expect(tree.locator('[data-tree-readout]')).toContainText('architecture');
      await page.keyboard.press('ArrowLeft');
      await expect(branch).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await expect(branch).toHaveAttribute('aria-expanded', 'false');
      await expect(child).toBeHidden();
    });

    test(`${adapter.name}: tree branches animate both ways and preserve selection under the pointer`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light', 'data-display-tree'));
      const tree = page.locator(treeSelector);
      const branch = tree.locator('[data-tree-id="docs"]');
      const toggle = branch.locator('.ui-tree__toggle').first();
      const child = branch.getByRole('treeitem').first();
      const row = child.locator('.ui-tree__row');
      const selection = await tree
        .locator('[aria-selected="true"] > .ui-tree__row')
        .evaluate((node) => getComputedStyle(node).backgroundColor);

      await branch.evaluate((node) => {
        node.style.setProperty('--neoverse-motion-state-duration', '3s');
        node.style.setProperty('--neoverse-motion-state-easing', 'linear');
      });
      const height = () => branch.evaluate((node) => node.getBoundingClientRect().height);
      const sampleAndFinish = () =>
        branch.evaluate(async (node) => {
          const group = node.querySelector(':scope > .ui-tree__group');
          const disclosure = group?.getAnimations().find(({ effect }) => {
            if (!(effect instanceof KeyframeEffect)) return false;
            return effect.getKeyframes().some((key) => 'height' in key);
          });
          if (!disclosure?.effect) throw new Error('Missing tree branch height animation');
          // Seek the actual disclosure, then let its cleanup restore natural layout.
          disclosure.currentTime = Number(disclosure.effect.getTiming().duration) / 2;
          const sample = node.getBoundingClientRect().height;
          disclosure.finish();
          await disclosure.finished;
          return sample;
        });
      const closed = await height();
      await toggle.click();
      await expect(branch).toBeFocused();
      const opening = await sampleAndFinish();
      const open = await height();
      expect(opening).toBeGreaterThan(closed);
      expect(opening).toBeLessThan(open);

      await row.click();
      await expect(child).toBeFocused();
      await expect(child).toHaveAttribute('aria-selected', 'true');
      await expect(row).toHaveCSS('outline-style', 'none');
      await expect(row).toHaveCSS('background-color', selection);
      await page.keyboard.press('ArrowLeft');
      await expect(branch).toBeFocused();
      await expect(branch.locator(':scope > .ui-tree__row')).toHaveCSS('outline-style', 'solid');
      await page.keyboard.press('ArrowLeft');
      await expect(branch).toHaveAttribute('aria-expanded', 'false');
      await expect(child).toHaveCount(0);
      const closing = await sampleAndFinish();
      expect(closing).toBeGreaterThan(closed);
      expect(closing).toBeLessThan(open);
      await expect.poll(height).toBe(closed);

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await toggle.click();
      expect(await height()).toBe(open);
      await toggle.click();
      expect(await height()).toBe(closed);
    });

    test(`${adapter.name}: UiCarousel keeps the requested slide aligned when resized mid-scroll`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(specimenUrl('data-display-carousel'));
      const carousel = page.locator(
        vue ? '[data-specimen-carousel]' : '[data-react-adapter="UiCarousel"]',
      );
      const viewport = carousel.locator('.ui-carousel__viewport');
      const next = carousel.locator('.ui-carousel__control').last();
      const width = () => viewport.evaluate((node) => node.clientWidth);

      for (const [index, size] of [
        [1, 'calc(100% - 32px)'],
        [2, ''],
      ] as const) {
        const before = await width();
        // Reflow after the browser starts scrolling, independent of font cache timing.
        await viewport.evaluate((node, inlineSize) => {
          node.addEventListener(
            'scroll',
            () => {
              node.style.inlineSize = inlineSize;
            },
            { once: true },
          );
        }, size);
        await next.click();
        await expect.poll(width).not.toBe(before);
        await expectCurrentSlide(carousel, index);
      }
    });

    test(`${adapter.name}: UiCarousel wraps from the fourth slide and keeps the active slide in view`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(specimenUrl('data-display-carousel'));
      const carousel = page.locator(
        vue ? '[data-specimen-carousel]' : '[data-react-adapter="UiCarousel"]',
      );
      const controls = carousel.locator('.ui-carousel__control');
      const viewport = carousel.locator('.ui-carousel__viewport');
      const dots = carousel.locator('.ui-carousel__dot');
      const targets = () =>
        dots.evaluateAll((items) => {
          const origin = items[0]?.parentElement?.getBoundingClientRect();
          if (!origin) throw new Error('Missing page indicators');
          return items.map((item) => {
            const box = item.getBoundingClientRect();
            return [box.left - origin.left, box.top - origin.top, box.width, box.height];
          });
        });
      await expect(dots.first()).toBeVisible();
      const initial = await targets();
      await carousel.getByRole('button', { name: 'Next slide', exact: true }).click();
      await expectCurrentSlide(carousel, 1);
      await expect(carousel.locator('[data-active="true"]')).toHaveAccessibleName('Frosted');
      await viewport.press('End');
      await expectCurrentSlide(carousel, 3);
      expect(await targets()).toEqual(initial);
      await controls.last().click();
      await expectCurrentSlide(carousel, 0);
      if (vue) {
        await expect(carousel.locator('[data-carousel-readout]')).toContainText('1');
      }

      await controls.first().click();
      await expectCurrentSlide(carousel, 3);
      await dots.first().click();
      await expectCurrentSlide(carousel, 0);

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await viewport.hover();
      await page.mouse.wheel(await viewport.evaluate((node) => node.clientWidth), 0);
      await expectCurrentSlide(carousel, 1);
      await controls.last().click();
      await expectCurrentSlide(carousel, 2);
    });

    test(`${adapter.name}: removing uploads moves the next row, returns focus and folds the final gap`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(specimenUrl('forms-file-upload'));
      const upload = page.locator(uploadSelector);
      const trigger = upload.locator('.ui-file-upload__dropzone');
      const list = upload.locator('.ui-file-upload__list');
      const rows = list.getByRole('listitem');
      await expect(rows).toHaveCount(2);
      await list.evaluate((element) => {
        element.style.setProperty('--neoverse-motion-spatial-duration', '3s');
        element.style.setProperty('--neoverse-motion-spatial-easing', 'steps(1, jump-both)');
      });
      const height = () => list.evaluate((element) => element.getBoundingClientRect().height);
      const offset = () =>
        rows.last().evaluate((row) => {
          const list = row.parentElement;
          if (!list) throw new Error('Missing file list');
          return row.getBoundingClientRect().top - list.getBoundingClientRect().top;
        });
      const full = await height();
      const start = await offset();
      await rows.first().getByRole('button').press('Enter');
      await expect(trigger).toBeFocused();
      await expect(rows).toHaveCount(1);
      await expect.poll(height).toBeLessThan(full);
      const moving = await offset();
      await list.evaluate((element) => {
        for (const animation of element.getAnimations({ subtree: true })) animation.finish();
      });
      expect(moving).toBeLessThan(start);
      expect(moving).toBeGreaterThan(await offset());

      const single = await height();
      await rows.getByRole('button').press('Enter');
      await expect(trigger).toBeFocused();
      await expect(upload.getByRole('list')).toHaveCount(0);
      await expect.poll(height).toBeLessThan(single);
      expect(await height()).toBeGreaterThan(0);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect.poll(height).toBe(0);
    });

    test(`${adapter.name}: single uploads refuse batches @desktop-baseline`, async ({ page }) => {
      await page.goto(specimenUrl('forms-file-upload'));
      await page.locator('[data-specimen-control="multiple"]').getByRole('switch').press('Space');
      const upload = page.locator(uploadSelector);
      const input = upload.locator('input[type="file"]');
      await expect(input).toHaveJSProperty('multiple', false);
      const rows = upload.getByRole('list').getByRole('listitem');
      const existing = await rows.allTextContents();
      expect(existing).toHaveLength(2);
      for (const type of ['image/png', 'text/plain']) {
        await upload.locator('.ui-file-upload__dropzone').evaluate((zone, type) => {
          const dataTransfer = new DataTransfer();
          dataTransfer.items.add(new File(['a'], 'new.png', { type: 'image/png' }));
          dataTransfer.items.add(new File(['b'], 'other', { type }));
          zone.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true }));
        }, type);
        await expect(upload.getByRole('alert')).toHaveText('File limit: 1');
        await expect(rows).toHaveText(existing);
      }
      await input.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.alloc(1) });
      await expect(upload.getByRole('alert')).toHaveCount(0);
      await expect(rows).toHaveText([/a\.png/]);
      await input.setInputFiles([]);
      await expect(rows).toHaveText([/a\.png/]);
    });

    test(`${adapter.name}: file selection reports rejected files and keeps existing uploads after removal @desktop-baseline`, async ({
      page,
    }) => {
      await page.goto(specimenUrl('forms-file-upload'));
      const upload = page.locator(uploadSelector);
      const list = upload.getByRole('list');
      await expect(list).toBeVisible();
      const existing = await list.getByRole('listitem').allTextContents();
      const [picker] = await Promise.all([
        page.waitForEvent('filechooser'),
        upload.locator('.ui-file-upload__dropzone').click(),
      ]);
      await picker.setFiles([
        { name: 'rejected.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('bad') },
        { name: 'upload-checks.md', mimeType: 'text/markdown', buffer: Buffer.from('# Hello') },
      ]);
      await expect(upload.getByRole('alert')).toContainText('rejected.exe');
      await expect(list).not.toContainText('rejected.exe');
      const accepted = list.getByRole('listitem').filter({ hasText: 'upload-checks.md' });
      await expect(accepted).toBeVisible();
      await accepted.getByRole('button', { name: 'Remove upload-checks.md' }).click();
      await expect(list.getByRole('listitem')).toHaveText(existing);
    });
  }

  test('UiSpinner keeps its glyph and label centered in inline and block previews', async ({
    page,
  }, testInfo) => {
    await page.goto('/?theme=light&lang=en#status-feedback-spinner', {
      waitUntil: 'domcontentloaded',
    });
    const spinner = page.locator('#status-feedback-spinner .ui-spinner');
    await expect(spinner).toBeVisible();
    const read = () =>
      spinner.evaluate((element) => {
        const preview = element.parentElement?.getBoundingClientRect();
        const glyph = element.querySelector('svg')?.getBoundingClientRect();
        const label = element.querySelector('.ui-spinner__label')?.getBoundingClientRect();
        if (!preview || !glyph || !label) throw new Error('Missing spinner preview content');
        return {
          width: element.getBoundingClientRect().width,
          parentWidth: preview.width,
          contentWidth: label.right - glyph.left,
          offset: Math.abs(glyph.left + label.right - preview.left - preview.right) / 2,
          alignment: Math.abs(glyph.top + glyph.bottom - label.top - label.bottom) / 2,
        };
      });
    const inline = await read();
    expect(inline.width).toBeLessThan(inline.parentWidth * 0.75);
    expect(inline.offset).toBeLessThan(1);
    expect(inline.alignment).toBeLessThan(1);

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
    expect(block.offset).toBeLessThan(1);
    expect(block.alignment).toBeLessThan(1);
    await expect(spinner).toHaveCSS('outline-style', 'dashed');
    await expect(spinner).not.toHaveCSS('outline-style', 'dashed');

    await inspector.locator('[data-specimen-control="block"]').getByRole('switch').press('Space');
    // The inline layout takes effect while size motion still holds the wider box.
    await expect(spinner).toHaveCSS('justify-content', 'center');
    expect((await read()).offset).toBeLessThan(1);
    await expect
      .poll(async () => {
        const current = await read();
        return Math.abs(current.width - current.contentWidth);
      })
      .toBeLessThan(1);
    expect((await read()).offset).toBeLessThan(1);
  });

  test('UiSpinner styles stay visible and stop moving under reduced motion', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/react-fixture?theme=dark&contract-fixtures=1');
    const glyphs = page.locator('[data-react-adapter="UiSpinner"] [role="status"] svg');
    await expect(glyphs).toHaveCount(5);
    const movingGlyphs = () =>
      glyphs.evaluateAll(
        (nodes) => nodes.filter((node) => node.getAnimations({ subtree: true }).length > 0).length,
      );
    await expect.poll(movingGlyphs).toBe(5);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(movingGlyphs).toBe(0);
    for (const glyph of await glyphs.all()) {
      await expect(glyph).toBeVisible();
      const bounds = await glyph.evaluate((node: SVGSVGElement) => node.getBBox().width);
      expect(bounds).toBeGreaterThan(0);
    }
  });

  for (const theme of themes) {
    test(`uploads and carousel controls borrow Frosted panels without losing their fill (${theme}) @desktop-baseline @chromium-materials`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/react-fixture?theme=${theme}&material=frosted&lang=en`);
      const section = page.locator('[data-phase-c-fixture]');
      const drop = section.locator('.ui-file-upload__dropzone');
      const row = section.locator('.ui-file-upload__item').first();
      const arrow = section.locator('.ui-carousel__control').last();
      const parts = [drop, row, arrow];
      for (const material of ['solid', 'glass', 'frosted']) {
        await section.evaluate((node, value) => {
          node.setAttribute('data-neoverse-material', value);
        }, material);
        await expect(row).toHaveCSS('border-top-width', '0px');
        await expect(drop).toHaveCSS('border-top-style', 'dashed');
        for (const part of parts) {
          const frosted = part === arrow ? /blur\(18px\)/ : /blur\(16px\)/;
          const other = material === 'glass' ? /blur\(12px\)/ : 'none';
          await expect(part).toHaveCSS('backdrop-filter', material === 'frosted' ? frosted : other);
          if (material === 'glass' && part !== drop) await expectGlassRim(part);
        }
        if (material === 'glass') {
          const fills = await page.evaluate(measureContrast, [
            { fill: '.ui-file-upload__item' },
            { fill: '.ui-carousel__control' },
          ]);
          expect(fills.length).toBeGreaterThanOrEqual(3);
          for (const sample of fills) {
            expect(sample.ratio, sample.selector).toBeGreaterThan(1.05);
          }
        }
        const samples = await page.evaluate(measureContrast, [
          '.ui-file-upload__name',
          '.ui-file-upload__details',
          '.ui-file-upload__action',
        ]);
        expect(samples.length).toBeGreaterThanOrEqual(3);
        for (const sample of samples) {
          expect(sample.ratio, `${material} ${sample.selector}`).toBeGreaterThanOrEqual(4.5);
        }
      }

      await section.evaluate((node) => {
        node.removeAttribute('data-neoverse-material');
        node.classList.add('material-role-panel');
      });
      await expect(section).toHaveCSS('backdrop-filter', /blur\(30px\)/);
      for (const part of parts) {
        await expect(part).toHaveCSS('backdrop-filter', 'none');
        await expect(part).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      }

      await section.evaluate((node) => node.classList.remove('material-role-panel'));
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
      });
      for (const part of parts) {
        await expect(part).toHaveCSS('backdrop-filter', 'none');
        const fill = await part.evaluate((node) => getComputedStyle(node).backgroundColor);
        const [pixel] = await colorPixels(page, [fill]);
        expect(pixel?.[3]).toBe(255);
      }
      await cdp.send('Emulation.setEmulatedMedia', { features: [] });
      await expect(arrow).toHaveCSS('backdrop-filter', /blur\(18px\)/);
      await page.emulateMedia({ forcedColors: 'active' });
      for (const part of parts) await expect(part).toHaveCSS('backdrop-filter', 'none');
    });
  }

  test('filtering from a later page preserves selection and offers a way out of empty results', async ({
    page,
  }) => {
    await page.goto('/?lang=en#composition-data-management');
    const scene = page.locator('[data-composition-scene="data-management"]');
    const search = scene.locator('[data-filter-primary] input');
    const row = scene.locator('tbody tr').first();
    await row.getByRole('checkbox').check();
    const next = scene.locator('.ui-data-table__pager button').last();
    await expect(next).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    await expectGlassRim(next);
    await next.click();
    await expect(row).toContainText('UiCarousel');
    await search.fill('zzz');
    await expect(scene.getByRole('table')).toBeHidden();
    await scene.locator('.ui-empty-state').getByRole('button').click();
    await expect(search).toBeFocused();
    await expect(row).toContainText('UiSplitPane');
    await expect(row.getByRole('checkbox')).toBeChecked();
  });

  test('sign-in corrections clear inline errors and continue to the next local step', async ({
    page,
  }) => {
    await page.goto('/?lang=en#composition-forms-auth');
    const scene = page.locator('[data-composition-scene="forms-auth"]');
    const signIn = scene.getByRole('tabpanel', { name: 'Sign in' });
    const password = signIn.locator('input[type="password"]');
    await password.fill('short');
    await password.press('Enter');
    await expect(password).toHaveAttribute('aria-invalid', 'true');
    await expect(scene.getByRole('alert')).toBeVisible();
    await password.fill('sample-only');
    await expect(password).not.toHaveAttribute('aria-invalid', 'true');
    await expect(scene.getByRole('alert')).toBeHidden();
    await password.press('Enter');
    const codeTab = scene.getByRole('tab', { name: 'Code' });
    await expect(codeTab).toBeFocused();
    await codeTab.press('ArrowLeft');
    await expect(password).toHaveValue('sample-only');
    await page.keyboard.press('ArrowRight');
    const digits = scene
      .getByRole('tabpanel', { name: 'Code' })
      .locator('input[inputmode="numeric"]');
    await expect(digits.first()).toBeVisible();
    await page.setViewportSize({ width: 320, height: 800 });
    await expect(digits.last()).toBeInViewport();
    for (const digit of await digits.all()) await digit.click({ trial: true });
    expect(await scene.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(
      1,
    );
    await digits.first().pressSequentially('123456');
    await scene.getByRole('button', { name: 'Verify and continue' }).click();
    await expect(scene.getByRole('tab', { name: 'Files' })).toBeFocused();
    await expect(scene.getByRole('tabpanel', { name: 'Files' }).getByRole('button')).toBeVisible();
    await scene.locator('[data-forms-panel="status"] button').click();
    await expect(password).toHaveValue('');
  });

  test('settings restore a valid export and reject invalid ranges without losing the preview', async ({
    page,
  }) => {
    await page.goto('/?lang=en#composition-settings-panel');
    const scene = page.locator('[data-composition-scene="settings-panel"]');
    const choices = scene.getByRole('radio');
    const download = scene.locator('a[download]');
    const defaults = await download.getAttribute('href');
    if (!defaults) throw new Error('Missing settings download');
    await choices.last().click();
    await scene.locator('summary', { hasText: 'Restore settings from a file' }).click();
    const file = scene.locator('input[type="file"]');
    const send = (text: string) =>
      file.setInputFiles({
        name: 'test.json',
        mimeType: 'application/json',
        buffer: Buffer.from(text),
      });
    const saved = decodeURIComponent(defaults.slice(defaults.indexOf(',') + 1));
    await send(JSON.stringify({ ...JSON.parse(saved), budgetWindow: [75, 20] }));
    await expect(scene.getByRole('status')).toContainText('Your settings have not changed.');
    await expect(choices.last()).toBeChecked();
    await send(saved);
    await expect(choices.first()).toBeChecked();
    await expect(download).toHaveAttribute('href', defaults);
  });

  test('selecting a workspace example updates the details and opens the matching page', async ({
    page,
  }) => {
    await page.goto('/?lang=en#composition-workspace-layout');
    const scene = page.locator('[data-composition-scene="workspace-layout"]');
    await scene.locator('[data-tree-id="motion"]').click();
    const entry = scene.getByRole('button', { name: 'Presence presets' });
    await entry.click();
    await expect(entry).toHaveAttribute('aria-current', 'page');
    const row = await entry.evaluate((node) => {
      const bounds = node.getBoundingClientRect();
      const label = node.querySelector('.ui-navigation-item__label')?.getBoundingClientRect();
      const marker = node.querySelector('.ui-navigation-item__indicator')?.getBoundingClientRect();
      if (!label || !marker) throw new Error('Missing selected example label or marker');
      return {
        vertical: marker.height > marker.width,
        markerBeforeLabel: marker.right <= label.left,
        startGap: label.left - bounds.left,
        endGap: bounds.right - label.right,
      };
    });
    expect(row.vertical && row.markerBeforeLabel).toBe(true);
    expect(row.startGap).toBeLessThan(row.endGap);
    const details = scene.locator('[data-workspace-pane="secondary"]');
    await expect(details.getByRole('heading')).toHaveText(await entry.innerText());
    await details.getByRole('link').click();
    await expect(page).toHaveURL(/#foundation-motion-presence$/);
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
      const scene = page.locator('[data-composition-scene]');
      await expect(scene).toBeVisible();
      const overflow = await scene.evaluate((element) =>
        Math.max(
          element.scrollWidth - element.clientWidth,
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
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

    // The two sections share a panel and align when there is room for both.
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
