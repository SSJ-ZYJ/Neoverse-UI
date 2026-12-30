import { expect, test } from '@playwright/test';
import { expectNoPageOverflow } from '../../support/e2e';
import {
  compactToolbar,
  showInspector,
  switchToChinese,
  usesDrawers,
} from '../../support/playground';

test.describe('playground', () => {
  test('theme reveal and language fade preserve specimen state', async ({ page }) => {
    const mobile = compactToolbar(page);
    await page.goto('/playground?theme=light&lang=en&fps=0#controls-button');
    const specimen = page.locator('#controls-button');
    const specimenButton = specimen.getByRole('button');
    await specimenButton.click();
    await expect(specimen.locator('output')).toHaveText('Activations: 1');

    const mode = mobile ? 'cycle' : 'segments';
    const theme = page.locator(`[data-playground-theme-control="${mode}"]`);
    const target = mobile ? theme : theme.getByRole('radio', { name: 'Dark' });
    const trigger = mobile ? theme : theme.getByRole('radio', { name: 'Light' });
    const box = await target.boundingBox();
    if (!box) throw new Error('Target theme button has no bounding box');
    // Hold each snapshot until its real animation can be sampled, even on a slow compositor.
    await page.addStyleTag({
      content:
        ':root[data-neoverse-appearance-motion]::view-transition-old(root) { animation-play-state: paused; }',
    });
    const root = page.locator('html');
    async function midpoint() {
      const sample = await page.waitForFunction(() => {
        const pseudo = '::view-transition-old(root)';
        const track = document
          .getAnimations()
          .find(
            ({ effect }) => effect instanceof KeyframeEffect && effect.pseudoElement === pseudo,
          );
        if (!track?.effect || track.playState !== 'paused') return;
        track.currentTime = Number(track.effect.getComputedTiming().duration) / 2;
        const { maskImage, opacity } = getComputedStyle(document.documentElement, pseudo);
        track.play();
        return { maskImage, opacity: Number(opacity) };
      });
      await expect(root).not.toHaveAttribute('data-neoverse-appearance-motion');
      return sample.jsonValue();
    }
    await trigger.press(mobile ? 'Enter' : 'ArrowRight');
    const maskImage = (await midpoint())?.maskImage;
    if (!maskImage) throw new Error('Theme reveal mask is missing');
    const stops = [...maskImage.matchAll(/\)\s+([\d.]+)px/g)];
    expect(Number(stops[0]?.[1])).toBeGreaterThan(0);
    expect(Number(stops[1]?.[1]) - Number(stops[0]?.[1])).toBeGreaterThanOrEqual(24);
    const center = maskImage.match(/at ([\d.]+)px ([\d.]+)px/);
    expect(center).not.toBeNull();
    expect(Number(center?.[1])).toBeCloseTo(box.x + box.width / 2, 1);
    expect(Number(center?.[2])).toBeCloseTo(box.y + box.height / 2, 1);
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(target).toBeFocused();

    await switchToChinese(page, mobile);
    const opacity = (await midpoint())?.opacity;
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThan(1);
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(page).toHaveURL(/lang=zh.*#controls-button$/);
    await expect(specimenButton).toHaveAccessibleName('运行示例');
    await expect(specimen.locator('output')).toHaveText('触发次数：1');
  });

  test('reduced motion suppresses preference transitions', async ({ page }) => {
    const mobile = compactToolbar(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/playground?theme=light&lang=en&fps=0');
    const mode = mobile ? 'cycle' : 'segments';
    const theme = page.locator(`[data-playground-theme-control="${mode}"]`);
    await (mobile ? theme : theme.getByRole('radio', { name: 'Dark' })).click();
    await switchToChinese(page, mobile);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(
      await page.evaluate(
        () =>
          getComputedStyle(document.documentElement, '::view-transition-old(root)').animationName,
      ),
    ).toBe('none');
  });

  test('the stage title adds the English term only in the Chinese interface', async ({ page }) => {
    await page.goto('/?theme=light&lang=zh&fps=0#data-display-tabs');
    const specimenTitle = page.locator('#stage-title');
    await expect(specimenTitle).toHaveAccessibleName('标签页');
    const english = specimenTitle.locator('.playground-stage__title-secondary');
    await expect(english).toHaveText('Tabs');
    await expect(english).toHaveAttribute('lang', 'en');
    await expect(english).toHaveAttribute('aria-hidden', 'true');

    // The reading aid qualifies the title: it must stay smaller and lighter
    // than the localized term it follows.
    const typography = await specimenTitle.evaluate((heading) => {
      const term = heading.querySelector('.playground-stage__title-secondary');
      if (term === null) throw new Error('Stage title has no English term');
      const headingStyle = getComputedStyle(heading);
      const termStyle = getComputedStyle(term);
      return {
        headingSize: Number.parseFloat(headingStyle.fontSize),
        termSize: Number.parseFloat(termStyle.fontSize),
        headingWeight: Number(headingStyle.fontWeight),
        termWeight: Number(termStyle.fontWeight),
      };
    });
    expect(typography.termSize).toBeLessThan(typography.headingSize);
    expect(typography.termWeight).toBeLessThan(typography.headingWeight);

    await page.goto('/?theme=light&lang=en&fps=0#data-display-tabs');
    await expect(page.locator('#stage-title')).toHaveAccessibleName('Tabs');
    await expect(page.locator('.playground-stage__title-secondary')).toHaveCount(0);
    await expect(page.locator('#data-display-tabs .playground-stage__heading p')).toHaveText(
      'Navigation',
    );
  });

  test('the Explorer opens component pages directly from their family', async ({
    page,
  }, testInfo) => {
    await page.goto('/playground?lang=en', { waitUntil: 'domcontentloaded' });
    const mobile = testInfo.project.name === 'mobile';
    await page.locator('[data-playground-nav-trigger]').click();
    const explorer = page.locator('[data-playground-navigation]');

    await explorer.locator('#explorer-family-navigation').click();
    await expect(explorer.locator('a[href="#data-display-tabs"]')).toBeVisible();
    await explorer.locator('a[href="#data-display-tabs"]').click();
    await expect(page).toHaveURL(/#data-display-tabs$/);
    await expect(page.locator('[data-design-lab-region="specimen"]')).toBeVisible();
    await expect(page.locator('#data-display-tabs')).toBeVisible();
    await expect(page.locator('#data-display-avatar')).toHaveCount(0);

    if (mobile) await page.locator('[data-playground-nav-trigger]').click();
    await explorer.locator('#explorer-family-surfaces').click();
    await expect(explorer.locator('#explorer-family-surfaces')).toBeVisible();
    await expect(explorer.locator('a[href="#card-card"]')).toBeVisible();
    await explorer.locator('a[href="#card-card"]').click();
    await expect(page).toHaveURL(/#card-card$/);
    await expect(page.locator('[data-design-lab-region="specimen"]')).toBeVisible();
  });

  test('the Card gallery compares surface presets without changing the content', async ({
    page,
  }) => {
    await page.goto('/frame?theme=light&lang=en#card', { waitUntil: 'domcontentloaded' });
    const comparison = page.locator('#card-card');
    for (const [example, surface] of [
      ['default', 'auto'],
      ['elevated', 'elevated'],
      ['transparent', 'none'],
    ] as const) {
      const card = comparison.locator(`[data-specimen-card-surface="${example}"] .ui-card`);
      await expect(card).toHaveAttribute('data-surface', surface);
      await expect(card.getByRole('heading', { name: 'Reference card' })).toBeVisible();
      await expect(card.getByRole('button', { name: 'Continue' })).toBeVisible();
    }
    const defaultCard = comparison.locator('[data-specimen-card-surface="default"] .ui-card');
    await expect(defaultCard).toHaveClass(/material-role-panel/);
    await expect(defaultCard).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await expect(
      comparison.locator('[data-surface="subtle"] > [data-surface="none"].ui-card'),
    ).toBeVisible();
  });

  test('Explorer lists component pages directly without aggregate fixtures', async ({ page }) => {
    await page.goto('/playground?lang=en', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-playground-nav-trigger]').click();
    const explorer = page.locator('[data-playground-navigation]');
    await explorer.locator('#explorer-family-forms').click();
    await expect(explorer.locator('a[href="#forms-choice-controls"]')).toHaveCount(0);
    await expect(explorer.locator('a[href="#forms-checkbox"]')).toBeVisible();
    await expect(explorer.locator('a[href="#forms-radio-group"]')).toBeVisible();
    await expect(explorer.locator('a[href="#forms-switch"]')).toBeVisible();

    await explorer.locator('#explorer-family-layout-elevation').click();
    await expect(explorer.locator('a[href="#foundation-layout-shape"]')).toHaveCount(0);
    for (const id of [
      'layout-shape-spacing',
      'layout-primitives',
      'layout-container-query',
      'layout-app-shell',
      'layout-schema',
    ]) {
      await expect(explorer.locator(`a[href="#${id}"]`)).toBeVisible();
    }
    await expect(explorer.locator('a[href="#layout-shape-radius"]')).toBeVisible();
    await expect(explorer.locator('a[href="#layout-shape-border"]')).toBeVisible();
    await expect(explorer.locator('a[href="#layout-reflow"]')).toBeHidden();
    await explorer.locator('#explorer-family-motion').click();
    await expect(explorer.locator('a[href="#layout-reflow"]')).toBeVisible();
  });

  test('the selected Explorer row has a centered rail that spans over half its height', async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?lang=en#foundation-prose', { waitUntil: 'domcontentloaded' });
    if (testInfo.project.name === 'mobile') {
      await page.getByRole('button', { name: 'Open Explorer' }).click();
    }
    const active = page.locator('.playground-explorer__leaf[href="#foundation-prose"]');
    await expect(active).toBeVisible();

    const plate = page.locator('.playground-explorer > .ui-navigation-selection');
    await expect(plate).toHaveAttribute('data-ready', 'true');
    const rail = await plate.evaluate((node) => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--neoverse-color-accent-primary)';
      document.body.append(probe);
      const accent = getComputedStyle(probe).color;
      probe.remove();
      const bar = getComputedStyle(node, '::after');
      const height = Number.parseFloat(bar.height);
      const rowHeight = Number.parseFloat(getComputedStyle(node).height);
      return {
        accent,
        color: bar.backgroundColor,
        fraction: height / rowHeight,
        centerOffset: Number.parseFloat(bar.bottom) + height / 2 - rowHeight / 2,
      };
    });

    // The Explorer uses a soft azure selection plate and keeps its start rail on
    // the same primary accent. Any surface that retunes the plate retunes the
    // rail together.
    expect(rail.color).toBe(rail.accent);
    expect(rail.fraction).toBeGreaterThan(0.5);
    expect(rail.fraction).toBeLessThan(0.65);
    expect(Math.abs(rail.centerOffset)).toBeLessThan(0.5);
  });
  for (const [id, selector] of [
    ['controls-icon-button', '.ui-icon-button'],
    ['controls-action', '.ui-action'],
    ['status-feedback-badge', '.ui-badge'],
    ['status-feedback-indicator', '.ui-status-indicator'],
    ['status-feedback-skeleton', '.ui-skeleton'],
    ['status-feedback-notice', '.ui-notice'],
    ['status-feedback-tooltip', '.ui-tooltip-surface'],
    ['data-display-avatar', '.ui-avatar'],
    ['data-display-stat-card', '.ui-stat-card'],
    ['data-display-disclosure', '.ui-disclosure'],
    ['forms-select', '.ui-select'],
    ['forms-field-states', '.ui-field'],
  ] as const) {
    test(`a focused ${id} mounts only one representative component`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      await page.goto(`/?lang=en#${id}`, { waitUntil: 'domcontentloaded' });
      const stage = page.locator('[data-design-lab-region="specimen"]');
      await expect(stage).toBeVisible();
      await expect(stage.locator(selector)).toHaveCount(1);
      await expect(stage.locator('.playground-material-backdrop, [data-qa-matrix]')).toHaveCount(0);
    });
  }

  test('the isolated frame keeps diagnostic backdrops and the complete form matrix', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#forms', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('[data-qa-matrix]')).toBeVisible();
    await expect(page.locator('[data-qa-stage="gradient"]')).toBeVisible();
    await expect(page.locator('[data-qa-stage="neutral"]')).toBeVisible();
    await expect(page.locator('[data-qa-stage="reduced"]')).toBeVisible();
    await expect(page.locator('[data-form-input]')).toBeVisible();
  });
  test('individual choice controls are independent while the combined fixture remains available', async ({
    page,
  }) => {
    for (const [id, target, unrelated] of [
      ['forms-checkbox', 'data-form-checkbox', 'data-form-radio-group'],
      ['forms-radio-group', 'data-form-radio-group', 'data-form-switch'],
      ['forms-switch', 'data-form-switch', 'data-form-checkbox'],
    ] as const) {
      await page.goto(`/?lang=en#${id}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('[data-design-lab-region="specimen"]')).toBeVisible();
      await expect(page.locator(`#${id}`)).toBeAttached();
      await expect(page.locator(`[${target}]`)).toHaveCount(1);
      await expect(page.locator(`[${unrelated}]`)).toHaveCount(0);
    }
    await page.goto('/frame?theme=light&lang=en#forms', {
      waitUntil: 'domcontentloaded',
    });
    for (const fixture of ['data-form-checkbox', 'data-form-radio-group', 'data-form-switch']) {
      await expect(page.locator(`[${fixture}]`)).toHaveCount(1);
    }
  });

  test('Popover and DropdownMenu have separate leaf previews without changing overlay fixtures', async ({
    page,
  }) => {
    await page.goto('/?lang=en#overlays-popover', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-overlay-popover]')).toBeVisible();
    await expect(page.locator('[data-overlay-dropdown]')).toHaveCount(0);

    await page.goto('/?lang=en#overlays-dropdown-menu', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-overlay-dropdown]')).toBeVisible();
    await expect(page.locator('[data-overlay-popover]')).toHaveCount(0);

    await page.goto('/frame?theme=light&lang=en#overlays', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('[data-overlay-popover]')).toBeVisible();
    await expect(page.locator('[data-overlay-dropdown]')).toBeVisible();
  });

  test('isolated QA routes retain the original complete galleries', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#controls', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-design-lab-region="module"]')).toBeVisible();
    await expect(page.locator('#controls-icon-button')).toBeVisible();
    await expect(page.locator('#controls-segmented-control')).toBeVisible();

    await page.goto('/frame?theme=light&lang=en#controls-icon-button', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('#controls-icon-button')).toBeVisible();
    await expect(page.locator('[data-design-lab-region="module"]')).toHaveCount(0);
    await expect(page.locator('#controls-segmented-control')).toHaveCount(0);
  });

  test('the overview keeps the chosen material after reload and opens a component page', async ({
    page,
  }) => {
    await page.goto('/playground?theme=dark&lang=en', { waitUntil: 'domcontentloaded' });
    const sample = page.locator('[data-overview-hero] .playground-overview-hero__sample');
    await expect(sample).toHaveAttribute('data-surface', 'glass-subtle');
    const inspector = await showInspector(page, true);
    await expect(inspector).toContainText('12 px');
    await inspector.locator('[data-overview-tier]').getByRole('radio').last().click();
    await expect(inspector).toContainText('glass-elevated');
    await expect(inspector).toContainText('18 px');
    await expect(inspector).toContainText('145%');
    await expect(sample).toHaveAttribute('data-surface', 'glass-elevated');

    await page.reload();
    await expect(sample).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await page.locator('[data-overview-link="controls-button"]').click();
    await expect(page).toHaveURL(/#controls-button$/);
    await expect(page.locator('[data-design-lab-region="specimen"]')).toBeVisible();
    await expect(page.locator('iframe')).toHaveCount(0);
  });

  test('selecting a page from the Explorer resets stage scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?lang=en#materials-foundation', { waitUntil: 'domcontentloaded' });
    const workspace = page.locator('[data-design-lab-workspace]');
    await expect(page.locator('[data-foundation-matrix]')).toBeAttached();
    await workspace.evaluate((element) => element.scrollTo({ top: 760, behavior: 'instant' }));

    const navigation = page.locator('[data-playground-navigation]');
    await navigation.locator('#explorer-family-navigation').click();
    await navigation.locator('a[href="#data-display-tabs"]').click();
    await expect(page).toHaveURL(/#data-display-tabs$/);
    await expect(page.locator('[data-design-lab-region="specimen"]')).toBeVisible();
    await expect.poll(() => workspace.evaluate((element) => element.scrollTop)).toBe(0);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`a reload matches the ${theme} workspace while the preview loads`, async ({
      page,
    }, testInfo) => {
      const mobile = testInfo.project.name === 'mobile';
      const queryTheme = theme === 'light' ? 'dark' : 'light';
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: queryTheme });
      await page.goto(`/?theme=${queryTheme}&lang=en&fps=0#overlays-popover`);
      await expect(page.locator('#overlays-popover')).toBeAttached();
      if (mobile) {
        const cycle = page.locator('[data-playground-theme-control="cycle"]');
        await cycle.click();
        if (theme === 'light') await cycle.click();
      } else {
        await page
          .locator('[data-playground-theme-control="segments"]')
          .getByRole('radio', { name: theme === 'light' ? 'Light' : 'Dark' })
          .click();
      }
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await page.getByRole('radio', { name: 'Optical' }).click();

      const layout = async () => {
        const banner = page.getByRole('banner');
        const stage = page.getByRole('main');
        const panels = page.getByRole('complementary');
        return {
          banner: await banner.boundingBox(),
          stage: await stage.boundingBox(),
          panels: await Promise.all((await panels.all()).map((panel) => panel.boundingBox())),
          canvas: await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor),
          toolbarTint: await banner.evaluate((el) =>
            getComputedStyle(el).getPropertyValue('--neoverse-material-background'),
          ),
          field: await stage.evaluate((el) => getComputedStyle(el).backgroundImage),
        };
      };
      const mountedLayout = await layout();
      expect(mountedLayout.panels).toHaveLength(mobile ? 0 : 2);
      expect(mountedLayout.field).not.toBe('none');

      const entry = Promise.withResolvers<void>();
      await page.route(/\/(?:assets\/playground\.js|src\/main\.ts)(?:\?|$)/, async (route) => {
        await entry.promise;
        await route.continue();
      });

      try {
        await page.reload({ waitUntil: 'commit' });
        await expect(page.getByRole('banner')).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect.poll(layout).toEqual(mountedLayout);
        entry.resolve();
        await expect(page.locator('[data-design-lab-workspace]')).toBeVisible();
        await expect(page.locator('#overlays-popover')).toBeVisible();
        await expect.poll(layout).toEqual(mountedLayout);
      } finally {
        entry.resolve();
      }
    });
  }

  test('a reload restores the reading position', async ({ page }) => {
    await page.goto('/?lang=en#foundation-prose', { waitUntil: 'domcontentloaded' });
    const workspace = page.locator('[data-design-lab-workspace]');
    await expect(page.locator('[data-foundation-prose]')).toBeAttached();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await workspace.evaluate((element) => element.scrollTo({ top: 760, behavior: 'instant' }));
    await expect.poll(() => workspace.evaluate((element) => element.scrollTop)).toBe(760);

    await page.reload();
    await expect(page.locator('[data-foundation-prose]')).toBeAttached();
    await page.evaluate(() => document.fonts.ready.then(() => new Promise(requestAnimationFrame)));
    await expect.poll(() => workspace.evaluate((element) => element.scrollTop)).toBe(760);
  });

  test('a specimen deep link resolves its module and moves focus to the specimen', async ({
    page,
  }) => {
    for (const specimenId of [
      'foundation-typography',
      'controls-action',
      'status-feedback-notice',
      'composition-reading',
    ]) {
      await page.goto(`/#${specimenId}`, { waitUntil: 'domcontentloaded' });
      const specimen = page.locator(`#${specimenId}`);
      await expect(
        page.locator('[data-design-lab-region="specimen"], [data-design-lab-region="docs"]'),
      ).toBeVisible();
      await expect(specimen).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`#${specimenId}$`));
      await expect
        .poll(() => specimen.evaluate((element) => document.activeElement === element))
        .toBe(true);
      await expect(page.getByRole('banner')).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    }
  });

  test('each drawer traps focus when open and restores focus on Escape', async ({ page }) => {
    test.skip(!usesDrawers(page), 'The drawer only exists below the xl breakpoint.');
    await page.goto('/?lang=en#controls-button', { waitUntil: 'domcontentloaded' });
    for (const [name, triggerAttribute] of [
      ['Explorer', 'data-playground-nav-trigger'],
      ['Inspector', 'data-playground-inspector-trigger'],
    ] as const) {
      const trigger = page.locator(`[${triggerAttribute}]`);
      const drawer = page.getByRole('dialog', { name });
      await expect(drawer).toBeHidden();

      await trigger.press('Enter');
      await expect(drawer).toBeVisible();
      await expect(drawer.getByRole('button', { name: `Close ${name}` })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(drawer.locator(':focus')).toHaveCount(1);
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator('header.playground-shell__toolbar :focus')).toHaveCount(0);

      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      await expect(trigger).toBeFocused();

      await trigger.click();
      await expect(drawer).toBeVisible();
      await expect
        .poll(() =>
          drawer.evaluate((el) => {
            const backdrop = el.parentElement?.querySelector('.ui-drawer__backdrop');
            return backdrop && getComputedStyle(backdrop, '::before').backgroundColor;
          }),
        )
        .not.toBe('rgba(0, 0, 0, 0)');
      const material = await drawer.evaluate((el) => {
        const backdrop = el.parentElement?.querySelector('.ui-drawer__backdrop');
        if (!backdrop) throw new Error('Drawer backdrop is missing');
        const scrim = getComputedStyle(backdrop, '::before');
        const shadow = getComputedStyle(backdrop, '::after');
        return {
          scrimTint: scrim.backgroundColor,
          scrimFilter: scrim.backdropFilter,
          scrimCutout: scrim.clipPath,
          drawerFilter: getComputedStyle(el).backdropFilter,
          drawerEdge: getComputedStyle(el, '::before').display,
          shadowContent: shadow.content,
          shadow: shadow.boxShadow,
        };
      });
      expect(material.scrimTint).not.toBe('rgba(0, 0, 0, 0)');
      expect(material.scrimFilter).toBe('none');
      expect(material.scrimCutout).toContain('evenodd');
      expect(material.drawerFilter).toContain('blur(12px)');
      expect(material.drawerEdge).not.toBe('none');
      const toolbar = page.locator('header.playground-shell__toolbar');
      expect(material.shadowContent).not.toBe('none');
      expect(material.shadow).not.toBe('none');
      expect(material.shadow).toBe(
        await toolbar.evaluate((el) => getComputedStyle(el, '::after').boxShadow),
      );
      const outsideX = name === 'Explorer' ? 380 : 10;
      await page.mouse.click(outsideX, 400);
      await expect(drawer).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  });

  test('the Explorer toggles family page lists without exposing hidden pages', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.goto('/?lang=en#controls-button', { waitUntil: 'domcontentloaded' });
    if (mobile) await page.getByRole('button', { name: 'Open Explorer' }).click();
    const navigation = page.locator('[data-playground-navigation]');
    const list = page.locator('#explorer-pages-data-display');
    const toggle = navigation.locator('#explorer-family-data-display');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(list).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(list).toBeVisible();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(list).toBeHidden();
  });

  test('Explorer domain names fit on one line in both languages', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const lang of ['en', 'zh']) {
      await page.goto(`/?lang=${lang}#controls-button`);
      if (usesDrawers(page)) await page.locator('[data-playground-nav-trigger]').click();
      const filter = page.locator('[data-explorer-domain-filter]');
      await expect(filter).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const labels = await filter.getByRole('radio').evaluateAll((items) =>
        items.map((item) => {
          const label = document.createTreeWalker(item, NodeFilter.SHOW_TEXT).nextNode();
          if (!label) throw new Error('Missing domain label');
          const text = document.createRange();
          text.selectNodeContents(label);
          return { lines: text.getClientRects().length, width: item.getBoundingClientRect().width };
        }),
      );
      expect(labels.map((label) => label.lines)).toEqual([1, 1, 1, 1, 1]);
      if (lang === 'zh') {
        const widths = labels.map((label) => label.width);
        expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(0.1);
      }
    }
  });

  test('a narrow navigation row grows for wrapped text and stays square when compact', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?lang=en#controls-navigation-item');
    const item = page.locator('#controls-navigation-item .ui-navigation-item');
    await item.evaluate((link) => {
      link.style.maxInlineSize = '60px';
    });
    const label = item.locator('.ui-navigation-item__label');
    const height = await item.evaluate((link) => link.clientHeight);
    expect(await label.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
    const inspector = await showInspector(page, usesDrawers(page));
    await inspector.locator('[data-specimen-control="wrapLabel"]').getByRole('switch').click();
    await expect.poll(() => item.evaluate((link) => link.clientHeight)).toBeGreaterThan(height);
    expect(await label.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    await inspector.locator('[data-specimen-control="compact"]').getByRole('switch').click();
    await expect.poll(() => item.evaluate((link) => link.clientHeight)).toBe(height);
    expect(await item.evaluate((link) => link.clientWidth)).toBe(height);
  });

  test('filtering out the current page removes its scroll range and restores it on clear', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.setViewportSize({ width: mobile ? 390 : 1440, height: 440 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?lang=en#data-display-disclosure');
    if (mobile) await page.locator('[data-playground-nav-trigger]').click();
    const pane = page.locator('#design-lab-navigation');
    const track = pane.locator('.playground-explorer');
    const plate = track.locator('.ui-navigation-selection');
    const overflow = () => track.evaluate((node) => node.scrollHeight - node.clientHeight);
    await expect(plate).toBeVisible();
    await expect.poll(overflow).toBeGreaterThan(0);
    const search = pane.getByRole('searchbox');
    await search.fill('no-matching-page');
    await expect.poll(overflow).toBe(0);
    await search.clear();
    await expect(plate).toBeVisible();
    await expect.poll(overflow).toBeGreaterThan(0);
  });

  test('the Explorer finds specimens by API and browser history restores focus and selection', async ({
    page,
  }, testInfo) => {
    await page.goto('/?lang=en#controls-button', { waitUntil: 'domcontentloaded' });
    const mobile = testInfo.project.name === 'mobile';
    if (mobile) await page.getByRole('button', { name: 'Open Explorer' }).click();
    const explorer = page.locator('[data-playground-navigation]');
    const forms = explorer.getByRole('button', { name: 'Forms' });
    await forms.press('Enter');
    await expect(forms).toHaveAttribute('aria-expanded', 'true');
    await expect(explorer.locator('a[href="#forms-select"]')).toBeVisible();

    const search = explorer.getByRole('searchbox');
    await search.fill('no matching specimen');
    await expect(explorer.getByRole('status')).toContainText('No components or pages');
    await search.fill('UiSelect');
    const select = explorer.locator('a[href="#forms-select"]');
    await select.press('Enter');
    await expect(page).toHaveURL(/#forms-select$/);
    await expect(page.locator('#forms-select')).toBeFocused();

    if (mobile) await page.getByRole('button', { name: 'Open Inspector' }).click();
    const inspector = page.locator('#design-lab-inspector');
    await expect(inspector.getByText('UiSelect', { exact: true })).toBeVisible();
    if (mobile) await page.keyboard.press('Escape');
    await page.goBack();
    await expect(page).toHaveURL(/#controls-button$/);
    await expect(page.locator('#controls-button')).toBeFocused();
    await page.goForward();
    await expect(page).toHaveURL(/#forms-select$/);
    await expect(page.locator('#forms-select')).toBeFocused();
    if (mobile) await page.getByRole('button', { name: 'Open Explorer' }).click();
    await expect(select).toHaveAttribute('aria-current', 'location');
  });

  for (const width of [390, 1024, 1440, 1920]) {
    test(`the shell keeps its content inside the viewport at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/?lang=en#controls-button', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('[data-design-lab-region="specimen"]')).toBeVisible();
      const stage = page.locator('[data-design-lab-workspace]');
      expect(
        await stage.evaluate((element) => element.scrollWidth - element.clientWidth),
      ).toBeLessThanOrEqual(1);
      if (compactToolbar(page)) {
        await expect(page.locator('[data-playground-theme-control="cycle"]')).toBeVisible();
        await expect(page.locator('[data-playground-theme-control="segments"]')).toBeHidden();
      } else {
        await expect(page.locator('[data-playground-theme-control="segments"]')).toBeVisible();
        await expect(page.locator('[data-playground-theme-control="cycle"]')).toBeHidden();
      }
      if (!usesDrawers(page)) {
        const explorer = page.getByRole('complementary', { name: 'Explorer' });
        const inspector = page.getByRole('complementary', { name: 'Inspector' });
        await expect(explorer).toBeVisible();
        await expect(inspector).toBeVisible();
        const bounds = await stage.boundingBox();
        expect(bounds?.width).toBeGreaterThan((await explorer.boundingBox())?.width ?? Infinity);
        expect(bounds?.width).toBeGreaterThan((await inspector.boundingBox())?.width ?? Infinity);
        expect((await explorer.boundingBox())?.height).toBe(bounds?.height);
        expect((await inspector.boundingBox())?.height).toBe(bounds?.height);
      } else {
        await expect(page.getByRole('button', { name: 'Open Explorer' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Open Inspector' })).toBeVisible();
      }
      await expectNoPageOverflow(page);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);

      await page.goto('/?lang=en#dock-component', { waitUntil: 'domcontentloaded' });
      await expect(stage.getByRole('navigation', { name: 'Dock navigation' })).toBeVisible();
      expect(
        await stage.evaluate((element) => element.scrollWidth - element.clientWidth),
      ).toBeLessThanOrEqual(1);
      await expectNoPageOverflow(page);
    });
  }
});
