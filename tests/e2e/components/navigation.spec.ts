import { measureContrast } from '../../support/contrast';
import { expect, test } from '../../support/e2e';
import { chooseOption, showInspector } from '../../support/playground';

test.describe('navigation', () => {
  test('frame Dock keeps soft outer gradients and a dotted stage', async ({ page }) => {
    await page.goto('/frame?theme=dark&material=glass&lang=en#dock');

    const backdrop = page.locator('#dock-component .playground-material-backdrop');
    await expect(backdrop).toHaveCSS('background-size', 'auto');
    await expect(backdrop).toHaveCSS('background-repeat', 'no-repeat');

    const stages = backdrop.locator('[data-dock-preview]');
    await expect(stages).toHaveCount(2);
    for (const stage of await stages.all()) {
      await expect(stage).toHaveCSS('background-size', /^24px 24px,/);
      await expect(stage.locator('.ui-dock')).toBeVisible();
    }
  });

  test('dark Glass selections visibly brighten on hover and keep text readable', async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, 'Hover feedback requires a pointer that can hover.');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/frame?theme=dark&material=glass&lang=en#materials-core');
    const glass = '[data-core-material="glass"]';
    for (const [active, plate, section] of [
      [
        `${glass} [data-core-role="segmented"] [aria-checked="true"]`,
        `${glass} .ui-segmented-control__slider[data-ready="true"]`,
      ],
      [
        `${glass} [role="tab"][aria-selected="true"]`,
        `${glass} .ui-tabs__indicator[data-ready="true"]`,
      ],
      [
        '#data-display-pagination .ui-pagination__button--current',
        '#data-display-pagination .ui-pagination__indicator[data-ready="true"]',
        'data-display-pagination',
      ],
    ] as const) {
      if (section) {
        await page.goto(`/frame?theme=dark&material=glass&lang=en#${section}`);
      }
      await page.mouse.move(0, 0);
      await expect(page.locator(plate)).toBeVisible();
      const contrastTargets = [{ fill: plate }, { text: active, plate }];
      const [rest] = await page.evaluate(measureContrast, contrastTargets);
      await page.locator(active).hover();
      const [hover, label] = await page.evaluate(measureContrast, contrastTargets);
      expect(hover?.ratio ?? 0, active).toBeGreaterThanOrEqual((rest?.ratio ?? 0) + 0.15);
      expect(label?.ratio ?? 0, active).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('breadcrumb links navigate and update the current item', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/react-fixture?theme=light&lang=en');

    const breadcrumb = page.locator('[data-navigation="default"]');
    await expect(breadcrumb).toHaveAttribute('aria-label', 'Page path');
    await expect(breadcrumb.locator('li')).toHaveCount(3);
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('Current chapter');
    await expect(breadcrumb.locator('.ui-breadcrumb__separator[aria-hidden="true"]')).toHaveCount(
      2,
    );

    const home = breadcrumb.getByRole('link', { name: 'Home' });
    await home.focus();
    await home.press('Enter');
    await expect(page).toHaveURL(/#react-navigation-home$/);

    await page.locator('[data-breadcrumb-toggle]').click();
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('Home');
    await expect(breadcrumb.getByRole('link', { name: 'Home' })).toHaveCount(0);
    await expect(breadcrumb.getByRole('link', { name: 'Documentation' })).toHaveAttribute(
      'href',
      '#react-navigation-docs',
    );
    await expect(page.locator('[data-navigation="custom"] [aria-current="page"]')).toHaveText(
      'Home',
    );
    await expect(page.locator('[data-navigation="custom"] .ui-breadcrumb__separator')).toHaveText([
      '/',
      '›',
    ]);
    expect(errors).toEqual([]);
  });

  test('contents links glide to the target and preserve native anchor navigation', async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&material=solid&lang=en#navigation-toc');
    const stage = page.locator('#navigation-toc');
    const pane = stage.locator('[data-specimen-reading-pane]');
    const link = stage.locator('a[href="#spec-toc-validation"]');
    await expect(pane).toHaveCSS('scroll-behavior', 'smooth');
    expect(await pane.evaluate((element) => element.scrollTop)).toBe(0);
    const readPrematureSelection = await link.evaluateHandle((anchor) => {
      const scroller = document.querySelector('[data-specimen-reading-pane]');
      let selectedBeforeScroll = false;
      const observer = new MutationObserver(() => {
        selectedBeforeScroll ||=
          scroller?.scrollTop === 0 && anchor.getAttribute('aria-current') === 'location';
      });
      observer.observe(anchor, { attributeFilter: ['aria-current'] });
      return () => {
        observer.disconnect();
        return selectedBeforeScroll;
      };
    });
    if (hasTouch) await link.tap();
    else await link.click();
    await expect(page).toHaveURL(/#spec-toc-validation$/);
    await expect
      .poll(() =>
        pane.locator('#spec-toc-validation').evaluate((section) => {
          const scroller = section.parentElement;
          if (!scroller) throw new Error('The reading pane is missing');
          const paneTop = scroller.getBoundingClientRect().top + scroller.clientTop;
          const margin = Number.parseFloat(getComputedStyle(section).scrollMarginTop);
          return Math.abs(section.getBoundingClientRect().top - paneTop - margin);
        }),
      )
      .toBeLessThan(2);
    await link.evaluate((anchor) => {
      anchor.scrollIntoView({ block: 'start', behavior: 'instant' });
      const { promise, resolve } = Promise.withResolvers<number>();
      requestAnimationFrame(() => requestAnimationFrame(resolve));
      return promise;
    });
    await expect(link).toHaveAttribute('aria-current', 'location');
    expect(await readPrematureSelection.evaluate((read) => read())).toBe(false);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(pane).toHaveCSS('scroll-behavior', 'auto');
    await stage.locator('a[href="#spec-toc-overview"]').press('Enter');
    await expect(page).toHaveURL(/#spec-toc-overview$/);
    expect(await pane.evaluate((element) => element.scrollTop)).toBe(0);
    await page.goBack();
    await expect(page).toHaveURL(/#spec-toc-validation$/);
  });

  test('breadcrumb hover paints a large readable plate without moving the trail', async ({
    page,
  }, testInfo) => {
    await page.goto('/react-fixture?theme=light&lang=en');
    const breadcrumb = page.locator('[data-navigation="default"]');
    const link = breadcrumb.getByRole('link', { name: 'Documentation' });
    await link.scrollIntoViewIfNeeded();

    const trailBefore = await breadcrumb.boundingBox();
    const lineHeight = (await breadcrumb.locator('.ui-breadcrumb__current').boundingBox())?.height;
    const rest = await link.evaluate((node) => {
      const style = getComputedStyle(node);
      const plate = getComputedStyle(node, '::after');
      return {
        color: style.color,
        plateOpacity: plate.opacity,
        plateRadius: plate.borderTopLeftRadius,
        paddingBlock: Number.parseFloat(style.paddingTop),
        paddingInline: Number.parseFloat(style.paddingLeft),
        marginBlock: Number.parseFloat(style.marginTop),
        marginInline: Number.parseFloat(style.marginLeft),
        height: node.getBoundingClientRect().height,
        overflow: style.overflowX,
      };
    });

    // The plate covers the padded link box, which is taller than the breadcrumb's
    // single line, and the negative margins return the same space to the trail.
    // Horizontal clearance exceeds the block inset so the wash does not hug the
    // glyphs, while staying well below a button's horizontal padding.
    expect(rest.overflow).toBe('clip');
    expect(rest.paddingBlock).toBeGreaterThan(0);
    expect(rest.paddingInline).toBeGreaterThan(rest.paddingBlock);
    expect(rest.paddingInline).toBeLessThan(12);
    expect(rest.marginBlock).toBeCloseTo(-rest.paddingBlock, 1);
    expect(rest.marginInline).toBeCloseTo(-rest.paddingInline, 1);
    expect(rest.plateOpacity).toBe('0');
    expect(rest.plateRadius).not.toBe('0px');
    expect(rest.height).toBeGreaterThan((lineHeight ?? 0) + 1);

    if (!testInfo.project.use.hasTouch) {
      const readPlate = () =>
        link.evaluate((node) => {
          const plate = getComputedStyle(node, '::after');
          return {
            color: getComputedStyle(node).color,
            opacity: plate.opacity,
            background: plate.backgroundColor,
            image: plate.backgroundImage,
            transform: plate.transform,
          };
        });

      // Hovering the padding — outside the glyphs, clear of the rounded corner —
      // must still answer, which is the point of growing the hit box instead of
      // tinting the text line.
      await link.hover({ position: { x: 2, y: 12 } });
      // The wash and the label color both animate, so poll instead of
      // sampling the first frame.
      await expect.poll(async () => (await readPlate()).opacity).toBe('1');
      const hovered = await readPlate();
      expect(hovered.background).not.toBe('rgba(0, 0, 0, 0)');
      expect(hovered.color).not.toBe(rest.color);
      // Breadcrumb feedback must read the global quiet-control wash rather than
      // a second accent field, so it matches buttons and navigation items.
      const globalWash = await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.backgroundColor = 'var(--neoverse-control-ghost-hover-background)';
        document.body.append(probe);
        const value = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return value;
      });
      expect(hovered.background).toBe(globalWash);

      // Pressing deepens the plate instead of fading it and pulls it in.
      await page.mouse.down();
      await expect.poll(async () => (await readPlate()).image).toContain('gradient');
      await expect.poll(async () => (await readPlate()).transform).not.toBe('none');
      expect((await readPlate()).background).toBe(hovered.background);
      // Release before moving off the draggable link; dragging an anchor can
      // start the platform drag session rather than deliver a normal mouseup.
      await page.mouse.up();
      const pressed = await link.boundingBox();
      if (!pressed) throw new Error('The breadcrumb link must stay laid out');
      await page.mouse.move(Math.max(1, pressed.x - 12), pressed.y + pressed.height / 2);
      // Firefox keeps `:focus-visible` on a link pressed with the pointer, which
      // keeps the plate lit for a keyboard reason. Clear it so the exit below
      // measures the hover state the test is about.
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      });

      // Hover must not resize the link or shift the trail.
      const afterBox = await link.boundingBox();
      expect(afterBox?.height).toBeCloseTo(rest.height, 1);
      const trailAfter = await breadcrumb.boundingBox();
      expect(trailAfter?.width).toBeCloseTo(trailBefore?.width ?? 0, 1);
      expect(trailAfter?.height).toBeCloseTo(trailBefore?.height ?? 0, 1);

      await expect.poll(async () => (await readPlate()).opacity).toBe('0');
      await expect.poll(async () => (await readPlate()).color).toBe(rest.color);
    }
  });

  test('the Design Lab breadcrumb specimen keeps real anchors but stays on its route', async ({
    page,
  }) => {
    await page.goto('/?lang=en#controls-breadcrumb', { waitUntil: 'domcontentloaded' });
    const breadcrumb = page.locator('#controls-breadcrumb .ui-breadcrumb');
    const link = breadcrumb.getByRole('link', { name: 'Home' });

    await expect(link).toBeVisible();
    // Native anchor semantics stay: the specimen demonstrates the real markup.
    expect(await link.getAttribute('href')).toBe('#top');

    await link.click();
    await expect(page).toHaveURL(/#controls-breadcrumb$/);

    await link.focus();
    await link.press('Enter');
    await expect(page).toHaveURL(/#controls-breadcrumb$/);
  });

  test('dock keeps native links, trailing content and the compact composition', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/react-fixture?theme=light&lang=zh');

    const dock = page.locator('[data-react-adapter="UiDock"]');
    await expect(dock).toHaveAttribute('aria-label', '快捷导航');
    await expect(page.locator('[data-dock-section]')).toHaveJSProperty('tagName', 'SECTION');

    const home = dock.getByRole('link', { name: '首页' });
    await home.focus();
    await home.press('Enter');
    await expect(page).toHaveURL(/#react-navigation-home$/);

    const trailing = dock.locator('.ui-control-surface__group--trailing');
    await trailing.getByRole('button').click();
    await expect(trailing.getByRole('button')).toHaveText('计数 1');

    await page.locator('[data-dock-compact-toggle]').click();
    await expect(dock).toHaveClass(/ui-dock--compact/);

    await page.locator('[data-dock-trailing-toggle]').click();
    await expect(trailing).toHaveCount(0);
    await expect(dock.getByRole('link')).toHaveCount(2);

    await page.locator('[data-dock-trailing-toggle]').click();
    await expect(trailing.getByRole('button')).toHaveText('计数 1');
    expect(errors).toEqual([]);
  });

  test('a Dock segmented trailing tray adopts the segmented shape', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#dock', { waitUntil: 'domcontentloaded' });
    const tray = page
      .locator('[data-dock-specimen="standard"] .ui-control-surface__group--trailing')
      .first();
    const segmented = tray.locator('.ui-segmented-control');
    const option = segmented.locator('.ui-segmented-control__option').first();
    await expect(tray).toHaveCSS('border-top-left-radius', '9999px');
    await expect(segmented).toHaveCSS('border-top-left-radius', '9999px');
    await expect(option).toHaveCSS('border-top-left-radius', '9999px');
  });

  test('step flow marks exactly one current stage', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#data-display-step-flow');
    const flow = page.locator('#data-display-step-flow .ui-step-flow');

    await expect(flow).toBeVisible();
    await expect(flow.locator('[aria-current="step"]')).toHaveCount(1);
    await expect(flow.locator('.ui-step-flow__item--complete')).not.toHaveCount(0);
  });

  test('the current step and its panel keep their curved boundaries on a magnified dark stage', async ({
    page,
  }) => {
    await page.goto('/?theme=dark&material=glass&lang=en&fps=0#data-display-step-flow');
    const current = page.locator('#data-display-step-flow [aria-current="step"]');
    const marker = current.locator('.ui-step-flow__marker');
    const panel = current.locator('.ui-step-flow__content');
    await page.locator('[data-stage-zoom="range"]').getByRole('slider').fill('646');

    await expect(marker).toHaveCSS('outline-style', 'none');
    await expect(panel).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    const paintsInsetHairline = await page.evaluate(
      () =>
        matchMedia('(forced-colors: none)').matches &&
        !matchMedia('(prefers-reduced-transparency: reduce)').matches,
    );
    for (const surface of [marker, panel]) {
      await expect(surface).toHaveCSS('border-top-left-radius', '16px');
      if (paintsInsetHairline) {
        await expect(surface).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
        await expect(surface).toHaveCSS('box-shadow', /0px 0px 1px 1px inset/);
      } else {
        await expect(surface).toHaveCSS('border-top-width', '1px');
        await expect(surface).toHaveCSS('border-top-style', 'solid');
        await expect(surface).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
      }
    }
    const ring = await current.evaluate((element) => {
      const style = getComputedStyle(element, '::before');
      return { shadow: style.boxShadow, width: Number.parseFloat(style.inlineSize) };
    });
    expect(ring.shadow).toMatch(/0px 0px 1px 1px inset/);
    const markerWidth = await marker.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).inlineSize),
    );
    expect(ring.width).toBeGreaterThan(markerWidth);
  });

  test('dock navigation item reports the current page and keeps its links reachable', async ({
    page,
  }) => {
    await page.goto('/frame?theme=light&lang=en#dock');
    const dock = page.locator('#dock .ui-dock').first();
    const links = dock.getByRole('link');

    await expect(links.first()).toBeVisible();
    const active = dock.locator('[aria-current="page"]');
    await expect(active).toHaveCount(1);
    const href = await active.getAttribute('href');
    expect(href).toBeTruthy();
    await active.focus();
    await expect(active).toBeFocused();
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`holding the current navigation item gives distinct feedback in ${theme} without moving or losing selection`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/frame?theme=${theme}&lang=en#controls`);
      const currentSelector = '#controls [data-contract-state="default"] a[aria-current="page"]';
      const current = page.locator(currentSelector);
      await current.scrollIntoViewIfNeeded();
      const rest = await current.evaluate((node) => getComputedStyle(node).backgroundImage);
      const restBg = await current.evaluate((node) => getComputedStyle(node).backgroundColor);
      const expectReadableSelection = async () => {
        const [sample] = await page.evaluate(measureContrast, [currentSelector]);
        expect(sample?.ratio).toBeGreaterThanOrEqual(4.5);
      };
      if (theme === 'dark') {
        await expect(current).toHaveCSS('backdrop-filter', /blur\(/);
        await expect(current).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
        const [depth] = await page.evaluate(measureContrast, [{ fill: currentSelector }]);
        expect(depth?.ratio).toBeGreaterThanOrEqual(1.6);
        await current.locator('..').evaluate((backdrop) => {
          if (!(backdrop instanceof HTMLElement)) throw new Error('Missing navigation backdrop');
          backdrop.style.backgroundColor = 'white';
        });
        await expectReadableSelection();
      }
      await current.hover();
      const hover = await current.evaluate((node) => getComputedStyle(node).backgroundImage);
      const hoverBg = await current.evaluate((node) => getComputedStyle(node).backgroundColor);
      if (!testInfo.project.use.hasTouch) {
        if (theme === 'dark') expect(hover).toBe(rest);
        else expect(hover).not.toBe(rest);
        expect(hoverBg).not.toBe(restBg);
        if (theme === 'dark') await expectReadableSelection();
      }
      const shadow = await current.evaluate((node) => getComputedStyle(node).boxShadow);
      const bounds = await current.boundingBox();
      await page.mouse.down();
      try {
        if (theme === 'dark') await expect(current).toHaveCSS('background-image', rest);
        else await expect(current).not.toHaveCSS('background-image', hover);
        await expect(current).toHaveCSS('box-shadow', shadow);
        expect(await current.boundingBox()).toEqual(bounds);
        await expect(current).toHaveAttribute('aria-current', 'page');
        await expect(current).not.toHaveCSS('background-color', hoverBg);
        if (theme === 'dark') await expectReadableSelection();
      } finally {
        await page.mouse.up();
      }
      await expect(current).toHaveCSS('background-image', hover);
    });
  }
  test('a compact large navigation item scales its icon with the size token', async ({
    page,
  }, testInfo) => {
    await page.goto('/?theme=light&lang=en#controls-navigation-item', {
      waitUntil: 'domcontentloaded',
    });
    const item = page.locator('[data-design-lab-region="specimen"] .ui-navigation-item');
    const iconWidth = () =>
      item.evaluate((element) => {
        const svg = element.querySelector('svg');
        if (!(svg instanceof SVGElement)) throw new Error('The navigation icon is missing');
        return svg.getBoundingClientRect().width;
      });
    const itemHeight = () => item.evaluate((element) => element.getBoundingClientRect().height);
    expect(await iconWidth()).toBe(16);
    expect(await itemHeight()).toBe(32);

    const inspector = await showInspector(page, testInfo.project.name === 'mobile');
    await chooseOption(inspector, 'size', 'Small');
    await expect.poll(iconWidth).toBe(14);
    await expect.poll(itemHeight).toBe(28);
    await chooseOption(inspector, 'size', 'Large');
    await expect.poll(iconWidth).toBe(20);
    await inspector.getByRole('switch', { name: 'Compact' }).press('Space');
    await expect.poll(iconWidth).toBe(20);
    await expect.poll(itemHeight).toBe(40);
  });

  test('start and bottom navigation indicators follow the length of their own edge', async ({
    page,
  }, testInfo) => {
    // Read the settled geometry without a placement transition.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en#controls-navigation-item', {
      waitUntil: 'domcontentloaded',
    });
    const item = page.locator('[data-design-lab-region="specimen"] .ui-navigation-item');
    const indicator = item.locator('.ui-navigation-item__indicator');
    const length = (axis: 'width' | 'height') =>
      indicator.evaluate((element, axis) => {
        const item = element.closest('.ui-navigation-item');
        if (!item) throw new Error('Missing navigation item');
        return {
          marker: element.getBoundingClientRect()[axis],
          edge: item.getBoundingClientRect()[axis],
        };
      }, axis);
    const readAlignment = () =>
      indicator.evaluate((element) => {
        const marker = element.getBoundingClientRect();
        const item = element.closest('.ui-navigation-item')?.getBoundingClientRect();
        if (!item) throw new Error('Missing navigation item');
        return {
          fromCenterX: marker.left + marker.width / 2 - (item.left + item.width / 2),
          fromCenterY: marker.top + marker.height / 2 - (item.top + item.height / 2),
          fromBottom: item.bottom - marker.bottom,
          fromStart: marker.left - item.left,
        };
      });

    const bottom = await length('width');
    expect(bottom.marker / bottom.edge).toBeCloseTo(0.33, 2);
    const bottomAlignment = await readAlignment();
    expect(Math.abs(bottomAlignment.fromCenterX)).toBeLessThan(0.5);
    expect(bottomAlignment.fromBottom).toBeGreaterThanOrEqual(0);
    expect(bottomAlignment.fromBottom).toBeLessThan(2);
    const inspector = await showInspector(page, testInfo.project.name === 'mobile');
    await chooseOption(inspector, 'indicatorPlacement', 'Start');
    await expect(item).toHaveClass(/ui-navigation-item--indicator-start/);
    const start = await length('height');
    expect(start.marker / start.edge).toBeCloseTo(0.56, 2);
    const startAlignment = await readAlignment();
    expect(Math.abs(startAlignment.fromCenterY)).toBeLessThan(0.5);
    expect(startAlignment.fromStart).toBeGreaterThanOrEqual(0);
    expect(startAlignment.fromStart).toBeLessThan(2);

    await inspector.getByRole('switch', { name: 'Compact' }).press('Space');
    await chooseOption(inspector, 'indicatorPlacement', 'Bottom');
    const compactBottom = await length('width');
    await chooseOption(inspector, 'indicatorPlacement', 'Start');
    const compactStart = await length('height');
    expect(compactBottom.marker / compactBottom.edge).toBeCloseTo(0.3, 2);
    expect(compactStart.marker / compactStart.edge).toBeCloseTo(0.56, 2);
    await chooseOption(inspector, 'size', 'Large');
    expect((await length('height')).marker).toBeGreaterThan(compactStart.marker);
  });

  test('the navigation indicator travels when the Inspector changes placement', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en#controls-navigation-item', {
      waitUntil: 'domcontentloaded',
    });
    const indicator = page.locator(
      '[data-design-lab-region="specimen"] .ui-navigation-item__indicator',
    );
    const transition = await indicator.evaluate((element) => {
      const style = getComputedStyle(element);
      return { property: style.transitionProperty, duration: style.transitionDuration };
    });
    expect(transition.property).toContain('top');
    expect(transition.property).toContain('left');
    expect(transition.property).toContain('transform');
    expect(transition.duration.split(',')[0]?.trim()).toBe('0.24s');
  });

  test('the sidebar selection responds to hover and moves between active items', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en#navigation-sidebar', {
      waitUntil: 'domcontentloaded',
    });
    const workspace = page.locator('#navigation-sidebar');
    const sidebar = workspace.locator('.ui-sidebar');
    const indicator = sidebar.locator('.ui-navigation-selection');
    const alignment = () =>
      sidebar.evaluate((root) => {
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
    const motion = await indicator.evaluate((element) => ({
      duration: getComputedStyle(element).transitionDuration,
      offset: element.style.getPropertyValue('--neoverse-selection-block-offset'),
    }));
    expect(motion.duration).not.toBe('0s');
    expect(motion.offset).not.toBe('');
    await expect.poll(alignment).toBeLessThanOrEqual(1);
    const overview = sidebar.getByRole('link', { name: 'Overview', exact: true });
    if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) {
      await page.mouse.move(0, 0);
      const rest = await indicator.evaluate((element) => getComputedStyle(element).backgroundColor);
      await overview.hover();
      await expect(indicator).not.toHaveCSS('background-color', rest);
      await expect.poll(alignment).toBeLessThanOrEqual(1);
      await page.mouse.move(0, 0);
      await expect(indicator).toHaveCSS('background-color', rest);
    }
    const iconInset = await overview.evaluate((link) => {
      const icon = link.querySelector('svg');
      if (!icon) throw new Error('Missing navigation icon');
      return icon.getBoundingClientRect().left - link.getBoundingClientRect().left;
    });
    expect(iconInset).toBeLessThan(24);

    await sidebar.getByRole('link', { name: 'Projects', exact: true }).click();
    await expect(sidebar.locator('.ui-navigation-item--active')).toContainText('Projects');
    await expect(workspace.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
    await expect
      .poll(() =>
        indicator.evaluate((element) =>
          element.style.getPropertyValue('--neoverse-selection-block-offset'),
        ),
      )
      .not.toBe(motion.offset);
    await expect.poll(alignment).toBeLessThanOrEqual(1);

    await sidebar.getByRole('button', { name: 'Collapse sidebar' }).press('Enter');
    const toggle = sidebar.getByRole('button', { name: 'Expand sidebar' });
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(sidebar.getByRole('link', { name: 'Projects', exact: true })).toBeVisible();
    await expect.poll(alignment).toBeLessThanOrEqual(1);
    await toggle.press('Enter');
    await expect(toggle).toHaveCount(0);
    await expect(sidebar.getByRole('button', { name: 'Collapse sidebar' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  test('the Explorer shows hover feedback without changing the current destination', async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=dark&material=glass&lang=en#controls-button');
    const toggle = page.locator('button[aria-controls="design-lab-navigation"]');
    if (hasTouch) await toggle.tap();
    const explorer = page.locator('.playground-explorer');
    const plate = explorer.locator('.ui-navigation-selection[data-ready="true"]');
    const active = explorer.locator('a[href="#controls-button"]');
    const inactive = explorer.locator('a[href="#controls-icon-button"]');
    await expect(plate).toHaveCSS('background-image', 'none');
    await expect(plate).toHaveCSS('backdrop-filter', 'none');
    if (hasTouch) {
      await inactive.tap();
      await expect(page).toHaveURL(/#controls-icon-button$/);
      await toggle.tap();
      await expect(plate).toHaveCSS('background-image', 'none');
      return;
    }
    const ink = await active.evaluate((element) => getComputedStyle(element).color);
    await active.hover();
    await expect(plate).toHaveCSS('background-image', /linear-gradient/);
    await expect(active).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(active).toHaveCSS('color', ink);
    await inactive.hover();
    await expect(plate).toHaveCSS('background-image', 'none');
    await expect(inactive).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(active).toHaveAttribute('aria-current', 'location');
    await expect(page).toHaveURL(/#controls-button$/);
  });

  test('the Explorer sidebar selection plate follows route changes', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'The Explorer is a drawer on touch layouts.');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en#controls-button');
    const explorer = page.locator('.playground-explorer');
    const indicator = explorer.locator('.ui-navigation-selection');
    const alignment = () =>
      explorer.evaluate((root) => {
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

    await explorer.getByRole('link', { name: 'IconButton', exact: true }).click();
    await expect(page).toHaveURL(/#controls-icon-button$/);
    await expect(explorer.locator('.ui-navigation-item--active')).toContainText('IconButton');
    await expect
      .poll(() =>
        indicator.evaluate((element) =>
          element.style.getPropertyValue('--neoverse-selection-block-offset'),
        ),
      )
      .not.toBe(initial);
    await expect.poll(alignment).toBeLessThanOrEqual(1);

    await explorer.getByRole('button', { name: 'Forms', exact: true }).click();
    const input = explorer.getByRole('link', { name: 'Text input', exact: true });
    await expect(input).toBeVisible();
    const beforeCrossing = await indicator.evaluate((element) =>
      element.style.getPropertyValue('--neoverse-selection-block-offset'),
    );
    await input.click();
    await expect
      .poll(() =>
        explorer.evaluate((root) =>
          root.querySelector('.ui-navigation-item--active')?.textContent?.includes('Text input'),
        ),
      )
      .toBe(true);
    await expect
      .poll(() =>
        indicator.evaluate((element) =>
          element.style.getPropertyValue('--neoverse-selection-block-offset'),
        ),
      )
      .not.toBe(beforeCrossing);
    const crossing = await indicator.evaluate(
      (element) =>
        element.getAnimations().filter((animation) => animation.playState === 'running').length,
    );
    expect(crossing).toBe(0);
    await expect.poll(alignment).toBeLessThanOrEqual(1);
  });
});
