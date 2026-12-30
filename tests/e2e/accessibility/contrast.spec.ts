import { expect, type Page, test } from '@playwright/test';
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

async function expectFillContrast(
  page: Page,
  selectors: readonly string[],
  minimum: number,
  maximum?: number,
) {
  const samples = await page.evaluate(
    measureContrast,
    selectors.map((fill) => ({ fill })),
  );
  expect(samples.map(({ selector }) => selector)).toEqual(selectors);
  for (const { selector, foreground, background, ratio } of samples) {
    const label = `${selector}: ${foreground} on ${background}`;
    expect(ratio, label).toBeGreaterThanOrEqual(minimum);
    if (maximum !== undefined) expect(ratio, label).toBeLessThanOrEqual(maximum);
  }
}

test('dark Glass keeps the Sidebar workspace dim and its controls distinct', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?theme=dark&material=glass&lang=en#navigation-sidebar');
  await expect(page.locator('#navigation-sidebar .ui-sidebar')).toBeVisible();
  // Floating chrome must not lift the entire workspace like a control track.
  await expectFillContrast(
    page,
    ['.playground-shell__toolbar', '[data-playground-navigation]', '.playground-shell__inspector'],
    1.05,
    1.09,
  );
  await expectFillContrast(page, ['#navigation-sidebar .bg-surface-subtle'], 1.1, 1.15);
  await expectFillContrast(page, ['#navigation-sidebar .ui-sidebar'], 1.01, 1.05);
  await expectFillContrast(page, ['[data-specimen-search]'], 1.2, 1.35);
});

test('dark controls stand apart from the canvas, their card and their button group', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/frame?theme=dark&lang=en#materials-core');
  const scenes = page.locator('[data-core-material]');
  await expect(scenes).toHaveCount(3);
  // Isolate the flat page backdrop from the comparison gallery's patterned artwork.
  await scenes.evaluateAll((nodes) => {
    for (const node of nodes) node.style.background = 'var(--neoverse-color-surface-canvas)';
  });

  for (const material of ['glass', 'solid', 'frosted']) {
    const scene = `[data-core-material="${material}"]`;
    const role = (name: string) => `${scene} [data-core-role="${name}"]`;
    if (material === 'glass') {
      await expectFillContrast(page, [role('card')], 1.02, 1.08);
    } else {
      await expectFillContrast(page, [role('card')], 1.1);
    }
    await expectFillContrast(
      page,
      [
        role('dock'),
        role('group'),
        role('segmented'),
        `${scene} [role="tablist"]`,
        material === 'solid'
          ? role('table')
          : `${role('table')} tbody tr:first-child td:first-child`,
      ],
      1.1,
    );
    await expectFillContrast(page, [role('secondary'), role('input'), role('select')], 1.2);
  }
});

for (const theme of ['light', 'dark']) {
  test(`${theme} Glass controls remain visible with and without transparency`, {
    tag: ['@desktop-baseline', '@chromium-materials'],
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/react-fixture?theme=${theme}&lang=en&material=glass&contract-fixtures=1`);
    const controls = [
      '[data-react-adapter="UiControlSurface"]',
      '[data-react-adapter="UiSegmentedControl"]',
      '[data-react-adapter="UiTabs"] [role="tablist"]',
      '[data-react-adapter="UiDock"]',
      '[data-react-adapter="UiDisclosure"]',
      '[data-react-adapter="UiSwitch"] .ui-switch__control',
    ] as const;
    const fields = [
      '[data-react-adapter="UiInput"]',
      '[data-react-adapter="UiSelect"]',
      '[data-react-adapter="UiTextarea"]',
    ];
    const group = page.locator(controls[0]);
    await expect(group).toBeVisible();
    await page.locator('[data-react-adapter="UiSwitch"]').getByRole('switch').uncheck();
    await page.mouse.move(0, 0);
    const client = await page.context().newCDPSession(page);
    for (const preference of ['no-preference', 'reduce']) {
      await client.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: preference }],
      });
      await expect(group).toHaveCSS('backdrop-filter', preference === 'reduce' ? 'none' : /blur/);
      // Fills can still transition under reduced motion after the filter switches.
      await page
        .locator(['[data-react-adapter="UiSurface"]', ...controls, ...fields].join(','))
        .evaluateAll(async (plates) => {
          const transitions = plates.flatMap((plate) => plate.getAnimations());
          await Promise.all(transitions.map((animation) => animation.finished));
        });
      await expectFillContrast(page, controls, 1.1);
      await expectFillContrast(page, fields, theme === 'light' ? 1.1 : 1.2);
      if (theme === 'light') continue;

      if (preference === 'no-preference') {
        await expectFillContrast(
          page,
          [
            '[data-react-adapter="UiSurface"]',
            '[data-tier-card="glass-subtle"]',
            '[data-tier-card="glass-elevated"]',
            '[data-tier-card="glass-immersive"]',
          ],
          1.02,
          1.08,
        );
        await expectFillContrast(page, ['[data-react-adapter="UiCard"]'], 1.1, 1.16);
      } else {
        await expectFillContrast(page, ['[data-react-adapter="UiSurface"]'], 1.1);
        await expectFillContrast(page, ['[data-react-adapter="UiCard"]'], 1.05, 1.16);
      }
    }
  });
}

test('dark Glass tracks reveal changes in the backdrop without a gray veil over black', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/react-fixture?theme=dark&lang=en&material=glass&contract-fixtures=1');
  const selectors = [
    '[data-react-adapter="UiDock"]',
    '[data-react-adapter="UiControlSurface"]',
    '[data-react-adapter="UiSegmentedControl"]',
    '[data-react-adapter="UiTabs"] [role="tablist"]',
  ];
  const tracks = page.locator(selectors.join(', '));
  await expect(tracks).toHaveCount(selectors.length);
  const sample = async (gray: number) => {
    await tracks.evaluateAll((elements, value) => {
      for (const element of elements) {
        if (!element.parentElement) throw new Error('Missing track backdrop');
        element.parentElement.style.backgroundColor = `rgb(${value} ${value} ${value})`;
      }
    }, gray);
    const fills = await page.evaluate(
      measureContrast,
      selectors.map((fill) => ({ fill })),
    );
    expect(fills.map(({ selector }) => selector)).toEqual(selectors);
    return fills.map(({ foreground }) => {
      const [r, g, b] = foreground.slice(4, -1).split(' ');
      return 0.2126 * Number(r) + 0.7152 * Number(g) + 0.0722 * Number(b);
    });
  };
  const black = await sample(0);
  const dark = await sample(16);
  const lighter = await sample(64);
  for (const [index, selector] of selectors.entries()) {
    expect(black[index], selector).toBeLessThanOrEqual(14);
    expect(Number(lighter[index]) - Number(dark[index]), selector).toBeGreaterThanOrEqual(
      (64 - 16) * 0.9,
    );
  }
});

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
