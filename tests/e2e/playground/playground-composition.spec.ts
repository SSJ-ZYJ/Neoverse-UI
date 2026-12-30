import { expect, test } from '@playwright/test';
import { expectNoPageOverflow } from '../../support/e2e';
import {
  chooseOption,
  showInspector,
  switchToChinese,
  usesDrawers,
} from '../../support/playground';

test('Control Cluster applies workspace presets and resets the live controls in place', async ({
  page,
}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.goto('/?lang=en&theme=light#composition-control-cluster');
  const surface = page.locator('#composition-control-cluster [data-composition-surface]');
  const mode = surface.getByRole('radiogroup');
  const status = surface.locator('[data-specimen-status]');
  const root = await surface.elementHandle();
  const segments = await mode.elementHandle();
  await expect(surface).toHaveCSS('padding', '16px');
  await expect(mode.getByRole('radio', { checked: true })).toHaveText('Focus');
  await expect(status).toBeVisible();

  const inspector = await showInspector(page, mobile);
  const preset = inspector.locator('[data-specimen-control="preset"]').getByRole('combobox');
  const modeEditor = inspector.locator('[data-specimen-control="mode"]').getByRole('combobox');
  await expect(preset).toHaveText('Default Workspace');
  await chooseOption(inspector, 'preset', 'Compact Workspace');
  await expect(surface).toHaveCSS('padding', '8px');
  await expect(surface).toHaveAttribute('data-surface', 'auto');
  await expect(status).toHaveCount(0);
  await expect(modeEditor).toHaveText('Review');
  await expect(mode.getByRole('radio', { checked: true, includeHidden: mobile })).toHaveText(
    'Review',
  );

  await chooseOption(inspector, 'mode', 'Focus');
  await inspector
    .locator('[data-specimen-control="showStatus"]')
    .getByRole('switch')
    .press('Space');
  if (mobile) await page.keyboard.press('Escape');
  await expect(status).toBeVisible();
  const focus = mode.getByRole('radio', { name: 'Focus' });
  await expect(focus).toBeChecked();
  await focus.press('End');
  await expect(mode.getByRole('radio', { name: 'Archive' })).toBeFocused();
  await showInspector(page, mobile);
  await expect(modeEditor).toHaveText('Archive');
  await inspector.getByRole('button', { name: 'Reset specimen' }).press('Enter');
  await expect(preset).toHaveText('Compact Workspace');
  await expect(modeEditor).toHaveText('Review');
  if (mobile) await page.keyboard.press('Escape');
  await expect(mode.getByRole('radio', { checked: true })).toHaveText('Review');
  await expect(status).toHaveCount(0);
  expect(await surface.evaluate((node, previous) => node === previous, root)).toBe(true);
  expect(await mode.evaluate((node, previous) => node === previous, segments)).toBe(true);
});

test('Floating Toolbar changes its layout without scaling buttons and restores the compact preset', async ({
  page,
}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.goto('/?lang=en&theme=dark#composition-floating-toolbar');
  const toolbar = page.locator('#composition-floating-toolbar [data-composition-surface]');
  const group = toolbar.getByRole('radiogroup');
  const actions = toolbar.locator('[data-specimen-extra-actions]');
  const coreAction = toolbar.getByRole('button', { name: 'Next artwork' });
  const root = await toolbar.elementHandle();
  const initialButton = await coreAction.boundingBox();
  const initialToolbar = await toolbar.boundingBox();
  await expect(actions).toBeVisible();
  await expect(group.getByRole('radio', { name: 'Canvas' })).toBeChecked();
  const image = page.locator('#composition-floating-toolbar figure img');
  const first = await image.getAttribute('src');
  await coreAction.click();
  await expect(image).not.toHaveAttribute('src', first ?? '');
  await expect(actions.getByRole('link')).toHaveAttribute(
    'href',
    (await image.getAttribute('src')) ?? '',
  );

  const inspector = await showInspector(page, mobile);
  await chooseOption(inspector, 'preset', 'Compact Toolbar');
  await expect(toolbar).toHaveCSS('padding', '8px');
  await expect(toolbar).toHaveAttribute('data-surface', 'auto');
  await expect(actions).toHaveCount(0);
  if (mobile) await page.keyboard.press('Escape');
  await expect(group.getByRole('radio', { name: 'Inspect' })).toBeChecked();
  expect((await coreAction.boundingBox())?.width).toBe(initialButton?.width);
  expect((await toolbar.boundingBox())?.height).toBeLessThan(initialToolbar?.height ?? 0);
  await expectNoPageOverflow(page);
  await group.getByRole('radio', { name: 'History' }).click();

  await showInspector(page, mobile);
  const mode = inspector.locator('[data-specimen-control="mode"]').getByRole('combobox');
  await expect(mode).toHaveText('History');
  await chooseOption(inspector, 'mode', 'Canvas');
  await inspector
    .locator('[data-specimen-control="showActions"]')
    .getByRole('switch')
    .press('Space');
  if (mobile) await page.keyboard.press('Escape');
  await expect(actions).toBeVisible();
  await expect(group.getByRole('radio', { name: 'Canvas' })).toBeChecked();
  await showInspector(page, mobile);
  await inspector.getByRole('button', { name: 'Reset specimen' }).press('Enter');
  if (mobile) await page.keyboard.press('Escape');
  await expect(actions).toHaveCount(0);
  await expect(group.getByRole('radio', { name: 'Inspect' })).toBeChecked();
  expect(await toolbar.evaluate((node, previous) => node === previous, root)).toBe(true);
});

test('Project Card presets change the rendered content and keep progress accessible', async ({
  page,
}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.goto('/?lang=en&theme=light#composition-project-card');
  const card = page.locator('#composition-project-card [data-composition-surface]');
  const progress = card.getByRole('progressbar', { name: 'Delivery' });
  const summary = card.locator('[data-specimen-project-summary]');
  const actions = card.locator('[data-specimen-extra-actions]');
  const status = card.locator('[data-specimen-status]');
  const printed = card.locator('[data-specimen-progress-value]');
  const root = await card.elementHandle();
  const bar = await progress.elementHandle();
  await expect(summary).toBeVisible();
  await expect(actions).toBeVisible();
  await expect(progress).toHaveAttribute('aria-valuenow', '68');
  await expect(progress).toHaveClass(/\bui-progress\b/);
  await expect(progress.locator('.ui-progress__fill')).toBeVisible();

  const inspector = await showInspector(page, mobile);
  const preset = inspector.locator('[data-specimen-control="preset"]').getByRole('combobox');
  await chooseOption(inspector, 'preset', 'Overview Card');
  await expect(card).toHaveAttribute('data-surface', 'auto');
  await expect(summary).toHaveCount(0);
  await expect(actions).toHaveCount(0);
  await expect(status).toHaveText('Needs review');
  await expect(progress).toHaveAttribute('aria-valuenow', '40');
  await expect(printed).toHaveText('40%');

  const slider = inspector.getByRole('slider', { name: 'Delivery progress', exact: true });
  await slider.press('Home');
  await expect(progress).toHaveAttribute('aria-valuenow', '0');
  await expect(printed).toHaveText('0%');
  await slider.press('End');
  await expect(progress).toHaveAttribute('aria-valuenow', '100');
  await expect(printed).toHaveText('100%');
  await slider.fill('62.5');
  await expect(progress).toHaveAttribute('aria-valuenow', '62.5');
  await chooseOption(inspector, 'content', 'Detailed');
  await chooseOption(inspector, 'status', 'Blocked');
  await expect(actions).toBeVisible();
  await expect(status).toHaveText('Blocked');
  await inspector.getByRole('button', { name: 'Reset specimen' }).press('Enter');
  await expect(preset).toHaveText('Overview Card');
  await expect(progress).toHaveAttribute('aria-valuenow', '40');
  await expect(status).toHaveText('Needs review');
  await expect(actions).toHaveCount(0);
  expect(await card.evaluate((node, previous) => node === previous, root)).toBe(true);
  expect(await progress.evaluate((node, previous) => node === previous, bar)).toBe(true);
});

test('Docs Toolbar shares the editing mode with its Inspector and resets without remounting', async ({
  page,
}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.goto('/?lang=en&theme=dark#composition-docs-toolbar');
  const toolbar = page.locator('#composition-docs-toolbar [data-composition-surface]');
  const group = toolbar.getByRole('radiogroup');
  const copyLink = toolbar.locator('[data-specimen-extra-actions]');
  const root = await toolbar.elementHandle();
  const segments = await group.elementHandle();
  await expect(copyLink).toBeVisible();
  await expect(group.getByRole('radio', { name: 'Read', exact: true })).toBeChecked();

  const inspector = await showInspector(page, mobile);
  const preset = inspector.locator('[data-specimen-control="preset"]').getByRole('combobox');
  const modeEditor = inspector.locator('[data-specimen-control="mode"]').getByRole('combobox');
  await chooseOption(inspector, 'preset', 'Editing Toolbar');
  await expect(toolbar).toHaveCSS('padding', '8px');
  await expect(toolbar).toHaveAttribute('data-surface', 'auto');
  await expect(copyLink).toHaveCount(0);
  await expect(modeEditor).toHaveText('Edit');
  if (mobile) await page.keyboard.press('Escape');
  const edit = group.getByRole('radio', { name: 'Edit' });
  await expect(edit).toBeChecked();
  const article = page.locator('#composition-docs-toolbar article');
  await article.getByRole('textbox').fill('Draft introduction');
  await edit.press('ArrowRight');
  await expect(group.getByRole('radio', { name: 'Preview' })).toBeFocused();
  await expect(article.locator('[data-docs-introduction]')).toHaveText('Draft introduction');
  await toolbar.getByRole('button', { name: 'Save draft' }).click();

  await showInspector(page, mobile);
  await expect(modeEditor).toHaveText('Preview');
  await chooseOption(inspector, 'mode', 'Read');
  await inspector
    .locator('[data-specimen-control="showActions"]')
    .getByRole('switch')
    .press('Space');
  if (mobile) await page.keyboard.press('Escape');
  await expect(copyLink).toBeVisible();
  await expect(group.getByRole('radio', { name: 'Read', exact: true })).toBeChecked();
  await expect(article.locator('[data-docs-introduction]')).toHaveText('Draft introduction');
  await showInspector(page, mobile);
  await inspector.getByRole('button', { name: 'Reset specimen' }).press('Enter');
  await expect(preset).toHaveText('Editing Toolbar');
  if (mobile) await page.keyboard.press('Escape');
  await expect(edit).toBeChecked();
  await expect(copyLink).toHaveCount(0);
  expect(await toolbar.evaluate((node, previous) => node === previous, root)).toBe(true);
  expect(await group.evaluate((node, previous) => node === previous, segments)).toBe(true);
});

test('a configuration change that hides the focused control falls back inside the scene', async ({
  page,
}) => {
  test.skip(usesDrawers(page), 'The modal Inspector traps focus outside the scene.');
  const inspector = page.locator('#design-lab-inspector');
  const reset = inspector.getByRole('button', { name: 'Reset specimen' });

  await test.step('Docs Toolbar', async () => {
    await page.goto('/?lang=en#composition-docs-toolbar');
    const toolbar = page.locator('#composition-docs-toolbar');
    const surface = toolbar.locator('[data-composition-surface]');
    const root = await surface.elementHandle();
    await chooseOption(inspector, 'preset', 'Editing Toolbar');
    await inspector
      .locator('[data-specimen-control="showActions"]')
      .getByRole('switch')
      .press('Space');
    const copyLink = toolbar.getByRole('button', { name: 'Copy link', exact: true });
    await copyLink.click();
    await expect(copyLink).toBeFocused();
    // Reset with an activation that leaves focus in the scene, as a
    // platform-level click or an assistive-technology action can.
    await reset.dispatchEvent('click');
    await expect(toolbar.getByRole('button', { name: 'Save draft' })).toBeFocused();
    await expect(surface).toHaveAttribute('data-surface', 'auto');
    expect(await surface.evaluate((node, previous) => node === previous, root)).toBe(true);
  });

  await test.step('Floating Toolbar', async () => {
    await page.goto('/?lang=en#composition-floating-toolbar');
    const toolbar = page.locator('#composition-floating-toolbar');
    const surface = toolbar.locator('[data-composition-surface]');
    const root = await surface.elementHandle();
    await chooseOption(inspector, 'preset', 'Compact Toolbar');
    await inspector
      .locator('[data-specimen-control="showActions"]')
      .getByRole('switch')
      .press('Space');
    const first = toolbar.getByRole('button', { name: 'Back to first', exact: true });
    await first.click();
    await expect(first).toBeFocused();
    await reset.dispatchEvent('click');
    await expect(toolbar.getByRole('button', { name: 'Bookmark artwork' })).toBeFocused();
    await expect(surface).toHaveAttribute('data-surface', 'auto');
    expect(await surface.evaluate((node, previous) => node === previous, root)).toBe(true);
  });

  await test.step('Project Card', async () => {
    await page.goto('/?lang=en#composition-project-card');
    const card = page.locator('#composition-project-card');
    const surface = card.locator('[data-composition-surface]');
    const root = await surface.elementHandle();
    await chooseOption(inspector, 'preset', 'Overview Card');
    await chooseOption(inspector, 'content', 'Detailed');
    const open = card.locator('[data-specimen-extra-actions]').getByRole('button');
    await open.click();
    await expect(open).toHaveAttribute('aria-expanded', 'true');
    await expect(open).toBeFocused();
    await reset.dispatchEvent('click');
    await expect(card.getByRole('button', { name: 'Bookmark project' })).toBeFocused();
    await expect(surface).toHaveAttribute('data-surface', 'auto');
    expect(await surface.evaluate((node, previous) => node === previous, root)).toBe(true);
  });
});

test('a reset keeps focus on a scene control that remains visible', async ({ page }) => {
  test.skip(usesDrawers(page), 'The modal Inspector traps focus outside the scene.');
  await page.goto('/?lang=en#composition-control-cluster');
  const cluster = page.locator('#composition-control-cluster');
  const inspector = page.locator('#design-lab-inspector');
  await chooseOption(inspector, 'preset', 'Compact Workspace');
  const archive = cluster.getByRole('radio', { name: 'Archive', exact: true });
  await archive.click();
  await expect(archive).toBeFocused();
  await inspector.getByRole('button', { name: 'Reset specimen' }).dispatchEvent('click');
  await expect(cluster.getByRole('radio', { name: 'Review', exact: true })).toBeChecked();
  await expect(archive).toBeFocused();
});

test('an Inspector preset change keeps focus in the Inspector', async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.goto('/?lang=en#composition-floating-toolbar');
  const toolbar = page.locator('#composition-floating-toolbar');
  const action = toolbar.locator('[data-specimen-extra-actions]').getByRole('button');
  await action.click();
  await expect(action).toBeFocused();
  const inspector = await showInspector(page, mobile);
  const picker = inspector.locator('[data-specimen-control="preset"]').getByRole('combobox');
  await chooseOption(inspector, 'preset', 'Compact Toolbar');
  await expect(picker).toBeFocused();
  await expect(toolbar.locator(':focus')).toHaveCount(0);
  if (mobile) await page.keyboard.press('Escape');
  await expect(toolbar.locator('[data-composition-surface]')).toHaveCSS('padding', '8px');
});

test('the composition Inspector drawer returns focus to its trigger', async ({ page }) => {
  test.skip(!usesDrawers(page), 'The drawer only exists below the xl breakpoint.');
  await page.goto('/?lang=en#composition-docs-toolbar');
  const toolbar = page.locator('#composition-docs-toolbar');
  const trigger = page.locator('[data-playground-inspector-trigger]');
  await trigger.click();
  const drawer = page.getByRole('dialog', { name: 'Inspector' });
  await expect(drawer.getByRole('button', { name: 'Close Inspector' })).toBeFocused();
  await chooseOption(drawer, 'preset', 'Editing Toolbar');
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(toolbar.locator('[data-composition-surface]')).toHaveCSS('padding', '8px');
  await expect(toolbar.locator(':focus')).toHaveCount(0);
});

test('Composition history restores default presets while preferences preserve current edits', async ({
  page,
}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.goto('/?lang=en&theme=light#composition-control-cluster');
  const cluster = page.locator('#composition-control-cluster');
  const surface = cluster.locator('[data-composition-surface]');
  const root = await surface.elementHandle();
  const inspector = await showInspector(page, mobile);
  const preset = inspector.locator('[data-specimen-control="preset"]').getByRole('combobox');
  const mode = inspector.locator('[data-specimen-control="mode"]').getByRole('combobox');
  await chooseOption(inspector, 'preset', 'Compact Workspace');
  await chooseOption(inspector, 'mode', 'Archive');
  if (mobile) await page.keyboard.press('Escape');

  const dark = mobile
    ? page.getByRole('button', { name: /Cycle theme/ })
    : page
        .getByRole('radiogroup', { name: 'Playground theme' })
        .getByRole('radio', { name: 'Dark' });
  await dark.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await switchToChinese(page, mobile);
  await expect(cluster.getByRole('radio', { checked: true })).toHaveText('归档');
  expect(await surface.evaluate((node, previous) => node === previous, root)).toBe(true);
  await showInspector(page, mobile);
  await expect(preset).toHaveText('紧凑工作区');
  await expect(mode).toHaveText('归档');
  if (mobile) await page.keyboard.press('Escape');

  if (mobile) await page.locator('[data-playground-nav-trigger]').click();
  await page.locator('#explorer-family-reading-scenes').click();
  await page.locator('[data-playground-navigation] a[href="#composition-docs-toolbar"]').click();
  const docs = page.locator('#composition-docs-toolbar');
  await expect(docs).toBeFocused();
  await expect(docs.getByRole('radio', { checked: true })).toHaveText('阅读');
  await showInspector(page, mobile);
  await chooseOption(inspector, 'preset', '编辑工具栏');
  if (mobile) await page.keyboard.press('Escape');

  await page.goBack();
  await expect(cluster).toBeFocused();
  await expect(cluster.getByRole('radio', { checked: true })).toHaveText('聚焦');
  expect(await root?.evaluate((node) => node.isConnected)).toBe(false);
  await showInspector(page, mobile);
  await expect(preset).toHaveText('默认工作区');
  if (mobile) await page.keyboard.press('Escape');
  await page.goForward();
  await expect(docs).toBeFocused();
  await expect(docs.getByRole('radio', { checked: true })).toHaveText('阅读');
  await showInspector(page, mobile);
  await expect(preset).toHaveText('阅读工具栏');
});

const compositionCases = [
  {
    id: 'composition-control-cluster',
    alternate: 'Compact Workspace',
    alternateZh: '紧凑工作区',
    tabs: ['Focus'],
    compactTabs: ['Review'],
  },
  {
    id: 'composition-floating-toolbar',
    alternate: 'Compact Toolbar',
    alternateZh: '紧凑工具栏',
    tabs: [
      'Previous artwork',
      'Next artwork',
      'Bookmark artwork',
      'Canvas',
      'Back to first',
      'Download',
    ],
    compactTabs: ['Previous artwork', 'Next artwork', 'Bookmark artwork', 'Inspect'],
  },
  {
    id: 'composition-project-card',
    alternate: 'Overview Card',
    alternateZh: '概览卡片',
    tabs: ['Bookmark project', 'View brief'],
    compactTabs: ['Bookmark project'],
  },
  {
    id: 'composition-docs-toolbar',
    alternate: 'Editing Toolbar',
    alternateZh: '编辑工具栏',
    tabs: ['Read', 'Copy link', 'Save draft'],
    compactTabs: ['Edit', 'Save draft', 'Introduction'],
  },
] as const;

test.describe('Composition presets keep keyboard order and remove hidden actions', () => {
  for (const { id, alternate, tabs, compactTabs } of compositionCases) {
    test(`${id} follows the visible tab sequence`, async ({ page }, testInfo) => {
      const mobile = testInfo.project.name === 'mobile';
      await page.goto(`/playground?lang=en#${id}`);
      const specimen = page.locator(`#${id}`);
      await expect(specimen).toBeFocused();
      const control = (name: string) =>
        specimen
          .getByRole('radio', { name, exact: true })
          .or(specimen.getByRole('button', { name, exact: true }))
          .or(specimen.getByRole('link', { name, exact: true }))
          .or(specimen.getByRole('textbox', { name, exact: true }));

      // Start from a clicked control: the deep-link section uses tabindex -1,
      // so Chrome re-enters the scene from that origin when the window is not
      // focused. A clicked control gives the walk a stable, user-like origin.
      async function expectTabSequence(names: readonly string[]): Promise<void> {
        const [first, ...rest] = names;
        if (first === undefined) throw new Error('A tab sequence needs one control');
        await control(first).click();
        await expect(control(first)).toBeFocused();
        for (const name of rest) {
          await page.keyboard.press('Tab');
          await expect(control(name)).toBeFocused();
        }
        await page.keyboard.press('Tab');
        await expect(specimen.locator(':focus')).toHaveCount(0);
      }

      await expectTabSequence(tabs);
      const inspector = await showInspector(page, mobile);
      await chooseOption(inspector, 'preset', alternate);
      if (mobile) await page.keyboard.press('Escape');
      await expectTabSequence(compactTabs);
    });
  }
});

test('Composition presets fit the stage at representative widths in both languages', async ({
  page,
}, testInfo) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Sample both themes without repeating each geometry check in both.
  const layouts =
    testInfo.project.name === 'mobile'
      ? ([
          [390, 'dark', 'en'],
          [390, 'light', 'zh'],
        ] as const)
      : ([
          [768, 'light', 'en'],
          [1024, 'dark', 'en'],
          [1440, 'dark', 'en'],
          [1440, 'light', 'zh'],
          [1920, 'light', 'en'],
        ] as const);

  for (const [width, theme, lang] of layouts) {
    await page.setViewportSize({ width, height: 900 });
    for (const { id, alternate, alternateZh } of compositionCases) {
      await test.step(`${width}px ${theme} ${lang}: ${id}`, async () => {
        await page.goto(`/?lang=${lang}&theme=${theme}#${id}`);
        const stage = page.locator('[data-design-lab-workspace]');
        const surface = stage.locator('[data-composition-surface]');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

        // Automatic surfaces resolve their paint from the ambient material
        // scope, so the expected blur follows the document material rather
        // than a preset name.
        async function expectSceneFit(): Promise<void> {
          await expect(surface).toHaveAttribute('data-surface', 'auto');
          const material = await page.locator('html').getAttribute('data-neoverse-material');
          await expect(surface).toHaveCSS(
            'backdrop-filter',
            material === 'solid' ? 'none' : /blur\(/,
          );
          await expectNoPageOverflow(page);
          expect(
            await stage.evaluate((node) => node.scrollWidth - node.clientWidth),
          ).toBeLessThanOrEqual(1);
          expect(
            await surface.evaluate((node) => node.scrollWidth - node.clientWidth),
          ).toBeLessThanOrEqual(1);
        }

        await expectSceneFit();
        const drawer = width < 1280;
        const inspector = await showInspector(page, drawer);
        await chooseOption(inspector, 'preset', lang === 'zh' ? alternateZh : alternate);
        if (drawer) await page.keyboard.press('Escape');
        await expectSceneFit();
        if (id !== 'composition-project-card') {
          await expect(surface).toHaveCSS('padding', '8px');
          await expect(surface).toHaveCSS('transition-property', 'none');
        }
      });
    }
  }
});

test('a composition preset switch uses the spatial padding transition', async ({
  page,
}, testInfo) => {
  await page.goto('/?lang=en#composition-docs-toolbar');
  const surface = page.locator('#composition-docs-toolbar [data-composition-surface]');
  const timing = await surface.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      property: style.transitionProperty,
      duration: style.transitionDuration,
      easing: style.transitionTimingFunction,
    };
  });
  expect(timing.property).toBe('padding');
  expect(timing.duration).not.toBe('0s');
  expect(timing.easing).not.toBe('');
  const inspector = await showInspector(page, testInfo.project.name === 'mobile');
  await chooseOption(inspector, 'preset', 'Editing Toolbar');
  await expect(surface).toHaveCSS('padding', '8px');
  await expect(surface).toHaveCSS('transition-property', 'padding');
});

test('a focused overlay stays anchored and unmounts on navigation without mounting QA controls', async ({
  page,
}) => {
  const url = '/?lang=en&contract-fixtures=1';
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#overlays-dropdown-menu`, { waitUntil: 'domcontentloaded' });
  const stage = page.locator('[data-design-lab-workspace]');
  const trigger = stage.getByRole('button', { name: 'Open menu' });
  await expect(trigger).toBeVisible();
  await expect(stage.locator('[data-overlay-controlled-popover]')).toHaveCount(0);
  await expect(stage.locator('[data-overlay-popover]')).toHaveCount(0);
  await trigger.press('Enter');
  const menu = stage.getByRole('menu');
  await expect(menu).toBeVisible();
  await expect(menu).toBeInViewport({ ratio: 1 });
  expect(await menu.evaluate((element) => element.matches(':popover-open'))).toBe(true);
  const anchor = await trigger.boundingBox();
  const panel = await menu.boundingBox();
  if (!anchor || !panel) throw new Error('The open menu must have an anchor and a panel');
  expect(Math.abs(panel.y - anchor.y - anchor.height)).toBeLessThan(16);
  expect(Math.abs(panel.x - anchor.x)).toBeLessThan(2);

  await page.goto(`${url}#overlays-popover`);
  await expect(stage.locator('#overlays-popover')).toBeFocused();
  await expect(page.locator('.ui-dropdown-menu')).toHaveCount(0);
  await page.goBack();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveCount(0);
});

test('the docs navigation scene moves one selection plate between chapters', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=en#composition-docs-navigation-group');
  const nav = page.locator('#composition-docs-navigation-group [data-composition-surface]');
  const indicator = nav.locator('.ui-navigation-selection');
  const alignment = () =>
    nav.evaluate((root) => {
      const marker = root.querySelector('.ui-navigation-selection');
      const active = root.querySelector('.ui-navigation-item--active');
      if (!marker || !active) return Number.POSITIVE_INFINITY;
      const markerBox = marker.getBoundingClientRect();
      const activeBox = active.getBoundingClientRect();
      return Math.max(
        Math.abs(markerBox.left - activeBox.left),
        Math.abs(markerBox.top - activeBox.top),
        Math.abs(markerBox.width - activeBox.width),
        Math.abs(markerBox.height - activeBox.height),
      );
    });

  await expect(indicator).toHaveAttribute('data-ready', 'true');
  const initial = await indicator.evaluate((element) =>
    element.style.getPropertyValue('--neoverse-selection-block-offset'),
  );
  expect(initial).not.toBe('');
  await expect.poll(alignment).toBeLessThanOrEqual(1);

  await nav.getByRole('button', { name: 'Tokens', exact: true }).click();
  await expect(page.locator('#composition-docs-navigation-group article a')).toHaveAttribute(
    'href',
    '#foundation-semantic-colors',
  );
  await expect(nav.locator('.ui-navigation-item--active')).toContainText('Tokens');
  await expect
    .poll(() =>
      indicator.evaluate((element) =>
        element.style.getPropertyValue('--neoverse-selection-block-offset'),
      ),
    )
    .not.toBe(initial);
  await expect.poll(alignment).toBeLessThanOrEqual(1);
});

test('the docs navigation sidebar owns its width transition without separate item tweens', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=en#composition-docs-navigation-group');
  const sidebar = page.locator('#composition-docs-navigation-group .ui-sidebar');
  const toggle = sidebar.getByRole('button', { name: 'Collapse navigation' });
  await expect(sidebar.locator('.ui-navigation-selection')).toHaveAttribute('data-ready', 'true');
  const width = () => sidebar.evaluate((el) => el.getBoundingClientRect().width);
  const expanded = await width();
  const motion = await sidebar.evaluate(async (el) => {
    const button = el.querySelector('button');
    if (!button) throw new Error('Missing sidebar toggle');
    button.click();
    const frame = Promise.withResolvers<number>();
    requestAnimationFrame(frame.resolve);
    await frame.promise;
    const label = el.querySelector('.ui-navigation-item--active .ui-navigation-item__label');
    if (!label) throw new Error('Missing active navigation label');
    const rail = el
      .getAnimations()
      .find(
        (entry) =>
          entry instanceof CSSTransition && /^(inline-size|width)$/.test(entry.transitionProperty),
      );
    if (!rail?.effect) throw new Error('Missing sidebar width transition');
    rail.pause();
    rail.currentTime = Number(rail.effect.getTiming().duration) / 4;
    const style = getComputedStyle(label);
    const clip = {
      opacity: style.opacity,
      textOverflow: style.textOverflow,
      fading: label
        .getAnimations()
        .some((entry) => entry instanceof CSSTransition && entry.transitionProperty === 'opacity'),
    };
    rail.play();
    return {
      clip,
      property: getComputedStyle(el).transitionProperty,
      duplicateItemTweens: el.getAnimations({ subtree: true }).filter((animation) => {
        const effect = animation.effect;
        return (
          !(animation instanceof CSSTransition) &&
          effect instanceof KeyframeEffect &&
          effect.target?.matches('.ui-navigation-item') &&
          effect.getKeyframes().some((frame) => 'width' in frame)
        );
      }).length,
    };
  });
  expect(motion.property).toBe('inline-size');
  expect(motion.clip).toEqual({ opacity: '1', textOverflow: 'clip', fading: false });
  expect(motion.duplicateItemTweens).toBe(0);
  await expect(toggle).toHaveCount(0);
  await expect(sidebar.getByRole('button', { name: 'Expand navigation' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect.poll(width).toBeLessThan(expanded / 2);
  await expect
    .poll(() =>
      sidebar.evaluate((el) => {
        const marker = el.querySelector('.ui-navigation-selection')?.getBoundingClientRect();
        const item = el.querySelector('.ui-navigation-item--active')?.getBoundingClientRect();
        return marker && item
          ? Math.max(Math.abs(marker.left - item.left), Math.abs(marker.width - item.width))
          : Infinity;
      }),
    )
    .toBeLessThanOrEqual(1);
  await sidebar.getByRole('button', { name: 'Expand navigation' }).click();
  await expect.poll(width).toBeCloseTo(expanded, 0);
});
