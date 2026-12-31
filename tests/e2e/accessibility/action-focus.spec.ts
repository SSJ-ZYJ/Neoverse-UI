import { fileURLToPath } from 'node:url';
import type { Locator } from '@playwright/test';
import { adapters, expect, test } from '../../support/e2e';

for (const adapter of adapters) {
  test(`${adapter.name}: a dismissed dialog leaves keyboard focus on the next action`, async ({
    page,
  }) => {
    await page.goto(adapter.url('light', 'overlays'));
    await page.locator('[data-dialog-open]').press('Enter');
    const dialog = page.locator('dialog.ui-dialog[open]');
    await expect(dialog).toBeFocused();
    const next = page.locator('[data-dialog-open-form]');
    // Move focus before the queued close reaches the adapter, without racing a frame.
    await next.evaluate((button) => {
      document.addEventListener('close', () => button.focus(), { capture: true, once: true });
    });
    await page.keyboard.press('Escape');
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(next).toBeFocused();
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`custom ${theme} controls use the shared ring with keyboard and forced colors @desktop-baseline`, async ({
    page,
  }) => {
    await page.goto(`/?theme=${theme}&lang=en&fps=0#controls-button`);
    const toggle = page.locator('.playground-explorer__section-toggle').first();
    await expect(toggle).toBeVisible();
    await page.keyboard.press('Tab');
    await toggle.focus();
    await expect(toggle).toHaveCSS('outline-style', 'solid');
    const geometry = await toggle.evaluate((element) => {
      const style = getComputedStyle(element);
      return { width: style.outlineWidth, offset: style.outlineOffset };
    });
    expect(Number.parseFloat(geometry.width)).toBeGreaterThan(0);
    await toggle.click();
    await expect(toggle).toHaveCSS('outline-style', 'none');
    await page.emulateMedia({ forcedColors: 'active' });
    await page.keyboard.press('Tab');
    await toggle.focus();
    await expect(toggle).toHaveCSS('outline-style', 'solid');
    await expect(toggle).toHaveCSS('outline-width', geometry.width);
    await expect(toggle).toHaveCSS('outline-offset', geometry.offset);
  });
}

test('interactive surfaces give hover and press feedback without moving under reduced motion', async ({
  page,
  hasTouch,
}) => {
  await page.setContent(
    '<!doctype html><button type="button" class="ui-surface-interactive" style="margin:2rem">Preview</button>',
  );
  await page.addStyleTag({
    path: fileURLToPath(new URL('../../../packages/tailwind/dist/index.css', import.meta.url)),
  });
  const button = page.getByRole('button');
  const measure = () =>
    button.evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
      const { x, y, width, height } = node.getBoundingClientRect();
      return { box: { x, y, width, height }, shadow: getComputedStyle(node).boxShadow };
    });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.keyboard.press('Tab');
  await expect(button).toHaveCSS('outline-style', 'solid');
  await expect(button).not.toHaveCSS('outline-width', '0px');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const rest = await measure();
  await button.hover();
  const hover = await measure();
  await page.mouse.down();
  const press = await measure();
  await page.mouse.up();
  expect(hover.box).toEqual(rest.box);
  expect(press.box).toEqual(rest.box);
  if (!hasTouch) expect(hover.shadow).not.toBe(rest.shadow);
  expect(press.shadow).not.toBe(rest.shadow);
  expect(press.shadow).not.toBe(hover.shadow);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  if (!hasTouch) expect((await measure()).box.y).toBeLessThan(rest.box.y);
  await page.mouse.down();
  const { box } = await measure();
  await page.mouse.up();
  expect(box.width).toBeLessThan(rest.box.width);
  expect(box.height).toBeLessThan(rest.box.height);
});

test('footer links keep their spacing when the pointer enters the padding and presses', async ({
  page,
  hasTouch,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/frame?theme=light&material=glass&lang=en#foundation-hover');
  const footer = page.locator('[data-contract-hover="footer"]');
  const link = footer.getByRole('link').first();
  await expect(link).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await link.scrollIntoViewIfNeeded();
  const ink = await footer.evaluate((node) => getComputedStyle(node).color);
  const rest = await link.evaluate((node) => {
    const style = getComputedStyle(node);
    const { x, y, width, height } = node.getBoundingClientRect();
    return {
      box: { x, y, width, height },
      inset: Number.parseFloat(style.paddingInlineStart),
      margin: Number.parseFloat(style.marginInlineStart),
    };
  });
  expect(rest.inset).toBeGreaterThan(0);
  expect(rest.margin).toBeCloseTo(-rest.inset);
  await expect(link).toHaveCSS('color', ink);
  const opacity = () => link.evaluate((node) => getComputedStyle(node, '::after').opacity);
  expect(await opacity()).toBe('0');
  const position = { x: rest.inset / 2, y: rest.box.height / 2 };
  await link.hover({ position });
  if (hasTouch) {
    expect(await opacity()).toBe('0');
  } else {
    await expect.poll(opacity).toBe('1');
    await expect(link).not.toHaveCSS('color', ink);
  }

  // Chromium commits :active at the compatibility mousedown, not touchstart.
  const [press] = await Promise.all([
    link.evaluate(async (node) => {
      const { promise, resolve } = Promise.withResolvers<Event>();
      node.addEventListener('mousedown', resolve, { once: true });
      await promise;
      const plate = getComputedStyle(node, '::after');
      const { x, y, width, height } = node.getBoundingClientRect();
      return {
        box: { x, y, width, height },
        opacity: plate.opacity,
        background: plate.backgroundColor,
        image: plate.backgroundImage,
      };
    }),
    hasTouch ? link.tap({ position }) : link.click({ position }),
  ]);
  expect(press.opacity).toBe('1');
  expect(press.background).not.toBe('rgba(0, 0, 0, 0)');
  expect(press.image).not.toBe('none');
  expect(press.box).toEqual(rest.box);
  await expect(page).toHaveURL(/#foundation-hover$/);
});

test('activating a hover example keeps the page and selected code language', async ({
  page,
  hasTouch,
}) => {
  await page.goto('/?lang=en&fps=0#foundation-hover');
  const specimen = page.locator('[data-specimen-hover]');
  const language = specimen.getByRole('tab').nth(1);
  await language.click();
  await expect(language).toHaveAttribute('aria-selected', 'true');
  const url = page.url();
  const examples = specimen.getByRole('link');
  await expect(examples.first()).toBeVisible();
  for (const link of await examples.all()) {
    if (hasTouch) await link.tap();
    else await link.click();
    await expect(page).toHaveURL(url);
    await link.press('Enter');
    await expect(page).toHaveURL(url);
  }
  if (!hasTouch) {
    await examples.last().click({ button: 'middle' });
    await examples.first().click({ modifiers: ['ControlOrMeta'] });
  }
  await expect(language).toHaveAttribute('aria-selected', 'true');
  expect(page.context().pages()).toHaveLength(1);
});

test('keyboard users see each link treatment and a separate focus ring without motion', async ({
  page,
  hasTouch,
  browserName,
}) => {
  if (hasTouch) await page.setViewportSize({ width: 320, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?theme=dark&material=solid&lang=en&fps=0#foundation-hover');
  const link = page.locator('[data-contract-hover="footer"]').getByRole('link').last();
  const inline = page.locator('[data-contract-hover="underline"]');
  const row = page.locator('[data-contract-hover="wash"]');
  await expect(link).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const workspace = page.locator('[data-design-lab-workspace]');
  for (const target of [workspace, link]) {
    expect(
      await target.evaluate((node) => node.scrollWidth - node.clientWidth),
    ).toBeLessThanOrEqual(1);
  }
  const underline = () => inline.evaluate((node) => getComputedStyle(node).backgroundImage);
  const wash = () => row.evaluate((node) => getComputedStyle(node, '::after').backgroundColor);
  // Headed Firefox can start with the pointer already over the row.
  await page.mouse.move(0, 0);
  const restLine = await underline();
  const restWash = await wash();
  await inline.hover();
  expect((await underline()) === restLine).toBe(hasTouch);
  await row.hover();
  expect((await wash()) === restWash).toBe(hasTouch);
  await page.mouse.move(0, 0);

  await page.keyboard.press('Tab');
  await link.focus();
  await expect(link).toHaveCSS('outline-style', 'solid');
  const focused = await link.evaluate((node) => {
    const plate = getComputedStyle(node, '::after');
    return { opacity: plate.opacity, duration: plate.transitionDuration };
  });
  expect(focused).toEqual({ opacity: '1', duration: '0s' });
  await inline.focus();
  await expect(inline).toHaveCSS('outline-style', 'solid');
  expect(await link.evaluate((node) => getComputedStyle(node, '::after').opacity)).toBe('0');
  expect(await underline()).not.toBe(restLine);
  await row.focus();
  await expect(row).toHaveCSS('outline-style', 'solid');
  expect(await underline()).toBe(restLine);
  expect(await wash()).not.toBe(restWash);
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(row).toHaveCSS('outline-style', 'solid');
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
    await expect(inline).toHaveCSS('text-decoration-line', 'underline');
  }
});

for (const material of ['solid', 'frosted', 'glass']) {
  test(`custom rows and code tabs share ${material} feedback without changing the selection`, async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/frame?material=${material}&theme=light&lang=en#foundation-hover`);
    const specimen = page.locator('[data-specimen-hover]');
    const row = specimen.locator('[data-contract-hover="wash"]');
    const tab = specimen.getByRole('tab', { selected: false }).first();
    const selected = specimen.getByRole('tab', { selected: true });
    await expect(tab).toBeVisible();

    async function feedback(target: Locator, pseudo: string | null) {
      const fill = () =>
        target.evaluate((node, part) => getComputedStyle(node, part).backgroundColor, pseudo);
      await page.mouse.move(0, 0);
      const rest = await fill();
      await target.hover();
      const hover = await fill();
      await page.mouse.down();
      const press = await fill();
      await page.mouse.move(0, 0);
      // Moving off a pressed link starts a native drag in Firefox.
      if (target === row) await page.keyboard.press('Escape');
      await page.mouse.up();
      expect(await fill()).toBe(rest);
      return { rest, hover, press };
    }

    const wash = await feedback(row, '::after');
    expect(wash.hover === wash.rest).toBe(hasTouch);
    expect(wash.press).not.toBe(wash.hover);
    expect(await feedback(tab, null)).toEqual(wash);
    const stable = await feedback(selected, null);
    expect(stable.hover).toBe(stable.rest);
    expect(stable.press).toBe(stable.rest);
  });
}

const controls = [
  ['Vue button', '/?theme=light&lang=en&fps=0#controls-button', '#controls-button button'],
  [
    'Vue icon button',
    '/?theme=light&lang=en&fps=0#controls-icon-button',
    '#controls-icon-button .ui-icon-button',
  ],
  ['Vue action', '/?theme=light&lang=en&fps=0#controls-action', '#controls-action .ui-action'],
  ...['UiButton', 'UiIconButton', 'UiAction'].map(
    (name) =>
      [
        `React ${name}`,
        '/react-fixture?lang=en&contract-fixtures=1',
        `[data-react-adapter="${name}"]`,
      ] as const,
  ),
  ['application shell preset', '/?lang=en&fps=0#layout-app-shell', '[data-shell-preset]'],
  ['JSON layout preset', '/?lang=en&fps=0#layout-schema', '[data-schema-preset]'],
] as const;

for (const [name, url, selector] of controls) {
  test(`${name} clears a keyboard ring on a pointer press and keeps keyboard focus visible`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    const control = page.locator(selector).first();
    await expect(control).toBeVisible();
    // Deep links focus the specimen on the next frame, after its controls mount.
    const { hash } = new URL(page.url());
    if (hash) await expect(page.locator(hash)).toBeFocused();

    // Establish keyboard modality first. Tabbing away from the target and back
    // can land in browser chrome in Firefox and WebKit, where document focus
    // is then lost; the target keeps its native tab index either way.
    async function focusFromKeyboard() {
      await page.keyboard.press('Tab');
      await control.focus();
    }

    await focusFromKeyboard();
    await expect(control).toBeFocused();
    await expect(control).toHaveCSS('outline-style', 'solid');

    // Observe pointerdown before the native click can navigate a link or
    // change the specimen. The control must not deliberately blur itself.
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    if (!box) throw new Error('Missing control geometry');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect(control).toHaveCSS('outline-style', 'none');
    await page.mouse.move(0, 0);
    await page.mouse.up();

    await focusFromKeyboard();
    await expect(control).toBeFocused();
    await expect(control).toHaveCSS('outline-style', 'solid');
  });
}

test('Vue split pane clears the divider ring and grip highlight on a pointer press and restores both from the keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?theme=light&lang=en&fps=0#layout-split-pane');
  const separator = page.locator('#layout-split-pane .ui-split-pane__handle').first();
  const grip = separator.locator('.ui-split-pane__grip');
  await expect(separator).toBeVisible();

  async function focusSeparatorFromKeyboard() {
    await page.keyboard.press('Tab');
    await separator.focus();
  }

  await focusSeparatorFromKeyboard();
  await expect(separator).toBeFocused();
  await expect(separator).toHaveCSS('outline-style', 'solid');
  const keyboardGripBackground = await grip.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );

  await separator.scrollIntoViewIfNeeded();
  const box = await separator.boundingBox();
  if (!box) throw new Error('Missing divider geometry');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(separator).toHaveCSS('outline-style', 'none');
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await expect
    .poll(() => grip.evaluate((element) => getComputedStyle(element).backgroundColor))
    .not.toBe(keyboardGripBackground);

  await focusSeparatorFromKeyboard();
  await expect(separator).toHaveCSS('outline-style', 'solid');
  await expect
    .poll(() => grip.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe(keyboardGripBackground);
});

test('Vue scroll area clears the surface ring when the focused viewport receives a pointer press', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?theme=light&lang=en&fps=0#surfaces-scroll-area');
  const area = page.locator('#surfaces-scroll-area .ui-scroll-area').first();
  const viewport = area.locator('.ui-scroll-area__viewport');
  await expect(viewport).toBeVisible();

  async function focusViewportFromKeyboard() {
    await page.keyboard.press('Tab');
    await viewport.focus();
  }

  await focusViewportFromKeyboard();
  await expect(viewport).toBeFocused();
  await expect(area).toHaveCSS('outline-style', 'solid');

  await viewport.scrollIntoViewIfNeeded();
  const box = await viewport.boundingBox();
  if (!box) throw new Error('Missing viewport geometry');
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await page.mouse.down();
  await expect(area).toHaveCSS('outline-style', 'none');
  await page.mouse.move(0, 0);
  await page.mouse.up();

  await focusViewportFromKeyboard();
  await expect(area).toHaveCSS('outline-style', 'solid');
});
