import { expect, test } from '@playwright/test';
import { canHover, expectNoPageOverflow } from '../../support/e2e';
import { expectGlassRim, observeGlassRims } from '../../support/material';
import { chooseOption, showInspector } from '../../support/playground';

test('Divider captions glide left and right as alignment changes', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&material=solid&lang=en#content-divider');
  const divider = page.locator('[data-specimen-divider]');
  const inspector = await showInspector(page, testInfo.project.name === 'mobile');
  await divider.evaluate((element) =>
    element.style.setProperty('--neoverse-motion-spatial-duration', '1s'),
  );
  for (const [side, direction] of [
    ['Start', -1],
    ['End', 1],
  ] as const) {
    await chooseOption(inspector, 'align', side);
    const [from, middle, to] = await divider.evaluate(async (element) => {
      const tracks = element
        .getAnimations({ subtree: true })
        .filter(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition && animation.transitionProperty === 'flex-grow',
        );
      if (tracks.length === 0) throw new Error('Divider alignment did not move');
      for (const track of tracks) track.pause();
      await Promise.all(tracks.map((track) => track.ready));
      const caption = document.createRange();
      caption.selectNodeContents(element);
      function positionAt(progress: number): number {
        for (const track of tracks) {
          track.currentTime = Number(track.effect?.getTiming().duration) * progress;
        }
        return caption.getBoundingClientRect().left - element.getBoundingClientRect().left;
      }
      const samples = [positionAt(0), positionAt(0.25), positionAt(1)] as const;
      for (const track of tracks) track.finish();
      return samples;
    });
    expect(direction * (middle - from)).toBeGreaterThan(1);
    expect(direction * (to - middle)).toBeGreaterThan(1);
    if (side === 'Start') {
      await chooseOption(inspector, 'align', 'Center');
      await divider.evaluate(async (element) => {
        await Promise.all(element.getAnimations({ subtree: true }).map(({ finished }) => finished));
      });
    }
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await chooseOption(inspector, 'align', 'Center');
  expect(
    await divider.evaluate((node) =>
      ['::before', '::after'].map((pseudo) => getComputedStyle(node, pseudo).flexGrow),
    ),
  ).toEqual(['1', '1']);
});

test('an Inspector appearance change fades the preview and leaves the Inspector operable', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&material=solid&lang=en#status-feedback-badge');
  const badge = page.locator('#status-feedback-badge .ui-badge');
  await expect(badge).toHaveText('Neutral');
  const inspector = await showInspector(page, testInfo.project.name === 'mobile');
  const fading = page.waitForFunction(() =>
    document.getAnimations().some((animation) => {
      const effect = animation.effect;
      return (
        effect instanceof KeyframeEffect &&
        !(animation instanceof CSSAnimation) &&
        effect.target?.hasAttribute('data-specimen-variant-region') &&
        effect.getKeyframes().some(({ opacity }) => Number(opacity) === 0)
      );
    }),
  );
  await chooseOption(inspector, 'variant', 'Danger');
  await (await fading).dispose();
  await expect(badge).toHaveText('Danger');
  await inspector.getByRole('button', { name: 'Reset specimen' }).press('Enter');
  await expect(badge).toHaveText('Neutral');
});

test.describe('playground stage', () => {
  test('the overview shows only the install command and keeps the package manager', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?lang=zh&theme=dark');
    const main = page.getByRole('main');
    await expect(
      page.locator('.playground-shell, [data-playground-navigation], [data-playground-startup]'),
    ).toHaveCount(0);
    const intro = main.getByRole('heading', { level: 1 });
    const setup = main.getByRole('region');
    await expect(intro).toBeInViewport();
    await expect(setup).toBeInViewport();
    const title = await intro.boundingBox();
    const guide = await setup.boundingBox();
    await expect(main.locator('pre')).toHaveCount(1);
    const command = setup.locator('pre');
    await expect(command).toBeInViewport({ ratio: 1 });
    await expect(setup.getByRole('tablist')).toHaveCount(1);
    if (!title || !guide) throw new Error('Missing home content');
    const samples = main.locator('[inert]').filter({ has: page.locator('[role="progressbar"]') });
    await expect(samples).toBeVisible();
    const wall = await samples.boundingBox();
    if (!wall) throw new Error('Missing component samples');
    expect(wall.y).toBeGreaterThanOrEqual(guide.y + guide.height);
    if (page.viewportSize()?.width === 390) {
      expect(guide.y).toBeGreaterThan(title.y + title.height);
    } else {
      expect(guide.x).toBeGreaterThanOrEqual(title.x + title.width);
    }
    const block = setup.locator('figure');
    for (const surface of [block, samples.locator('[role="progressbar"]').first()]) {
      expect(
        await surface.evaluate((node) =>
          node.closest('[data-neoverse-material]')?.getAttribute('data-neoverse-material'),
        ),
      ).toBe('glass');
    }
    const offsets = await block.locator('figcaption').evaluate((header) => {
      const tabs = header.querySelector('[role="tablist"]');
      const copy = header.querySelector('button:not([role="tab"])');
      if (!tabs || !copy) throw new Error('Missing code controls');
      const rect = header.getBoundingClientRect();
      const style = getComputedStyle(header);
      return [
        tabs.getBoundingClientRect().left - rect.left - parseFloat(style.paddingLeft),
        rect.right - copy.getBoundingClientRect().right - parseFloat(style.paddingRight),
      ];
    });
    for (const offset of offsets) expect(Math.abs(offset)).toBeLessThanOrEqual(1);
    await main.getByRole('tab', { name: 'pnpm' }).click();
    for (const adapter of ['react', 'vue']) {
      await main.getByRole('radio', { name: new RegExp(adapter, 'i') }).click();
      await expect(command).toHaveText(`pnpm add @neoverse-ui/${adapter}`);
      for (const manager of ['npm', 'yarn', 'bun', 'pnpm']) {
        await main.getByRole('tab', { name: manager, exact: true }).click();
        const verb = manager === 'npm' ? 'install' : 'add';
        await expect(command).toHaveText(`${manager} ${verb} @neoverse-ui/${adapter}`);
        await expect(command.locator('[data-token="function"]')).toHaveText(manager);
      }
      expect(
        await main.evaluate((node) => node.scrollWidth - node.clientWidth),
      ).toBeLessThanOrEqual(1);
    }
  });

  test('the installation panel casts an unclipped shadow on the light canvas', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light');
    const plate = page.getByRole('main').getByRole('region').locator('[data-surface]:has(figure)');
    await expect(plate).toHaveCSS('overflow', 'visible');
    const shadow = await plate.evaluate((node) => getComputedStyle(node, '::after').boxShadow);
    expect(shadow).not.toBe('none');
  });

  test('the installation panel and fading samples keep their glass rims attached while scrolling', async ({
    page,
  }) => {
    await page.setViewportSize({ width: page.viewportSize()?.width ?? 1280, height: 640 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const aligned = await observeGlassRims(page);
    await page.goto('/?theme=dark&material=glass');
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    const canvas = page.locator('[data-neoverse-glass-renderer-canvas]');
    await expect(canvas).toHaveCount(1);
    const setup = page.getByRole('main').getByRole('region');
    const plate = setup.locator('[data-surface]:has(figure)');
    await expect(plate).toBeVisible();
    await expect.poll(() => plate.evaluate(aligned)).toBe(true);
    expect(await plate.evaluate(aligned, 96)).toBe(true);
    const samples = page
      .locator('main [inert]')
      .filter({ has: page.locator('[role="progressbar"]') });
    const card = samples
      .locator('.ui-card')
      .filter({ has: page.locator('[role="progressbar"]') })
      .first();
    expect(await plate.evaluate(aligned)).toBe(true);
    await expect(plate).toHaveCSS('backdrop-filter', /blur\(/);
    const command = setup.locator('figure');
    await expect(command).toHaveCSS('backdrop-filter', 'none');
    await expect(command).toHaveCSS('box-shadow', 'none');
    for (const layer of [command, command.locator('figcaption')]) {
      await expect(layer).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    }
    await samples.scrollIntoViewIfNeeded();
    await expect(card).toBeInViewport();
    const scene = page
      .locator('main div')
      .filter({ has: page.locator('canvas[data-neoverse-glass-projection]') })
      .filter({ has: page.locator('[inert] [role="progressbar"]') });
    await expect(scene).toHaveCSS('mask-image', /linear-gradient/);
    // A jump can bring a previously culled surface into the drawing plane.
    await expect.poll(() => card.evaluate(aligned)).toBe(true);
    await expect(card).toHaveCSS('backdrop-filter', /blur\(/);
    expect(await card.evaluate(aligned, -32)).toBe(true);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect.poll(() => plate.evaluate(aligned)).toBe(true);
  });

  test('the overview compares materials on the same target and opens the Surface editor', async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/playground?theme=dark&lang=zh&material=glass');
    const mobile = testInfo.project.name === 'mobile';
    const sample = page.locator('[data-overview-hero] .playground-overview-hero__sample');
    const target = page.locator('[data-overview-hero] [data-neoverse-layout-handoff="hero-stage"]');
    await expect(sample).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    await expect(target).toHaveCSS('background-image', /url\(/);
    const original = await sample.boundingBox();
    const picker = page.locator('[data-playground-material-control]:visible');
    for (const [index, preset, blur] of [
      [1, 'solid', 'none'],
      [2, 'frosted', /blur\(30px\)/],
      [0, 'glass-subtle', /blur\(12px\)/],
    ] as const) {
      await (mobile ? picker : picker.getByRole('radio').nth(index)).click();
      await expect(sample).toHaveAttribute('data-surface', preset);
      await expect(sample).toHaveCSS('backdrop-filter', blur);
      expect(await sample.boundingBox()).toEqual(original);
    }
    await expectNoPageOverflow(page);
    await page.locator('[data-overview-link="materials-surface"]').click();
    await expect(page.locator('#materials-surface')).toBeVisible();
    const inspector = await showInspector(page, mobile);
    await expect(inspector.locator('[data-specimen-control]').first()).toBeVisible();
  });

  test('a reload paints the saved glass tier before the workspace loads', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/playground?lang=zh&material=glass');
    const inspector = await showInspector(page, true);
    await inspector.locator('[data-overview-tier]').getByRole('radio').last().click();
    await page.keyboard.press('Escape');
    const sample = page.locator('.playground-overview-hero__sample');
    await expect(sample).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    const entry = Promise.withResolvers<void>();
    await page.route(/\/(?:assets\/playground\.js|src\/main\.ts)(?:\?.*)?$/, async (route) => {
      await entry.promise;
      await route.continue();
    });
    try {
      await page.reload({ waitUntil: 'commit' });
      await expect(page.locator('[data-playground-startup]')).toBeVisible();
      await expect(sample).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    } finally {
      entry.resolve();
    }
    await expect(page.locator('[data-overview-hero]')).toBeVisible();
    await expect(sample).toHaveCSS('backdrop-filter', /blur\(18px\)/);
  });

  test('demo actions navigate to their real destinations', async ({ page }) => {
    await page.goto('/playground?lang=en#composition-reading', { waitUntil: 'domcontentloaded' });
    const action = page.locator('[data-reading-surface-link]');
    await expect(action).toHaveAttribute('href', '#materials-surface');
    await action.click();
    await expect(page).toHaveURL(/#materials-surface$/);
    await expect(page.locator('#materials-surface')).toBeVisible();

    await page.goto('/react-fixture?lang=en', { waitUntil: 'domcontentloaded' });
    const reactAction = page.locator('[data-react-adapter="UiAction"]');
    await expect(reactAction).toHaveAttribute('href', '#react-runtime-fixture');
    await reactAction.click();
    await expect(page).toHaveURL(/\/react-fixture\?lang=en$/);
    expect(await page.locator('a[href^="https://github.com/"]').count()).toBe(0);
  });

  test('the focused stage remains a plain canvas in both themes', async ({ page }) => {
    for (const theme of ['light', 'dark'] as const) {
      await page.goto(`/?theme=${theme}&lang=en#forms-textarea`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.locator('#forms-textarea')).toBeVisible();
      const workspace = page.locator('[data-design-lab-workspace]');
      expect(await workspace.evaluate((element) => getComputedStyle(element).backgroundImage)).toBe(
        'none',
      );
      expect(
        await page
          .locator('#app .playground-shell')
          .evaluate((element) => getComputedStyle(element).backgroundImage),
      ).toBe('none');
      await expect(
        workspace.locator('.playground-material-backdrop, [data-qa-matrix]'),
      ).toHaveCount(0);
      await expect(workspace.locator('.ui-textarea')).toHaveCount(1);
      await expect(workspace.locator('.ui-input, .ui-select')).toHaveCount(0);
    }
  });

  test('the dark stage background picker stays distinct while retaining its glass blur', async ({
    page,
  }) => {
    await page.goto('/?theme=dark&material=glass&lang=en&fps=0#controls-button');
    const control = page.getByRole('radiogroup', { name: 'Stage background' });
    await expect(control).toBeVisible();
    await expect(control).toHaveCSS('background-image', /^linear-gradient\(/);
    await expect(control).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  });

  test('the stage background switcher repaints the workspace and survives a reload', async ({
    page,
  }) => {
    await page.goto('/?theme=light&lang=en#forms-textarea', { waitUntil: 'domcontentloaded' });
    const workspace = page.locator('[data-design-lab-workspace]');
    const control = page.getByRole('radiogroup', { name: 'Stage background' });
    await expect(control).toBeVisible();
    await expect(workspace).toHaveAttribute('data-stage-background', 'canvas');
    expect(await workspace.evaluate((element) => getComputedStyle(element).backgroundImage)).toBe(
      'none',
    );

    await control.getByRole('radio', { name: 'Gradient' }).click();
    await expect(workspace).toHaveAttribute('data-stage-background', 'gradient');
    expect(
      await workspace.evaluate((element) => getComputedStyle(element).backgroundImage),
    ).toContain('radial-gradient');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(workspace).toHaveAttribute('data-stage-background', 'gradient');
    await expect(control.getByRole('radio', { name: 'Gradient' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    await control.getByRole('radio', { name: 'Solid' }).click();
    await expect(workspace).toHaveAttribute('data-stage-background', 'canvas');
  });

  test('the docs skeleton keeps the saved optical background before mount', async ({ page }) => {
    await page.goto('/?lang=en&fps=0#foundation-prose');
    const workspace = page.locator('[data-design-lab-workspace]');
    await page.getByRole('radio', { name: 'Optical' }).click();
    await expect(workspace).toHaveAttribute('data-stage-background', 'optical');
    const background = await workspace.evaluate((node) => getComputedStyle(node).backgroundImage);
    expect(background).not.toBe('none');
    await page.route(/\/(?:assets\/playground\.js|src\/main\.ts)(?:\?.*)?$/, (route) =>
      route.abort(),
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
    const startup = page.locator('[data-playground-startup] .playground-shell__workspace');
    await expect(startup).toHaveCSS('background-image', background);
  });

  test('the stage move handle moves the specimen and Home recenters it', async ({ page }) => {
    // The entrance animation offsets the content for its first frames; reduced
    // motion keeps the measured centre stable for the recenter assertion.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en#controls-button', { waitUntil: 'domcontentloaded' });
    const movable = page.locator('.playground-stage__specimen-content > *');
    const grip = page.locator('[data-stage-move-handle]');
    await expect(grip).toBeVisible();
    const before = await movable.boundingBox();
    const handle = await grip.boundingBox();
    if (before === null || handle === null) throw new Error('Missing stage geometry');

    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
    await page.mouse.down();
    await page.mouse.move(handle.x + handle.width / 2 + 48, handle.y + handle.height / 2 + 36, {
      steps: 6,
    });
    await page.mouse.up();

    const moved = await movable.boundingBox();
    expect(moved?.x ?? 0).toBeGreaterThan(before.x + 24);
    expect(moved?.y ?? 0).toBeGreaterThan(before.y + 16);

    await grip.focus();
    await page.keyboard.press('Home');
    await expect
      .poll(async () => {
        const box = await movable.boundingBox();
        if (box === null) return Number.POSITIVE_INFINITY;
        return Math.max(Math.abs(box.x - before.x), Math.abs(box.y - before.y));
      })
      .toBeLessThan(2);
  });

  test('preview zoom resizes the live specimen without scaling the stage controls', async ({
    page,
  }, testInfo) => {
    const touch = testInfo.project.use.hasTouch === true;
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en&fps=0#controls-button', {
      waitUntil: 'domcontentloaded',
    });
    const specimen = page.locator('#controls-button');
    const button = specimen.getByRole('button');
    const zoomIn = page.locator('[data-stage-zoom="in"]');
    const zoomOut = page.locator('[data-stage-zoom="out"]');
    const range = page.getByRole('slider', { name: 'Preview zoom', exact: true });
    const reset = page.locator('[data-stage-zoom="reset"]');
    await expect(reset).toHaveText('100%');
    await expect(range).toHaveAttribute('aria-valuetext', '100%');
    const original = await button.boundingBox();
    const control = await zoomIn.boundingBox();
    if (!original || !control) throw new Error('Missing preview geometry');

    // The track is logarithmic: 500 is 100%, 613 is about 137%.
    await range.fill('613');
    await expect(reset).toHaveText('137%');
    await expect(range).toHaveAttribute('aria-valuetext', '137%');
    const enlarged = await button.boundingBox();
    expect((enlarged?.width ?? 0) / original.width).toBeCloseTo(1.37, 1);
    expect((await zoomIn.boundingBox())?.width).toBe(control.width);
    await button.click();
    await expect(specimen.locator('output')).toHaveText('Activations: 1');

    await reset.press('Enter');
    await expect(reset).toHaveText('100%');
    const restored = await button.boundingBox();
    expect(Math.abs((restored?.width ?? 0) - original.width)).toBeLessThan(1);
    await zoomOut.click();
    await expect(reset).toHaveText('91%');
    const shrunk = await button.boundingBox();
    expect((shrunk?.width ?? 0) / original.width).toBeCloseTo(0.91, 1);
    await expect(specimen.locator('output')).toHaveText('Activations: 1');

    if (touch) {
      const track = await range.boundingBox();
      if (!track) throw new Error('Missing zoom track geometry');
      await range.tap({ position: { x: track.width * 0.75, y: track.height / 2 } });
      await expect(range).toHaveAttribute('aria-valuetext', /^[12]\d\d%$/);
      await expect(reset).toHaveText((await range.getAttribute('aria-valuetext')) ?? '');
    }
  });

  test('magnified action controls keep their hover feedback on the same outline', async ({
    page,
  }) => {
    test.skip(!(await canHover(page)), 'Hover requires a hover-capable pointer.');
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const [id, role] of [
      ['controls-action', 'link'],
      ['controls-icon-button', 'button'],
      ['controls-button', 'button'],
    ] as const) {
      await page.goto(`/?theme=light&lang=zh&fps=0#${id}`, { waitUntil: 'domcontentloaded' });
      await page.mouse.move(0, 0);
      const control = page.locator(`#${id}[data-design-lab-region="specimen"]`).getByRole(role);
      await expect(control).toBeVisible();
      const original = await control.boundingBox();
      await page.locator('[data-stage-zoom="range"]').getByRole('slider').fill('900');
      const magnified = await control.boundingBox();
      if (!original || !magnified) throw new Error(`Missing ${id} geometry`);
      expect(magnified.width / original.width).toBeGreaterThan(3);
      await expect(control).toHaveCSS('background-clip', 'border-box');
      const rest = await control.evaluate((element) => getComputedStyle(element).backgroundImage);
      await control.hover();
      await expect(control).not.toHaveCSS('background-image', rest);
      await expect(control).toHaveCSS('background-clip', 'border-box');
      expect(await control.boundingBox()).toEqual(magnified);
      await page.mouse.move(0, 0);
      await expect(control).toHaveCSS('background-image', rest);
    }
  });

  test('ctrl and wheel zooms continuously around the pointer inside the preview', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en&fps=0#controls-button', {
      waitUntil: 'domcontentloaded',
    });
    const content = page.locator('#controls-button .playground-stage__specimen-content');
    const reset = page.locator('[data-stage-zoom="reset"]');
    const stage = await content.boundingBox();
    if (!stage) throw new Error('Missing preview geometry');
    await expect(reset).toHaveText('100%');

    await page.mouse.move(stage.x + stage.width * 0.7, stage.y + stage.height / 2);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -120);
    await page.mouse.wheel(0, -120);
    await page.keyboard.up('Control');
    await expect(reset).not.toHaveText('100%');
    const zoomed = Number.parseInt((await reset.textContent()) ?? '100', 10);
    expect(zoomed).toBeGreaterThan(120);
    expect(zoomed).toBeLessThan(200);
    await expectNoPageOverflow(page);
  });

  test('a magnified preview stays under the stage chrome and specimen heading', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en&fps=0#composition-project-card', {
      waitUntil: 'domcontentloaded',
    });
    await page.locator('[data-stage-zoom="range"]').getByRole('slider').fill('900');
    const topmost = await page.evaluate(() => {
      const owner = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const box = element.getBoundingClientRect();
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return hit !== null && hit.closest(selector) !== null;
      };
      return {
        zoom: owner('.playground-stage__zoom'),
        background: owner('[data-stage-background]'),
        heading: owner('.playground-stage__heading'),
      };
    });
    expect(topmost).toEqual({ zoom: true, background: true, heading: true });
  });

  test('a magnified preview pans freely and keeps its shadow unclipped', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?theme=light&lang=en&fps=0#status-feedback-skeleton', {
      waitUntil: 'domcontentloaded',
    });
    const content = page.locator('#status-feedback-skeleton .playground-stage__specimen-content');
    const root = content.locator(':scope > *');
    const skeleton = page.locator('#status-feedback-skeleton .ui-skeleton').first();
    const original = await skeleton.boundingBox();
    if (!original) throw new Error('Missing preview geometry');
    // The track is logarithmic: 750 is 200%.
    await page.locator('[data-stage-zoom="range"]').getByRole('slider').fill('750');
    const stage = await content.boundingBox();
    const before = await root.boundingBox();
    if (!stage || !before) throw new Error('Missing preview geometry');
    expect(await content.evaluate((element) => getComputedStyle(element).overflow)).toBe('visible');
    const enlarged = await skeleton.boundingBox();
    expect((enlarged?.height ?? 0) / original.height).toBeCloseTo(2, 1);
    await expectNoPageOverflow(page);

    const grip = page.locator('[data-stage-move-handle]');
    for (let step = 0; step < 12; step++) await grip.press('Shift+ArrowRight');
    const panned = await root.boundingBox();
    expect((panned?.x ?? 0) - before.x).toBeGreaterThan(100);
    await expectNoPageOverflow(page);

    // The preview covers most of the stage once magnified, so dragging its own
    // surface must pan it; only a real control keeps its own press.
    const center = { x: stage.x + stage.width / 2, y: stage.y + stage.height / 2 };
    await page.mouse.move(center.x, center.y);
    await page.mouse.down();
    await page.mouse.move(center.x - 120, center.y, { steps: 8 });
    await page.mouse.up();
    const dragged = await root.boundingBox();
    expect(dragged?.x ?? 0).toBeLessThan((panned?.x ?? 0) - 60);
  });
});

test('the Slider fill stays aligned with native pointer and keyboard values', async ({
  page,
}, testInfo) => {
  await page.goto('/?theme=light&lang=en&material=glass#forms-slider');
  const specimen = page.locator('#forms-slider');
  const input = specimen.getByRole('slider');
  const box = await input.boundingBox();
  if (box === null) throw new Error('Missing Slider input geometry');
  const point = { x: box.width * 0.72, y: box.height / 2 };
  if (testInfo.project.use.hasTouch) await input.tap({ position: point });
  else await input.click({ position: point });
  expect(Number(await input.inputValue())).toBeGreaterThan(60);
  await input.press('ArrowLeft');

  const geometry = await input.evaluate((element: HTMLInputElement) => {
    const rail = element.parentElement?.querySelector('.ui-slider__rail');
    const fill = rail?.firstElementChild;
    if (!rail || !fill) throw new Error('Missing Slider paint');
    return {
      fillRatio: fill.getBoundingClientRect().width / rail.getBoundingClientRect().width,
      valueRatio:
        (element.valueAsNumber - Number(element.min)) / (Number(element.max) - Number(element.min)),
    };
  });
  expect(geometry.fillRatio).toBeCloseTo(geometry.valueRatio, 2);
});

test('Slider matches the selected segment and keeps Progress geometry across themes and materials', async ({
  page,
}) => {
  for (const theme of ['light', 'dark'] as const) {
    for (const material of ['solid', 'frosted', 'glass'] as const) {
      const query = '?theme=' + theme + '&lang=en&material=' + material;
      await page.goto('/' + query + '#forms-slider');
      const slider = page.locator('#forms-slider .ui-slider');
      const rail = slider.locator('.ui-slider__rail');
      const input = slider.getByRole('slider');
      const tick = slider.locator('.ui-slider__tick').first();
      await expect(rail).toBeVisible();
      const geometry = await rail.evaluate((element) => {
        const track = getComputedStyle(element, '::before');
        const bar = element.querySelector('.ui-slider__fill');
        if (!bar) throw new Error('Missing Slider fill');
        const fill = getComputedStyle(bar);
        return {
          height: getComputedStyle(element).height,
          background: track.backgroundColor,
          shadow: track.boxShadow,
          filter: track.backdropFilter,
          rim: getComputedStyle(element, '::after').maskComposite,
          fill: fill.backgroundColor,
          sheen: fill.backgroundImage,
        };
      });
      const segmented = page.locator('#app .playground-stage__chrome .ui-segmented-control');
      const plate = segmented.locator('.ui-segmented-control__slider');
      await expect(plate).toHaveCSS('background-color', geometry.fill);
      await expect(plate).toHaveCSS('background-image', geometry.sheen);
      expect(geometry.background).not.toBe(geometry.fill);
      expect(Number.parseFloat(geometry.height)).toBeGreaterThan(6);
      if (material === 'glass') {
        await expect(segmented).toHaveCSS('background-color', geometry.background);
        expect(geometry.shadow).toBe('none');
        expect(geometry.filter).toContain('blur(12px)');
        await expectGlassRim(rail);
      } else {
        expect(geometry.rim).not.toMatch(/^subtract\b/);
        expect(geometry.sheen).toBe('none');
      }
      await expect(tick).toBeVisible();
      const tickSize = await tick.evaluate((element) => ({
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
      }));
      expect(tickSize.height).toBeGreaterThan(tickSize.width);
      const thumb = await input.evaluate((element) => {
        const probe = document.createElement('span');
        probe.style.width = 'var(--neoverse-slider-thumb-size)';
        probe.style.height = 'var(--neoverse-slider-thumb-block-size)';
        probe.style.position = 'absolute';
        element.parentElement?.append(probe);
        const size = { width: probe.offsetWidth, height: probe.offsetHeight };
        probe.remove();
        return size;
      });
      expect(thumb.width).toBe(thumb.height);
      expect(thumb.width).toBeGreaterThan(15);
      expect(thumb.width).toBeLessThan(20);
      await expect(slider).toHaveCSS('contain', 'layout style');
      const thumbPaint = await input.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          color: style.getPropertyValue('--ui-slider-thumb-color').trim(),
          background: style.getPropertyValue('--neoverse-slider-thumb-background').trim(),
          shadow: style.getPropertyValue('--neoverse-slider-thumb-shadow').trim(),
          border: style.getPropertyValue('--neoverse-slider-thumb-border-color').trim(),
          defaultShadow: style.getPropertyValue('--neoverse-shadow-xs').trim(),
        };
      });
      expect(thumbPaint.color).toBe(thumbPaint.background);
      expect(thumbPaint.shadow).toBe(thumbPaint.defaultShadow);
      expect(thumbPaint.border === 'transparent').toBe(material === 'glass');
      await input.focus();
      await input.press('ArrowRight');
      await expect(input).toBeFocused();
      expect(Number(await input.inputValue())).toBeGreaterThan(42);
      await page.goto('/' + query + '#status-feedback-progress');
      const progress = page.locator('#status-feedback-progress .ui-progress');
      const progressTrack = progress.locator('.ui-progress__track');
      await expect(progressTrack).toBeVisible();
      expect(await progressTrack.evaluate((element) => getComputedStyle(element).height)).toBe(
        geometry.height,
      );
      if (material === 'glass') {
        await expectGlassRim(progressTrack);
        await expect(progressTrack).toHaveCSS('box-shadow', 'none');
        await expect(progressTrack).toHaveCSS('backdrop-filter', /blur\(12px\)/);
      } else {
        const rim = await progressTrack.evaluate((el) => getComputedStyle(el, '::after').maskImage);
        expect(rim).toBe('none');
        await expect(progress.locator('.ui-progress__fill')).toHaveCSS('background-image', 'none');
      }
    }
  }
});
