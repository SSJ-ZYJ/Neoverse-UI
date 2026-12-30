import { expect, type Locator, test } from '@playwright/test';
import { controlledPanel, expectNoPageOverflow } from '../../support/e2e';
import { chooseOption, showInspector, switchToChinese } from '../../support/playground';

test.describe('playground', () => {
  test('Inspector uses precise numeric inputs for discrete parameters and sliders only for progress', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.goto('/?theme=light&lang=en#content-code-block');
    const inspector = await showInspector(page, mobile);
    const highlight = inspector.locator('[data-specimen-control="highlightLine"]');
    const number = highlight.getByRole('spinbutton', { name: 'Highlighted line' });
    await expect(number).toHaveValue('3');
    await expect(highlight.getByRole('slider')).toHaveCount(0);
    const code = page.locator('[data-specimen-code-block] pre code');
    await number.fill('5');
    await number.press('Enter');
    await expect(code.locator('.line.highlighted')).toHaveCount(1);
    await expect(code.locator('.line').nth(4)).toHaveClass(/highlighted/);
    await number.fill('2.5');
    await expect(code.locator('.line').nth(4)).toHaveClass(/highlighted/);
    await number.press('Enter');
    await expect(number).toHaveValue('3');
    await number.fill('99');
    await number.press('Enter');
    await expect(number).toHaveValue('6');
    await expect(code.locator('.line').nth(5)).toHaveClass(/highlighted/);
    await inspector.getByRole('button', { name: 'Reset specimen' }).click();
    await expect(number).toHaveValue('3');

    for (const [route, fields] of [
      ['forms-number-input', ['precision']],
      ['forms-otp-input', ['length', 'groupSize']],
      ['navigation-toc', ['maxLevel', 'offset']],
      ['overlays-hover-card', ['openDelay', 'closeDelay']],
      ['overlays-image-preview', ['minScale', 'maxScale']],
      ['forms-slider', ['single']],
    ] as const) {
      await page.goto(`/?theme=light&lang=en#${route}`);
      await showInspector(page, mobile);
      for (const field of fields) {
        const control = inspector.locator(`[data-specimen-control="${field}"]`);
        await expect(control.getByRole('spinbutton')).toBeVisible();
        await expect(control.getByRole('slider')).toHaveCount(0);
      }
    }
    await page.goto('/?theme=light&lang=en#status-feedback-progress');
    await showInspector(page, mobile);
    await expect(
      inspector.locator('[data-specimen-control="value"]').getByRole('slider'),
    ).toBeVisible();
  });

  test('the Inspector shows the Vue and React package owners of a shared component', async ({
    page,
  }, testInfo) => {
    await page.goto('/?lang=en#controls-button', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#controls-button')).toBeVisible();
    const inspector = await showInspector(page, testInfo.project.name === 'mobile');
    await expect(inspector.getByText('Packages', { exact: true })).toBeVisible();
    await expect(inspector.getByText('@neoverse-ui/vue', { exact: true })).toBeVisible();
    await expect(inspector.getByText('@neoverse-ui/react', { exact: true })).toBeVisible();
  });

  test('empty-state Inspector filters scenarios and applies an independent appearance', async ({
    page,
  }, testInfo) => {
    await page.goto('/?theme=light&lang=en#data-display-empty-state');
    const stage = page.locator('#data-display-empty-state');
    const cases = stage.locator('[data-empty-state-case]');
    await expect(cases).toHaveCount(4);
    const mobile = testInfo.project.name === 'mobile';
    const inspector = await showInspector(page, mobile);
    const content = inspector.getByRole('group', { name: 'Content' });
    const appearance = inspector.getByRole('group', { name: 'Appearance' });
    await chooseOption(content, 'category', 'No results');
    await expect(cases).toHaveCount(1);
    const search = stage.locator('[data-empty-state-case="search"]');
    const state = search.getByRole('region');
    await expect(state).toHaveCSS('border-top-style', 'dashed');
    await chooseOption(appearance, 'variant', 'Compact row');
    await expect(state).toHaveCSS('border-top-width', '0px');
    await expect(state).toHaveCSS('min-height', '0px');
    await inspector.getByRole('button', { name: 'Reset specimen' }).click();
    await expect(cases).toHaveCount(4);
    await expect(state).toHaveCSS('border-top-style', 'dashed');
    if (mobile) await page.keyboard.press('Escape');
    await search.getByRole('button', { name: 'Clear filter' }).click();
    await expect(search.getByText('Project brief')).toBeVisible();
    await search.getByRole('button', { name: 'Restore filter' }).click();
    await expect(state).toBeVisible();
  });

  test('preview and Inspector edits are discarded when Explorer history changes specimen', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.goto('/?lang=en#forms-input', { waitUntil: 'domcontentloaded' });
    const live = page.locator('[data-design-lab-region="specimen"]');
    const input = live.locator('input');
    await live.getByRole('textbox').fill('From the stage');
    const inspector = await showInspector(page, mobile);
    const value = inspector.getByRole('textbox', { name: 'Value' });
    await expect(value).toHaveValue('From the stage');
    await value.fill('From the Inspector');
    await expect(input).toHaveValue('From the Inspector');
    await chooseOption(inspector, 'validation', 'Error');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveValue('From the Inspector');
    await inspector.getByRole('switch', { name: 'Read-only' }).press('Space');
    await expect(input).toHaveAttribute('readonly', '');
    await expect(value).toBeDisabled();
    if (mobile) await page.keyboard.press('Escape');
    await input.press('a');
    await expect(input).toHaveValue('From the Inspector');

    if (mobile) await page.locator('[data-playground-nav-trigger]').click();
    const explorer = page.locator('[data-playground-navigation]');
    await explorer.locator('a[href="#forms-select"]').click();
    await expect(page.locator('#forms-select')).toBeFocused();
    await expect(live).toBeVisible();
    await expect(page.locator('#forms-input')).toHaveCount(0);
    await showInspector(page, mobile);
    await expect(inspector.getByRole('combobox', { name: 'Value' })).toHaveText('Native');
    if (mobile) await page.keyboard.press('Escape');
    const runtime = live.getByRole('combobox');
    await expect(runtime).toHaveText('Native');
    await runtime.press('Enter');
    const options = await controlledPanel(runtime);
    await options.getByRole('option', { name: 'Remote' }).click();
    await expect(runtime).toHaveText('Remote');
    await showInspector(page, mobile);
    await expect(inspector.getByRole('combobox', { name: 'Value' })).toHaveText('Remote');
    if (mobile) await page.keyboard.press('Escape');
    await page.goBack();
    await expect(page).toHaveURL(/#forms-input$/);
    await expect(live).toBeFocused();
    await expect(input).toHaveValue('Neoverse Studio');
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    await expect(input).toBeEditable();
    await page.goForward();
    await expect(page).toHaveURL(/#forms-select$/);
    await expect(page.locator('#forms-select')).toBeFocused();
    await expect(runtime).toHaveText('Native');
    await showInspector(page, mobile);
    await expect(inspector.getByRole('combobox', { name: 'Value' })).toHaveText('Native');
    if (mobile) {
      await page.keyboard.press('Escape');
      await page.locator('[data-playground-nav-trigger]').click();
    }
    await explorer.locator('#explorer-family-data-display').click();
    await explorer.locator('a[href="#data-display-timeline"]').click();
    await expect(live).toBeFocused();
    await showInspector(page, mobile);
    await expect(inspector.getByText('This page is read-only.', { exact: false })).toBeVisible();
    await expect(inspector.locator('[data-specimen-control]')).toHaveCount(0);
  });

  test('Select synchronizes with the Inspector and resets without remounting', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.goto('/?theme=light&lang=en#forms-select', { waitUntil: 'domcontentloaded' });
    const live = page.locator('#forms-select');
    const runtime = live.locator('[data-form-select]');
    await runtime.press('ArrowDown');
    const options = await controlledPanel(runtime);
    const remote = options.getByRole('option', { name: 'Remote' });
    await page.keyboard.press('End');
    await expect(remote).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(runtime).toBeFocused();
    await expect(runtime).toHaveText('Remote');
    const instance = await runtime.elementHandle();

    const inspector = await showInspector(page, mobile);
    const valueField = inspector.locator('[data-specimen-control="modelValue"]');
    const value = valueField.getByRole('combobox');
    await expect(value).toHaveText('Remote');
    await expect(valueField).toContainText('Modified');
    await chooseOption(inspector, 'modelValue', 'Native');
    await expect(runtime).toHaveText('Native');
    await expect(valueField).not.toContainText('Modified');
    await chooseOption(inspector, 'modelValue', 'Remote');
    await expect(runtime).toHaveText('Remote');

    for (const name of ['Disabled', 'Read-only']) {
      const toggle = inspector.getByRole('switch', { name });
      await toggle.press('Space');
      await expect(value).toBeDisabled();
      await expect(runtime).toBeDisabled();
      if (mobile) await page.keyboard.press('Escape');
      await runtime.press('ArrowDown');
      await runtime.click({ force: true });
      await expect(runtime).toHaveAttribute('aria-expanded', 'false');
      await expect(runtime).toHaveText('Remote');
      await showInspector(page, mobile);
      await toggle.press('Space');
      await expect(value).toBeEnabled();
      await expect(runtime).toBeEnabled();
      await expect(value).toHaveText('Remote');
    }

    if (mobile) await page.keyboard.press('Escape');
    await switchToChinese(page, mobile);
    await expect(runtime).toHaveText('远程');
    await showInspector(page, mobile);
    await expect(value).toHaveText('远程');
    await inspector
      .locator('[data-specimen-control="readonly"]')
      .getByRole('switch')
      .press('Space');
    const reset = inspector.getByRole('button', { name: '重置示例' });
    await reset.press('Enter');
    await expect(reset).toBeFocused();
    await expect(value).toBeEnabled();
    await expect(value).toHaveText('原生');
    await expect(runtime).toBeEnabled();
    await expect(runtime).toHaveText('原生');
    expect(await runtime.evaluate((node, initialNode) => node === initialNode, instance)).toBe(
      true,
    );
  });

  test('Checkbox shares its checked state and keeps disabled edits until reset or navigation', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    const url = '/?theme=dark&lang=en';
    await page.goto(`${url}#forms-checkbox`, { waitUntil: 'domcontentloaded' });
    const live = page.locator('#forms-checkbox');
    const checkbox = live.getByRole('checkbox');
    const label = live.getByText('Release notifications');
    await expect(checkbox).toBeChecked();
    await label.click({ force: true });
    await expect(checkbox).not.toBeChecked();
    const instance = await checkbox.elementHandle();

    const inspector = await showInspector(page, mobile);
    const checked = inspector.getByRole('switch', { name: 'Checked' });
    const disabled = inspector.getByRole('switch', { name: 'Disabled' });
    await expect(checked).not.toBeChecked();
    await checked.press('Space');
    await expect(checkbox).toBeChecked();
    if (mobile) await page.keyboard.press('Escape');
    await checkbox.press('Space');
    await expect(checkbox).toBeFocused();
    await expect(checkbox).not.toBeChecked();
    await showInspector(page, mobile);
    await expect(checked).not.toBeChecked();

    await disabled.press('Space');
    await expect(checked).toBeDisabled();
    await expect(checkbox).toBeDisabled();
    if (mobile) await page.keyboard.press('Escape');
    await label.click({ force: true });
    await live.focus();
    await page.keyboard.press('Tab');
    await expect(checkbox).not.toBeFocused();
    await expect(checkbox).not.toBeChecked();
    await showInspector(page, mobile);
    await disabled.press('Space');
    await expect(checked).toBeEnabled();
    await expect(checkbox).toBeEnabled();
    await expect(checkbox).not.toBeChecked();
    await disabled.press('Space');

    const reset = inspector.getByRole('button', { name: 'Reset specimen' });
    await reset.press('Enter');
    await expect(reset).toBeFocused();
    await expect(checked).toBeChecked();
    await expect(checkbox).toBeChecked();
    await expect(checkbox).toBeEnabled();
    expect(await checkbox.evaluate((node, initialNode) => node === initialNode, instance)).toBe(
      true,
    );

    await checked.press('Space');
    await disabled.press('Space');
    if (mobile) await page.keyboard.press('Escape');
    await page.goto(`${url}#forms-select`);
    await expect(page.locator('#forms-select')).toBeVisible();
    await page.goBack();
    await expect(live).toBeFocused();
    await expect(checkbox).toBeChecked();
    await expect(checkbox).toBeEnabled();
    await page.goForward();
    await expect(page.locator('#forms-select')).toBeVisible();
  });

  test('Tabs keep keyboard selection, the panel and the indicator in sync with the Inspector', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en#data-display-tabs', { waitUntil: 'domcontentloaded' });
    const live = page.locator('#data-display-tabs');
    const tablist = live.getByRole('tablist');
    const overview = tablist.getByRole('tab', { name: 'Overview' });
    const activity = tablist.getByRole('tab', { name: 'Activity' });
    const disabled = tablist.getByRole('tab', { name: 'Disabled' });
    const panel = live.getByRole('tabpanel');
    await expect(disabled).toBeDisabled();
    await expect(live).toBeFocused();
    await page.evaluate(() => document.fonts.ready);
    await overview.focus();
    const trackBox = await tablist.boundingBox();
    for (const [key, selected, heading] of [
      ['ArrowRight', activity, 'Recent activity'],
      ['ArrowLeft', overview, 'Member profile'],
      ['End', activity, 'Recent activity'],
      ['Home', overview, 'Member profile'],
    ] as const) {
      await page.keyboard.press(key);
      await expect(selected).toBeFocused();
      await expect(selected).toHaveAttribute('tabindex', '0');
      await expect(selected).toHaveAttribute('aria-selected', 'true');
      await expect(panel.getByRole('heading', { name: heading })).toBeVisible();
      expect(await tablist.boundingBox()).toEqual(trackBox);
    }
    await expect(disabled).toHaveAttribute('aria-selected', 'false');
    await activity.click();
    await expect(panel).toHaveAccessibleName('Activity');
    const indicator = live.locator('.ui-tabs__indicator');
    const instance = await tablist.elementHandle();
    const marker = await indicator.elementHandle();
    await expect(indicator).toHaveAttribute('data-ready', 'true');
    const indicatorDistance = async (tab: Locator) => {
      const [plate, target] = await Promise.all([indicator.boundingBox(), tab.boundingBox()]);
      return plate && target ? Math.abs(plate.x - target.x) : Infinity;
    };
    await expect.poll(() => indicatorDistance(activity)).toBeLessThanOrEqual(1);
    const inspector = await showInspector(page, mobile);
    const editor = inspector.locator('[data-specimen-control="modelValue"]');
    const selected = editor.getByRole('combobox');
    await expect(selected).toHaveText('Activity');
    await selected.press('ArrowDown');
    const options = await controlledPanel(selected);
    await expect(options.getByRole('option')).toHaveCount(2);
    await options.getByRole('option', { name: 'Overview' }).click();
    await expect(selected).toBeFocused();
    await expect(overview).toHaveAttribute('aria-selected', 'true');
    await expect(panel).toHaveAccessibleName('Overview');
    await expect(panel.getByRole('heading', { name: 'Member profile' })).toBeVisible();
    await expect.poll(() => indicatorDistance(overview)).toBeLessThanOrEqual(1);
    await chooseOption(inspector, 'modelValue', 'Activity');
    if (mobile) await page.keyboard.press('Escape');

    const dark = mobile
      ? page.getByRole('button', { name: /Cycle theme/ })
      : page
          .getByRole('radiogroup', { name: 'Playground theme' })
          .getByRole('radio', { name: 'Dark' });
    await dark.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await switchToChinese(page, mobile);
    await expect(tablist.getByRole('tab', { name: '动态', selected: true })).toBeVisible();
    await showInspector(page, mobile);
    await expect(selected).toHaveText('动态');
    const reset = inspector.getByRole('button', { name: '重置示例' });
    await reset.press('Enter');
    await expect(reset).toBeFocused();
    await expect(selected).toHaveText('概览');
    await expect(panel).toHaveAccessibleName('概览');
    expect(await tablist.evaluate((node, before) => node === before, instance)).toBe(true);
    expect(await indicator.evaluate((node, before) => node === before, marker)).toBe(true);

    await chooseOption(inspector, 'modelValue', '动态');
    if (mobile) await page.keyboard.press('Escape');
    await page.goto(new URL('#data-display-avatar', page.url()).href);
    const avatar = page.locator('#data-display-avatar');
    await expect(avatar).toBeFocused();
    await page.goBack();
    await expect(live).toBeFocused();
    await expect(tablist.getByRole('tab', { name: '概览', selected: true })).toBeVisible();
    await expect(panel.getByRole('heading', { name: '成员资料' })).toBeVisible();
    await page.goForward();
    await expect(avatar).toBeFocused();
  });

  test('Tabs keep the selected panel when appearance or local material changes', async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en&material=glass#data-display-tabs', {
      waitUntil: 'domcontentloaded',
    });
    const live = page.locator('#data-display-tabs');
    const panel = live.getByRole('tabpanel');
    await live.getByRole('tab', { selected: true }).press('ArrowRight');
    const activity = panel.getByRole('heading', { name: 'Recent activity' });
    await expect(activity).toBeVisible();
    const mobile = testInfo.project.name === 'mobile';
    const dismiss = () => (mobile ? page.keyboard.press('Escape') : undefined);
    const stage = live.locator('.playground-stage__specimen-content');
    const list = live.getByRole('tablist');
    const indicator = live.locator('.ui-tabs__indicator');
    await expect(list).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    const glassFilter = await list.evaluate((element) => getComputedStyle(element).backdropFilter);
    await chooseOption(await showInspector(page, mobile), 'variant', 'Underline');
    await dismiss();
    await expect(indicator).toHaveCSS('height', '3px');
    await expect(list).toHaveCSS('backdrop-filter', 'none');
    await expect(activity).toBeVisible();
    const inspector = await showInspector(page, mobile);
    await chooseOption(inspector, 'materialScope', 'Frosted');
    await expect(stage).toHaveAttribute('data-neoverse-material', 'frosted');
    await expect(list).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(list).toHaveCSS('backdrop-filter', 'none');
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-material', 'glass');
    await expect(indicator).toHaveCSS('height', '3px');
    for (const appearance of ['Pill', 'Card']) {
      await chooseOption(inspector, 'variant', appearance);
      await expect(list).toHaveCSS('backdrop-filter', /blur\(/);
      await expect(list).not.toHaveCSS('backdrop-filter', glassFilter);
      await expect(live.getByRole('tab', { selected: true })).toHaveText('Activity');
      await expect(activity).toBeVisible();
    }
    await expect(indicator).toHaveCSS('backdrop-filter', 'none');
    await chooseOption(inspector, 'materialScope', 'Aurora Glass');
    await dismiss();
    await expect(stage).toHaveAttribute('data-neoverse-material', 'glass');
    await expect(list).toHaveCSS('backdrop-filter', glassFilter);
    await expect(indicator).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    await expect(indicator).toHaveCSS('border-bottom-left-radius', '0px');
    await expect(activity).toBeVisible();
    await showInspector(page, mobile);
    await inspector.getByRole('button', { name: 'Reset specimen' }).press('Enter');
    await dismiss();
    await expect(indicator).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    await expect(panel.getByRole('heading', { name: 'Member profile' })).toBeVisible();
  });

  test('Card surface edits keep the same card and restore its automatic surface', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=dark&lang=en#card-card', { waitUntil: 'domcontentloaded' });
    const live = page.locator('#card-card');
    const card = live.locator('article');
    await expect(card).toHaveAttribute('data-surface', 'auto');
    await expect(card).toHaveCSS('backdrop-filter', /blur\(/);
    await expect(live.locator('.playground-stage__specimen-content')).toHaveCSS(
      'animation-name',
      'none',
    );
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const measureCard = () =>
      card.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const { borderTopWidth, borderBottomWidth } = getComputedStyle(element);
        return {
          width,
          centerX: x + width / 2,
          centerY: y + height / 2,
          heightInsideBorder: height - parseFloat(borderTopWidth) - parseFloat(borderBottomWidth),
        };
      });
    const initialGeometry = await measureCard();
    const content = card.getByRole('heading', { name: 'Reference card' });
    const initialContent = await content.elementHandle();
    const inspector = await showInspector(page, mobile);
    await chooseOption(inspector, 'surface', 'Elevated');
    await expect(card).toHaveAttribute('data-surface', 'elevated');
    await expect(card).toHaveCSS('backdrop-filter', 'none');
    expect(await content.evaluate((node, before) => node === before, initialContent)).toBe(true);
    await chooseOption(inspector, 'surface', 'None');
    await expect(card).toHaveAttribute('data-surface', 'none');
    expect(await measureCard()).toEqual(initialGeometry);
    expect(await content.evaluate((node, before) => node === before, initialContent)).toBe(true);
    await chooseOption(inspector, 'surface', 'Automatic');
    await expect(card).toHaveAttribute('data-surface', 'auto');
    if (mobile) await page.keyboard.press('Escape');

    const client = await page.context().newCDPSession(page);
    await client.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    });
    await expect(card).toHaveCSS('backdrop-filter', 'none');
    await expect(page.locator('[data-neoverse-glass-renderer-canvas]')).toHaveCount(0);
    await expect(card).toContainText('Reference card');
  });

  test('Dock selection and its shared indicator follow real navigation and Inspector edits', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.goto('/?lang=en#dock-component', { waitUntil: 'domcontentloaded' });
    const dock = page.locator('#dock-component nav');
    const projects = dock.getByRole('link', { name: 'Projects' });
    await projects.press('Enter');
    await expect(projects).toHaveAttribute('aria-current', 'location');
    await expect(page).toHaveURL(/[?&]dock=projects(?:&|#)/);
    await expect(dock).toHaveAttribute('data-neoverse-navigation-indicator-ready', 'true');

    const inspector = await showInspector(page, mobile);
    await inspector.getByRole('switch', { name: 'Navigation indicator' }).press('Space');
    await expect(dock.locator('.ui-control-surface__indicator')).toHaveCount(0);
    await inspector.getByRole('switch', { name: 'Compact' }).press('Space');
    if (mobile) await page.keyboard.press('Escape');
    const focus = dock.getByRole('link', { name: 'Focus' });
    await focus.press('Enter');
    await expect(focus).toHaveAttribute('aria-current', 'location');
    await expect(page).toHaveURL(/[?&]dock=focus(?:&|#)/);
    await expect(projects).not.toHaveAttribute('aria-current');
    const reopened = await showInspector(page, mobile);
    await reopened.getByRole('switch', { name: 'Navigation indicator' }).press('Space');
    if (mobile) await page.keyboard.press('Escape');
    await expect(dock.locator('.ui-control-surface__indicator')).toHaveAttribute(
      'data-ready',
      'true',
    );
    await expectNoPageOverflow(page);
  });

  test('the Inspector edits a real Button and resets activation state without remounting it', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.goto('/?theme=light&lang=en#controls-button', { waitUntil: 'domcontentloaded' });
    const live = page.locator('[data-design-lab-region="specimen"]');
    const button = live.locator('.ui-button');
    const inspector = page.locator('#design-lab-inspector');
    await expect(live).toBeFocused();
    await expect(page.locator('[data-design-lab-region="module"]')).toHaveCount(0);
    await expect(button).toHaveCSS('height', '36px');
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(live.locator('output')).toHaveText('Activations: 1');
    const instance = await button.elementHandle();

    if (mobile) await page.locator('[data-playground-inspector-trigger]').click();
    const size = inspector.getByRole('combobox', { name: 'Size' });
    await size.press('ArrowDown');
    const large = (await controlledPanel(size)).getByRole('option', { name: 'Large' });
    await page.keyboard.press('End');
    await expect(large).toBeFocused();
    await Promise.all([
      page.waitForFunction(() => {
        const target = document.querySelector('#controls-button .ui-button');
        if (!target) return false;
        const height = Number.parseFloat(getComputedStyle(target).height);
        return height > 36 && height < 44;
      }),
      page.keyboard.press('Enter'),
    ]);
    await expect(size).toBeFocused();
    await expect(size.locator('..')).toContainText('Large');
    await expect(button).toHaveCSS('height', '44px');
    const sizeField = inspector.locator('[data-specimen-control="size"]');
    await expect(sizeField).toContainText('Modified');
    const initialRadius = await button.evaluate(
      (element) => getComputedStyle(element).borderTopLeftRadius,
    );
    await chooseOption(inspector, 'radius', 'Square');
    await expect(button).toHaveCSS('border-top-left-radius', '0px');
    await chooseOption(inspector, 'radius', 'Pill');
    await expect(button).toHaveCSS('border-top-left-radius', '9999px');
    await expect(button).toHaveCSS('height', '44px');
    await chooseOption(inspector, 'surface', 'None');
    await expect(button).toHaveCSS('backdrop-filter', 'none');
    await chooseOption(inspector, 'variant', 'Success');
    await expect(button).toHaveAccessibleName('Mark complete');
    await expect(live.locator('output')).toHaveText('Activations: 1');
    const disabled = inspector.getByRole('switch', { name: 'Disabled' });
    await disabled.press('Space');
    await expect(button).toBeDisabled();
    await disabled.press('Space');
    await expect(button).toBeEnabled();
    await inspector.getByRole('switch', { name: 'Loading' }).press('Space');
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-busy', 'true');

    await inspector.getByRole('button', { name: 'Reset specimen' }).press('Enter');
    if (mobile) await page.keyboard.press('Escape');
    await expect(button).toBeEnabled();
    await expect(button).toHaveAccessibleName('Run example');
    await expect(button).toHaveCSS('height', '36px');
    await expect(button).toHaveCSS('border-top-left-radius', initialRadius);
    await expect(sizeField).not.toContainText('Modified');
    await expect(live.locator('output')).toHaveText('Activations: 0');
    expect(await button.evaluate((node, initialNode) => node === initialNode, instance)).toBe(true);
  });

  test('the Inspector switches an appearance variant on a presentational component', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.goto('/?theme=light&lang=en#status-feedback-badge', {
      waitUntil: 'domcontentloaded',
    });
    const badge = page.locator('[data-design-lab-region="specimen"] .ui-badge');
    await expect(badge).toHaveText('Neutral');
    const inspector = await showInspector(page, mobile);
    await expect(inspector.locator('[data-specimen-control="variant"]')).toBeVisible();
    await chooseOption(inspector, 'variant', 'Danger');
    await expect(badge).toHaveText('Danger');
    await expect(badge).toHaveClass(/ui-badge--danger/);
    await inspector.getByRole('button', { name: 'Reset specimen' }).click();
    await expect(badge).toHaveText('Neutral');
    await expect(badge).toHaveClass(/ui-badge--neutral/);
  });

  test('a reload returns an edited specimen to its initial state', async ({ page }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.goto('/?theme=light&lang=en#status-feedback-badge', {
      waitUntil: 'domcontentloaded',
    });
    const badge = page.locator('[data-design-lab-region="specimen"] .ui-badge');
    await expect(badge).toHaveText('Neutral');
    await chooseOption(await showInspector(page, mobile), 'variant', 'Danger');
    await expect(badge).toHaveText('Danger');

    // Editing is page-lifetime state: a reload must not resurrect the previous
    // selection from the shared preference record.
    await page.reload();
    await expect(badge).toHaveText('Neutral');
    await expect(badge).toHaveClass(/ui-badge--neutral/);
  });

  test('SegmentedControl stays put and follows the Inspector', async ({ page, hasTouch }) => {
    await page.goto('/playground?lang=en#controls-segmented-control');
    const live = page.locator('#controls-segmented-control');
    const list = live.getByRole('radio', { name: 'List' });
    const grid = live.getByRole('radio', { name: 'Grid' });
    await expect(live.getByRole('radio', { name: 'Timeline' })).toBeDisabled();
    await page.evaluate(() => document.fonts.ready);
    await expect(live.locator('[data-playground-preview-enter]')).toHaveCSS('transform', 'none');
    const position = await list.boundingBox();
    await list.press('ArrowRight');
    await expect(grid).toBeChecked();
    await expect(grid).toBeFocused();
    expect(await list.boundingBox()).toEqual(position);

    const inspector = await showInspector(page, hasTouch);
    const selected = inspector.getByRole('combobox', { name: 'Selected option' });
    await expect(selected).toHaveText('Grid');
    await chooseOption(inspector, 'modelValue', 'List');
    const disabled = inspector.getByRole('switch', { name: 'Disabled' });
    await disabled.press('Space');
    await expect(selected).toBeDisabled();
    if (hasTouch) await page.keyboard.press('Escape');
    await expect(list).toBeChecked();
    await expect(grid).toBeDisabled();

    await showInspector(page, hasTouch);
    await inspector.getByRole('button', { name: 'Reset specimen' }).click();
    if (hasTouch) await page.keyboard.press('Escape');
    await expect(grid).toBeEnabled();
    await expect(list).toBeChecked();
  });

  test('the Inspector overrides local material scope and explicit Frosted surfaces without remounting', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&material=glass&lang=en&fps=0#forms-input', {
      waitUntil: 'domcontentloaded',
    });
    const stageContent = page.locator('#forms-input .playground-stage__specimen-content');
    const input = page.locator('#forms-input input');
    await input.fill('Local override stays mounted');
    const handle = await input.elementHandle();
    await expect(stageContent).not.toHaveAttribute('data-neoverse-material');

    const inspector = await showInspector(page, mobile);
    await chooseOption(inspector, 'materialScope', 'Frosted');
    await expect(stageContent).toHaveAttribute('data-neoverse-material', 'frosted');
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-material', 'glass');
    await expect(inspector.locator('[data-specimen-control="materialScope"]')).toContainText(
      'Modified',
    );
    await expect(inspector.locator('a[href^="/frame"]')).toHaveAttribute(
      'href',
      /material=frosted/,
    );
    await expect(input).toHaveValue('Local override stays mounted');
    expect(await input.evaluate((node, before) => node === before, handle)).toBe(true);

    await inspector.getByRole('button', { name: 'Reset specimen' }).click();
    await expect(stageContent).not.toHaveAttribute('data-neoverse-material');
    expect(await input.evaluate((node, before) => node === before, handle)).toBe(true);

    if (mobile) await page.keyboard.press('Escape');
    await page.goto('/?theme=light&material=solid&lang=en&fps=0#dock-component', {
      waitUntil: 'domcontentloaded',
    });
    const dock = page.locator('#dock-component nav');
    const dockInspector = await showInspector(page, mobile);
    await chooseOption(dockInspector, 'surface', 'Frosted');
    await expect(dock).toHaveAttribute('data-surface', 'frosted');
    await expect(dock).toHaveCSS('backdrop-filter', /blur\(/);
    await dockInspector.getByRole('button', { name: 'Reset specimen' }).click();
    await expect(dock).toHaveAttribute('data-surface', 'auto');
  });
});
