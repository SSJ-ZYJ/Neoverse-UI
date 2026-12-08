import { expect, test } from '@playwright/test';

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
    browserName,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    const control = page.locator(selector).first();
    await expect(control).toBeVisible();

    // WebKit's harness defaults to skipping links in the Tab order. Focus a
    // link following keyboard input without changing its native tab index.
    const skipsLinks =
      browserName === 'webkit' && (await control.evaluate((element) => element.matches('a[href]')));
    async function focusFromKeyboard() {
      if (skipsLinks) {
        await page.keyboard.press('Tab');
        await control.focus();
      } else {
        await control.focus();
        await page.keyboard.press('Tab');
        await page.keyboard.press('Shift+Tab');
      }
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
    await separator.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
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
    await viewport.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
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
