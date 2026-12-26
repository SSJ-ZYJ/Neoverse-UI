import { expect, test } from '@playwright/test';
import { measureContrast } from '../../support/contrast';

const roles = [
  { selector: '.text-primary', floor: 7, level: 'AAA for body text' },
  { selector: '.text-secondary', floor: 4.5, level: 'AA for body text' },
  { selector: '.text-muted', floor: 4.5, level: 'AA for body text' },
] as const;

for (const theme of ['light', 'dark'] as const) {
  test(`${theme} theme keeps text roles above their contrast floors`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto(`/frame?theme=${theme}&lang=en#foundation-typography`, {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('#foundation-typography')).toBeVisible();

    const samples = await page.evaluate(
      measureContrast,
      roles.map((role) => role.selector),
    );

    for (const role of roles) {
      const matches = samples.filter((sample) => sample.selector === role.selector);
      expect(matches.length, `${role.selector} must render at least once`).toBeGreaterThan(0);
      for (const sample of matches) {
        expect(
          sample.ratio,
          `${role.selector} "${sample.text}" needs ${role.floor}:1 (${role.level}); ` +
            `foreground ${sample.foreground} on ${sample.background}`,
        ).toBeGreaterThanOrEqual(role.floor);
      }
    }
  });
}

for (const theme of ['light', 'dark']) {
  test(`${theme} buttons keep readable labels across materials and host resets`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/frame?theme=${theme}&lang=en#materials-foundation`);
    const buttons = page.locator('[data-states-column] [data-state-btn]:enabled');
    await expect(buttons).toHaveCount(21);
    const palette = () =>
      buttons.evaluateAll((nodes) =>
        nodes.map((node) => {
          const label = node.querySelector('.ui-button__content');
          if (!label) throw new Error('Missing button label');
          return {
            variant: node.getAttribute('data-state-btn'),
            color: getComputedStyle(label).color,
            width: node.getBoundingClientRect().width,
          };
        }),
      );
    const before = await palette();
    for (const button of before) {
      expect(button).toEqual(before.find(({ variant }) => variant === button.variant));
    }
    await page.addStyleTag({
      content: 'button, button:hover, button:active, button span { color: rebeccapurple; }',
    });
    expect(await palette()).toEqual(before);
    const samples = await page.evaluate(measureContrast, [
      '[data-states-column] [data-state-btn]:enabled',
    ]);
    expect(samples).toHaveLength(before.length);
    for (const sample of samples) {
      expect(
        sample.ratio,
        `${sample.text}: ${sample.foreground} on ${sample.background}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
    for (const variant of ['danger', 'accent', 'secondary', 'ghost']) {
      const selector = `[data-states-column="solid"] [data-state-btn="${variant}"]`;
      const button = page.locator(selector);
      const color = before.find((item) => item.variant === variant)?.color;
      if (!color) throw new Error(`Missing ${variant} label`);
      await button.hover();
      await expect(button).toHaveCSS('color', color);
      await page.mouse.down();
      try {
        await expect(button).toHaveCSS('color', color);
        const [pressed] = await page.evaluate(measureContrast, [selector]);
        expect(pressed?.ratio, `${variant} pressed`).toBeGreaterThanOrEqual(4.5);
      } finally {
        await page.mouse.up();
      }
    }
  });
}

test('dark Glass code and quotes transmit shadow detail and stay legible over white', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [id, selectors] of [
    ['content-code-block', ['[data-specimen-code-block]', '[data-content-code-block] figure']],
    ['foundation-prose', ['[data-foundation-prose] > blockquote', '[data-foundation-prose] pre']],
  ] as const) {
    await page.goto(`/frame?theme=dark&material=glass&lang=en#${id}`);
    const plates = page.locator(selectors.join(', '));
    await expect(plates.first()).toBeVisible();
    const sample = async (gray: number) => {
      await plates.evaluateAll((elements, value) => {
        for (const element of elements) {
          if (!element.parentElement) throw new Error('Missing reading surface backdrop');
          element.parentElement.style.backgroundColor = `rgb(${value} ${value} ${value})`;
        }
      }, gray);
      const readings = await page.evaluate(measureContrast, selectors);
      for (const selector of selectors) {
        expect(
          readings.some((reading) => reading.selector === selector),
          selector,
        ).toBe(true);
      }
      for (const reading of readings) {
        expect(reading.ratio, reading.selector).toBeGreaterThanOrEqual(4.5);
      }
      return readings.map(({ background }) => Number(background.match(/\d+/)?.[0]));
    };
    const dark = await sample(16);
    const lighter = await sample(64);
    for (const [index, base] of dark.entries()) {
      expect(Number(lighter[index]) - base).toBeGreaterThan((64 - 16) * 0.7);
    }
    await sample(255);
    if (id === 'content-code-block') {
      for (const selector of [
        '[data-content-code-block] [data-token]',
        '[data-content-code-block] .neoverse-code-block__language',
        '[data-specimen-code-block] [role="tab"]',
      ]) {
        const ink = await page.evaluate(measureContrast, [selector]);
        expect(ink.length, selector).toBeGreaterThan(0);
        for (const text of ink) expect(text.ratio, text.text).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
});

test('link and icon actions keep the button palette under application link styles', async ({
  page,
}) => {
  await page.goto('/react-fixture?theme=dark&lang=en');
  const actions = page.locator(
    '[data-react-adapter="UiAction"], [data-react-adapter="UiIconButton"], .ui-popover__trigger, .ui-dropdown-menu__trigger',
  );
  await expect(actions.first()).toBeVisible();
  const colors = () =>
    actions.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).color));
  const initial = await colors();
  await page.addStyleTag({ content: 'a:link, a:hover, button { color: rebeccapurple; }' });
  await page.locator('[data-react-adapter="UiAction"]').hover();
  expect(await colors()).toEqual(initial);
});

test('both themes resolve different text colors for the same roles', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  const read = async (theme: 'light' | 'dark') => {
    await page.goto(`/frame?theme=${theme}&lang=en#foundation-typography`, {
      waitUntil: 'domcontentloaded',
    });
    const samples = await page.evaluate(measureContrast, ['.text-primary', '.text-secondary']);
    return samples.map((sample) => sample.foreground);
  };

  const light = await read('light');
  const dark = await read('dark');
  expect(light.length).toBeGreaterThan(0);
  expect(dark.length).toBeGreaterThan(0);
  expect(new Set(light)).not.toEqual(new Set(dark));
});
