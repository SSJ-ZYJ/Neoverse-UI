import { expect, test } from '@playwright/test';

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
