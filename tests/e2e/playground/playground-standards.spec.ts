import type { Page } from '@playwright/test';
import { expect, expectNoPageOverflow, test, withPointerDrag } from '../../support/e2e';

function sectionTab(page: Page, section: string) {
  return page.locator(`header.library-header [role="tab"][id$="-${section}"]`);
}

async function openDesignDirectory(page: Page) {
  const trigger = page.locator('[aria-controls="design-directory"]');
  const directory = page.locator('#design-directory');
  await expect(directory).toBeAttached();
  if (await trigger.isVisible()) await trigger.click();
  await expect(directory).toBeVisible();
  return directory;
}

test('readers press, switch and revisit sections without losing keyboard focus', async ({
  page,
  hasTouch,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?lang=zh&theme=light');
  const header = page.locator('header.library-header');
  const list = header.getByRole('tablist', { name: '主导航' });
  const components = sectionTab(page, 'components');
  const design = sectionTab(page, 'foundations');
  const scenes = sectionTab(page, 'compositions');
  await expect(list.getByRole('tab')).toHaveText(['组件', '设计规范', '场景']);
  await expect(list.getByRole('tab', { selected: true })).toHaveCount(0);
  await expect(list.locator('[aria-controls]')).toHaveCount(0);
  await header.locator('a[href="#/"]').press('Tab');
  await expect(components).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/components$/);
  await expect(components).toHaveAttribute('aria-selected', 'true');
  const plate = list.locator('.ui-tabs__indicator');
  await expect(plate).toHaveAttribute('data-ready', 'true');
  await page.evaluate(() => document.fonts.ready);
  await withPointerDrag(page, hasTouch, async (pointer) => {
    const box = await components.boundingBox();
    if (!box) throw new Error('Missing current section');
    await pointer.start({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
    await expect(plate).toHaveCSS('scale', '0.95');
    expect(await components.boundingBox()).toEqual(box);
    await pointer.end();
    await expect(plate).toHaveCSS('scale', 'none');
  });
  await components.press('ArrowRight');
  await expect(design).toHaveAttribute('aria-selected', 'true');
  await expect(design).toBeFocused();
  await page.keyboard.press('End');
  await expect(scenes).toHaveAttribute('aria-selected', 'true');
  await expect(scenes).toBeFocused();
  const main = page.getByRole('main');
  const link = main.locator('a[href="#/view/composition-data-management"]');
  await link.click();
  await expect(main.locator('#composition-data-management')).toBeVisible();
  await scenes.click();
  await expect(page).toHaveURL(/#\/compositions$/);
  await expect(link).toBeVisible();
  await page.goBack();
  await expect(main.locator('#composition-data-management')).toBeVisible();
  await expect(scenes).toHaveAttribute('aria-selected', 'true');
  await expectNoPageOverflow(page);
});

test('overview tabs open the selected design reference and workspace scene', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?lang=en');
  const main = page.getByRole('main');
  const header = page.locator('header.library-header');
  await expect(header).toBeVisible();
  const initialBounds = await header.boundingBox();
  for (const [section, pageId] of [
    ['foundations', 'foundation-typography'],
    ['compositions', 'composition-data-management'],
  ] as const) {
    const tab = sectionTab(page, section);
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    const panel = main.locator(':scope > [role="tabpanel"]');
    await expect(panel).toHaveAccessibleName(await tab.innerText());
    await expect(tab).toHaveAttribute('aria-controls', await panel.evaluate((node) => node.id));
    expect(await header.boundingBox()).toEqual(initialBounds);
    const index = section === 'foundations' ? await openDesignDirectory(page) : main;
    const link = index.locator(`a[href="#/view/${pageId}"]`);
    await link.click();
    await expect(main.locator(`#${pageId}`)).toBeVisible();
    await expect(main).toBeFocused();
    await page.goBack();
    if (section === 'foundations') await openDesignDirectory(page);
    await expect(link).toBeVisible();
    await page.goBack();
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Neoverse UI');
  }
});

test('a slow recipe leaves the directory usable and cannot displace a newer page', async ({
  page,
}) => {
  const gate = Promise.withResolvers<void>();
  const chunk = /\/controls-button\.en\.recipe(?:-[^/]+\.js|\.vue)(?:\?.*)?$/;
  await page.route(chunk, async (route) => {
    await gate.promise;
    await route.continue();
  });
  await page.goto('/?lang=en#/components');
  const main = page.getByRole('main');
  try {
    await main.locator('a[href="#/view/controls-button"]').click();
    await expect(page.getByRole('progressbar', { name: 'Loading preview…' })).toBeVisible();
    await expect(main.getByRole('searchbox')).toBeVisible();
    await sectionTab(page, 'compositions').click();
    const scene = main.locator('a[href="#/view/composition-data-management"]');
    await expect(scene).toBeVisible();
    const response = page.waitForResponse(chunk);
    gate.resolve();
    await (await response).finished();
    await expect(scene).toBeVisible();
    await page.goBack();
    await expect(main.locator('#controls-button output')).toBeVisible();
    await expect(main).toBeFocused();
  } finally {
    gate.resolve();
  }
});

test('the site and Playground share one document across links and history', async ({ page }) => {
  await page.goto('/?lang=en#/components');
  const documents: string[] = [];
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
      documents.push(request.url());
    }
  });
  const home = page.locator('header.library-header a[href^="/playground"]');
  await home.click();
  const workspace = page.locator('[data-design-lab-workspace]');
  await expect(workspace).toBeVisible();
  await page.locator('[data-playground-brand-logo]').click();
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('Neoverse UI');
  await page.goBack();
  await expect(workspace).toBeVisible();
  await page.goBack();
  await expect(sectionTab(page, 'components')).toHaveAttribute('aria-selected', 'true');
  await page.goForward();
  await expect(workspace).toBeVisible();
  expect(documents).toEqual([]);
});

test('the design directory rail stays clear of the selected link', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?lang=zh&theme=dark#/foundations/interaction');
  const directory = await openDesignDirectory(page);
  const list = directory.getByRole('navigation');
  const active = list.locator('[aria-current="page"]');
  const rail = list.locator('..').locator(':scope > [data-scrollbar-scope="container"]');
  await expect(active).toHaveText('交互反馈');
  await expect(list).toHaveCSS('mask-image', /linear-gradient.*48px/);
  const start = await list.evaluate((node) => getComputedStyle(node).maskImage);
  await list.evaluate((node) => node.scrollTo({ top: 8, behavior: 'instant' }));
  await expect(rail).toHaveAttribute('data-visible', 'true');
  await expect(list).not.toHaveCSS('mask-image', start);
  await expect(rail).toHaveCSS('mask-image', 'none');
  const linkEnd = await active.evaluate((node) => node.getBoundingClientRect().right);
  expect(await rail.evaluate((node) => node.getBoundingClientRect().left)).toBeGreaterThan(linkEnd);
  await expect(rail).toHaveAttribute('data-visible', 'false');
  expect(await active.evaluate((node) => node.getBoundingClientRect().right)).toBe(linkEnd);
  await list.evaluate((node) => node.scrollTo({ top: node.scrollHeight, behavior: 'instant' }));
  await expect(list).toHaveCSS('mask-image', /linear-gradient/);
  await expect(list).not.toHaveCSS('mask-image', start);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(list).toHaveCSS('mask-image', 'none');
});

test('filtering the component index keeps navigation and results aligned as scrolling changes', async ({
  page,
}) => {
  await page.goto('/?lang=zh#/components');
  const search = page.getByRole('main').getByRole('searchbox');
  const rail = page.locator('[data-scrollbar-scope="document"]');
  const columns = () =>
    page.locator('.library-header, .library-site > main').evaluateAll((nodes) =>
      nodes.map((node) => {
        const { x, width } = node.getBoundingClientRect();
        return { x, width };
      }),
    );

  await search.fill('UiCheckbox');
  await expect(page.locator('main a[href="#/view/forms-checkbox"]')).toBeVisible();
  await expect(rail).toHaveAttribute('data-visible', 'false');
  const filtered = await columns();

  await search.clear();
  await expect(rail).toHaveAttribute('data-visible', 'true');
  expect(await columns()).toEqual(filtered);
  await expect(rail).toHaveAttribute('data-visible', 'false');
  expect(await columns()).toEqual(filtered);
});

test('the component directory switches previews and follows browser history', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?lang=en#/components');
  const mobile = testInfo.project.name === 'mobile';
  const trigger = page.getByRole('button', { name: 'Component navigation' });
  const directory = page.getByRole('navigation', { name: 'Component navigation' });
  if (mobile) await trigger.click();
  await directory.locator('a[href="#/view/controls-button"]').click();
  const main = page.getByRole('main');
  await main.getByRole('button', { name: 'Run example' }).click();
  if (mobile) {
    await expect(directory).toBeHidden();
    await trigger.click();
  }
  const active = directory.locator('[aria-current="page"]');
  await expect(active).toHaveAttribute('href', '#/view/controls-button');
  const select = directory.locator('a[href="#/view/forms-select"]');
  const rowWidth = await select.evaluate((node) => node.clientWidth);
  const rail = directory.locator('..').locator(':scope > [data-scrollbar-scope="container"]');
  await directory.evaluate((node) => node.scrollTo({ top: 100, behavior: 'instant' }));
  await expect(rail).toHaveAttribute('data-visible', 'true');
  await expect(rail).toBeVisible();
  expect(await directory.evaluate((node: HTMLElement) => node.offsetWidth - node.clientWidth)).toBe(
    0,
  );
  await page
    .locator('#component-directory')
    .getByPlaceholder('Search by name or API')
    .fill('UiSelect');
  await expect(active).toHaveCount(0);
  await expect(rail).toHaveAttribute('data-visible', 'false');
  await expect(directory).toHaveCSS('mask-image', 'none');
  expect(await select.evaluate((node) => node.clientWidth)).toBe(rowWidth);
  await select.click();
  await main.getByRole('tab').nth(1).click();
  await expect(main.locator('pre').last()).toContainText('UiSelect');
  if (mobile) await expect(directory).toBeHidden();
  else await expect(active).toHaveAttribute('href', '#/view/forms-select');
  await page.goBack();
  await expect(main.locator('output')).toHaveText('Activations: 0');
  if (mobile) await trigger.click();
  await expect(active).toHaveAttribute('href', '#/view/controls-button');
  await expect(active).toBeInViewport();
  if (mobile) {
    await page.keyboard.press('Escape');
    await expect(directory).toBeHidden();
  }
  await expectNoPageOverflow(page);
  await page.locator('.library-header a[href="#/"]').click();
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Neoverse UI');
  await expect(directory).toHaveCount(0);
});

test('component previews keep state across code tabs and reset on navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?lang=en#/components');
  const main = page.getByRole('main');
  await main.getByPlaceholder('Search by name or API').fill('UiButton');
  await main.locator('a[href="#/view/controls-button"]').click();
  const run = main.getByRole('button', { name: 'Run example' });
  const output = main.locator('output');
  await run.click();
  await expect(output).toHaveText('Activations: 1');
  await main.getByRole('button', { name: 'Reset preview' }).click();
  await expect(output).toHaveText('Activations: 0');
  await run.click();
  const tabs = main.getByRole('tablist').first().getByRole('tab');
  await expect(main.getByRole('radio', { name: /^(Vue|React)$/ })).toHaveCount(0);
  const api = main.locator('[data-specimen-api="UiButton"]');
  const variant = api.getByRole('row').filter({ hasText: 'variant' });
  await expect(variant).toContainText('destructive');
  await expect(variant).toContainText("'danger'");
  await expect(variant.getByRole('cell').last()).toHaveText("'primary'");
  await expect(api).toContainText('#leading → leading');
  await expect(api.locator('dd')).toContainText(['before the label']);
  await tabs.first().press('ArrowRight');
  await expect(tabs.last()).toBeFocused();
  await expect(run).toBeHidden();
  const source = main.locator('figure');
  const vue = source.getByRole('tab', { name: 'App.vue' });
  const react = source.getByRole('tab', { name: 'App.tsx' });
  await expect(vue).toHaveAttribute('aria-selected', 'true');
  await vue.press('ArrowRight');
  await expect(react).toBeFocused();
  await expect(source.locator('pre')).toContainText('Run example');
  await expect(source.locator('pre')).toContainText('Activations:');
  await expect(main.locator('pre').last()).toContainText('import { UiButton }');
  await expect(main.locator('pre').last()).toContainText('@neoverse-ui/react/index.css');
  await tabs.last().press('ArrowLeft');
  await expect(output).toHaveText('Activations: 1');
  await expect(main.locator('pre').last()).toBeHidden();
  await run.click();
  await expect(output).toHaveText('Activations: 2');
  await tabs.last().click();
  await expect(react).toHaveAttribute('aria-selected', 'true');
  await vue.click();
  await tabs.first().click();
  await expect(output).toHaveText('Activations: 2');
  await main.getByRole('button', { name: 'Reset preview' }).click();
  await expect(output).toHaveText('Activations: 0');
  await page.goBack();
  await expect(main.getByPlaceholder('Search by name or API')).toHaveValue('');
  await page.goForward();
  await expect(output).toBeVisible();
  await expect(output).toHaveText('Activations: 0');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await tabs.last().click();
  await expect(vue).toHaveAttribute('aria-selected', 'true');
  await expect(source.locator('pre')).toContainText('@neoverse-ui/vue/index.css');
  await expect(source.locator('pre')).toContainText('Run example');
  await expect(source.locator('pre')).toContainText('Activations:');
  await expectNoPageOverflow(page);
  await react.click();
  await main.getByRole('link', { name: 'Open in Playground' }).click();
  await expect(page).toHaveURL(/\/playground\?.*#controls-button$/);
  const live = main.frameLocator('iframe:visible');
  await expect(live.locator('output')).toHaveText('Activations: 0');
  const files = main.getByRole('tablist', { name: 'Source file' });
  const reactFile = files.getByRole('tab', { name: 'App.tsx' });
  await expect(reactFile).toHaveAttribute('aria-selected', 'true');
  const liveButton = live.getByRole('button', { name: 'Run example' });
  const appearance = () =>
    liveButton.evaluate((node) => {
      const style = getComputedStyle(node);
      return [
        style.width,
        style.height,
        style.borderRadius,
        style.padding,
        style.font,
        style.backgroundColor,
        style.color,
        style.boxShadow,
      ];
    });
  const reactStyle = await appearance();
  await liveButton.click();
  await files.getByRole('tab', { name: 'App.vue' }).click();
  await expect(live.locator('output')).toHaveText('Activations: 0');
  expect(await appearance()).toEqual(reactStyle);
  await reactFile.click();
  await expect(live.locator('output')).toHaveText('Activations: 1');
  await page.getByRole('link', { name: 'Docs', exact: true }).click();
  await expect(react).toHaveAttribute('aria-selected', 'true');
  await tabs.first().click();
  await expect(run).toBeVisible();
  await expect(output).toHaveText('Activations: 0');
});

test('readers find model bindings, events and required props without switching previews', async ({
  page,
}) => {
  await page.goto('/?lang=zh&theme=dark#/view/forms-checkbox');
  const checkbox = page.locator('[data-specimen-api="UiCheckbox"]');
  const binding = checkbox.getByRole('row').filter({ hasText: 'modelValue' });
  await expect(binding).toContainText('checked');
  await expect(binding).toContainText('控制复选框是否选中');
  await expect(binding).toContainText('boolean');
  await expect(checkbox).toContainText('update:modelValue');
  await expect(checkbox).toContainText('onCheckedChange');
  await expect(checkbox.locator('dd')).toContainText([
    'true 表示选中或开启',
    'true 表示选中或开启',
  ]);
  await expectNoPageOverflow(page);
  await page.goto('/?lang=en#/view/forms-input');
  await expect(page.locator('[data-specimen-api="UiInput"]')).toContainText('onChange');
  await page.goto('/?lang=en#/view/controls-breadcrumb');
  await expect(page.locator('[data-specimen-api="UiBreadcrumb"]')).toContainText(
    '#item → renderItem',
  );
  await page.goto('/?lang=zh#/view/controls-icon-button');
  const icon = page.locator('[data-specimen-api="UiIconButton"]');
  await expect(icon.getByRole('row').filter({ hasText: 'label' })).toContainText('必填');
  await expectNoPageOverflow(page);
  await page.goto('/?lang=en#/view/layout-container-query');
  for (const name of ['UiContainer', 'UiGrid', 'UiStack']) {
    await expect(page.getByRole('table', { name: `${name} API` })).toBeVisible();
  }
  await expectNoPageOverflow(page);
});

for (const framework of ['vue', 'react']) {
  test(`${framework} property edits update the running source without resetting the button`, async ({
    page,
    context,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(
      `/playground?lang=en&example=controls-button&framework=${framework}#controls-button`,
    );
    const main = page.getByRole('main');
    const live = main.frameLocator('iframe:visible');
    const button = live.getByRole('button', { name: 'Run example' });
    const source = main.getByRole('textbox', { name: /Edit source/ });
    const original = await source.inputValue();
    const output = live.locator('output');
    await button.click();
    await expect(output).toHaveText('Activations: 1');
    const trigger = page.locator('[data-playground-inspector-trigger]');
    const inspector = page.locator('#design-lab-inspector');
    const mobile = await trigger.isVisible();
    if (mobile) await trigger.click();
    await inspector.getByRole('combobox', { name: 'Size' }).click();
    await page.getByRole('option', { name: 'Large', exact: true }).click();
    await expect(button).toHaveCSS('height', '44px');
    await inspector.getByRole('switch', { name: 'Disabled' }).click();
    await expect(button).toBeDisabled();
    if (mobile) await inspector.getByRole('button', { name: 'Close Inspector' }).click();
    await expect(output).toHaveText('Activations: 1');
    const edited = await source.inputValue();
    expect(edited).toMatch(/size=["']lg["']/);
    expect(edited).toContain('disabled');
    await main.getByRole('button', { name: 'Copy source' }).click();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard.replaceAll('\r\n', '\n')).toBe(edited);
    await source.fill(original.replace('Run example', 'Run draft'));
    const changed = live.getByRole('button', { name: 'Run draft' });
    await expect(changed).toBeEnabled();
    await expect(changed).toHaveCSS('height', '36px');
    await source.fill(
      framework === 'vue' ? '<template><UiButton>' : 'export default function App(',
    );
    await expect(main.getByRole('alert')).toBeVisible();
    await expect(changed).toBeVisible();
    await source.fill(edited);
    await expect(main.getByRole('alert')).toHaveCount(0);
    await expect(button).toBeDisabled();
    const files = main.getByRole('tablist', { name: 'Source file' });
    await files.getByRole('tab', { name: framework === 'vue' ? 'App.tsx' : 'App.vue' }).click();
    await expect(button).toBeEnabled();
    await files.getByRole('tab', { name: framework === 'vue' ? 'App.vue' : 'App.tsx' }).click();
    await expect(source).toHaveValue(edited);
    await main.getByRole('button', { name: 'Reset example' }).click();
    await expect(source).toHaveValue(original);
    await expect(button).toBeEnabled();
    await expect(output).toHaveText('Activations: 0');
    await expectNoPageOverflow(page);
  });
}

test('readers find a rule in either language and open its live reference', async ({ page }) => {
  await page.goto('/?lang=zh&theme=dark');
  await sectionTab(page, 'foundations').click();
  const main = page.getByRole('main');
  const directory = await openDesignDirectory(page);
  const search = directory.locator('input[type="search"]');
  await search.fill('下划线');
  await directory.locator('a[href="#/foundations/interaction"]').click();
  const example = main.locator('[data-specimen-standard="interaction"]');
  const toggle = example.getByRole('switch');
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  const action = example.getByRole('link', { name: '查看开关组件' });
  await expect(action).toHaveAttribute('href', '#/view/forms-switch');
  const tabs = main.getByRole('tablist').first().getByRole('tab');
  await tabs.last().click();
  for (const file of ['App.vue', 'App.tsx']) {
    await main.getByRole('tab', { name: file }).click();
    const code = main.locator('pre');
    await expect(code).toContainText('ui-hover-underline');
    await expect(code).toContainText('新文章提醒');
    await expect(code).toContainText('查看开关组件');
    await expect(code).toContainText('href="#/view/forms-switch"');
  }
  await tabs.first().click();
  await expect(toggle).not.toBeChecked();
  await expect(main.getByRole('radio', { name: /^(Vue|React)$/ })).toHaveCount(0);
  await main.getByRole('button', { name: '重置预览' }).click();
  await expect(toggle).toBeChecked();
  await toggle.press('Tab');
  const inline = example.locator('p a');
  await expect(inline).toBeFocused();
  await expect(inline).toHaveCSS('outline-style', 'solid');
  await inline.press('Tab');
  await expect(action).toBeFocused();
  await expect(action).toHaveCSS('text-decoration-line', 'none');
  await openDesignDirectory(page);
  await search.fill('underline');
  await directory.locator('a[href="#/view/foundation-hover"]').click();
  await expect(main.locator('[data-contract-hover="underline"]')).toBeVisible();
  await main.locator('a[href="#/foundations/interaction"]').click();
  await expect(example).toBeVisible();
});

test('Playground distinguishes the design exercise from its component reference', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const main = page.getByRole('main');
  const open = main.getByRole('link', { name: '在 Playground 中打开' });
  const back = page.getByRole('link', { name: '查看文档' });
  const react = main.getByRole('tab', { name: 'App.tsx' });
  const code = main
    .locator('[data-specimen-example] [role="tablist"]')
    .first()
    .getByRole('tab')
    .last();
  await page.goto('/?lang=zh&theme=dark&material=solid#/foundations/layout');
  await code.click();
  await react.click();
  await open.click();
  const frame = main.frameLocator('iframe:visible');
  await expect(frame.getByRole('textbox').first()).toHaveValue('Aurora');
  await expect(page.locator('html')).toHaveAttribute('data-neoverse-material', 'solid');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expectNoPageOverflow(page);
  await page.reload();
  await expect(react).toHaveAttribute('aria-selected', 'true');
  await main.getByRole('tab', { name: 'App.vue' }).click();
  await back.click();
  await expect(page).toHaveURL(/framework=vue&view=code#\/foundations\/layout$/);
  await expect(main.getByRole('tab', { name: 'App.vue' })).toHaveAttribute('aria-selected', 'true');
  await main.locator('a[href="#/foundations/view/layout-container-query"]').click();
  await code.click();
  await react.click();
  await open.click();
  await expect(frame.getByText('出发时间')).toBeVisible();
  await expect(frame.getByRole('textbox')).toHaveCount(0);
  await back.click();
  await expect(page).toHaveURL(/#\/foundations\/view\/layout-container-query$/);
  await expect(react).toHaveAttribute('aria-selected', 'true');
  await expectNoPageOverflow(page);
});

test('Explorer navigation leaves linked examples and history restores the original recipe', async ({
  page,
}) => {
  await page.goto('/playground?lang=en&example=interaction&framework=react#foundation-hover');
  const example = page.frameLocator('main iframe:visible');
  await expect(example.getByRole('switch')).toBeVisible();
  const menu = page.locator('[data-playground-nav-trigger]');
  if (await menu.isVisible()) await menu.click();
  const explorer = page.locator('[data-playground-navigation]');
  await explorer.getByRole('button', { name: 'Actions', exact: true }).click();
  await explorer.locator('a[href="#controls-button"]').click();
  await expect(page).toHaveURL(/\/playground\?lang=en#controls-button$/);
  await expect(page.getByRole('link', { name: 'Docs', exact: true })).toHaveAttribute(
    'href',
    /#\/view\/controls-button$/,
  );
  await expect(page.locator('main iframe')).toHaveCount(0);
  await page.goBack();
  await expect(example.getByRole('switch')).toBeVisible();
  await example.getByRole('link', { name: 'View Switch' }).click();
  await expect(page).toHaveURL(/\/\?.*#\/view\/forms-switch$/);
});

test('component and scene guidance keeps topic history and resets the exercise', async ({
  page,
}) => {
  await page.goto('/?lang=en#/view/forms-checkbox');
  const main = page.getByRole('main');
  await main.locator('a[href="#/foundations/accessibility"]').click();
  const example = main.locator('[data-specimen-standard="accessibility"]');
  const submit = example.getByRole('button').first();
  await expect(submit).toBeDisabled();
  await example.getByRole('checkbox').press('Space');
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(submit).toBeDisabled();
  const directory = await openDesignDirectory(page);
  await directory.locator('a[href="#/foundations/layout"]').click();
  const layout = main.locator('[data-specimen-standard="layout"]');
  await layout.getByRole('textbox').first().fill('New draft');
  await layout.getByRole('switch').click();
  await expect(layout.getByRole('textbox').first()).toHaveValue('New draft');
  await page.goBack();
  await expect(example.getByRole('checkbox')).not.toBeChecked();
  await main.locator('a[href="#/view/composition-accessibility-mode"]').click();
  await main.locator('a[href="#/foundations/accessibility"]').click();
  await expect(example).toBeVisible();
});

test('layout recipes keep their design directory even on reload', async ({ page }) => {
  await page.goto('/?lang=zh#/foundations/layout');
  await page.locator('main a[href="#/foundations/view/layout-container-query"]').click();
  await page.reload();
  const directory = await openDesignDirectory(page);
  const current = directory.locator('[aria-current="page"]');
  await expect(current).toHaveAttribute('href', '#/foundations/view/layout-container-query');
  await expect(current).toBeInViewport();
  await directory.locator('a[href="#/foundations/color"]').click();
  await expect(page.locator('[data-specimen-standard="color"]')).toBeVisible();
  await expectNoPageOverflow(page);
});

test('the material exercise changes only the sample and fits each language', async ({ page }) => {
  await page.goto('/?lang=en&material=solid#/foundations/materials');
  const example = page.locator('[data-specimen-standard="materials"]');
  const options = example.getByRole('radio');
  const fills = new Set<string>();
  for (const index of [0, 1, 2]) {
    await options.nth(index).click();
    await expect(options.nth(index)).toBeChecked();
    fills.add(
      await example
        .locator('[data-surface="auto"]')
        .first()
        .evaluate((node) => getComputedStyle(node).backgroundColor),
    );
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-material', 'solid');
  }
  expect(fills.size).toBe(3);
  for (const locale of ['en', 'zh']) {
    if (locale === 'zh') {
      await page.locator('header.library-header').getByRole('button', { name: '中文' }).click();
      await expect(sectionTab(page, 'foundations')).toHaveText('设计规范');
    }
    await expect(options.last()).toBeChecked();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1);
  }
});
