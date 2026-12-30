import type { Locator, Page } from '@playwright/test';
import { measureContrast } from '../../support/contrast';
import { disableWebGL, expect, test, themes } from '../../support/e2e';
import { expectGlassRim } from '../../support/material';
import { showInspector } from '../../support/playground';

// Resolve the consumer's shadow tokens through the actual cascade and CSS engine.
async function readShadows(page: Page) {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const shadow = (value: string) => {
      probe.style.boxShadow = value;
      const result = getComputedStyle(probe).boxShadow;
      if (result === 'none') throw new Error(`Missing shadow: ${value}`);
      return result;
    };
    const shadows = {
      field: shadow('var(--neoverse-shadow-float), var(--neoverse-material-glass-subtle-bloom)'),
      choice: shadow('var(--neoverse-shadow-control)'),
      inset: shadow('var(--neoverse-shadow-inset)'),
    };
    probe.remove();
    return shadows;
  });
}

// Chromium includes blurred outer shadows in the bounds of the sampled layer.
// Inset shadows and zero-blur validation rings do not enlarge that blur pass.
async function expectBoundedBlur(plate: Locator) {
  await expect(plate).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  const shadows = await plate.evaluate((element) =>
    getComputedStyle(element)
      .boxShadow.replace(/\([^()]*\)/g, '')
      .split(','),
  );
  for (const shadow of shadows) {
    if (shadow.includes('inset') || shadow === 'none') continue;
    expect(shadow.trim().split(/\s+/).at(-2), shadow).toBe('0px');
  }
}

async function expectNoLocalRim(host: Locator) {
  expect(
    await host.evaluate((node) => {
      const rim = getComputedStyle(node, '::before');
      return rim.display === 'none' || rim.content === 'none';
    }),
  ).toBe(true);
}

function uncheckedRadio(page: Page) {
  return page
    .locator('[data-react-adapter="UiRadioGroup"] input:not(:checked) + .ui-choice__control')
    .first();
}

async function expectSoftRadio(plate: Locator, elevation: string) {
  await expect(plate).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  await expect(plate).not.toHaveCSS('box-shadow', /inset|0px 0px 0px [1-9][\d.]*px/);
  expect(await plate.evaluate((el) => getComputedStyle(el).boxShadow)).toContain(elevation);
}

async function expectFieldRims(page: Page, mode: 'css' | 'webgl') {
  for (const selector of [
    '[data-react-adapter="UiInput"]',
    '[data-react-adapter="UiNumberInput"] .ui-input',
    '.ui-otp__input',
    '.ui-combobox__input',
    '.ui-multiselect__field',
    '[data-react-adapter="UiDatePicker"] .ui-date-picker__field',
    '[data-react-adapter="UiInputGroup"] .ui-input-group',
    '.ui-search-box__query',
    '.ui-time-picker',
  ]) {
    const field = page.locator(selector).first();
    await expectBoundedBlur(field);
    await expect(field).not.toHaveCSS('box-shadow', /inset/);
    const { native, compound } = await field.evaluate((el) => ({
      native: el instanceof HTMLInputElement,
      compound: el.matches('.ui-input-group, .ui-multiselect__field'),
    }));
    const host = native ? field.locator('..') : field;
    if (mode === 'css') await expectGlassRim(host, '::before');
    else await expectNoLocalRim(host);

    if (compound) {
      const editor = field.locator('.ui-input-editor').first();
      await expectNoLocalRim(editor);
      await expect(editor.locator('input')).toHaveCSS('backdrop-filter', 'none');
    }
  }
}

async function expectUnclippedShadow(frame: Locator) {
  await expect(frame).toHaveCSS('overflow', 'visible');
  const shadow = await frame.evaluate((element) => {
    const layer = getComputedStyle(element, '::after');
    if (layer.content === 'none' || layer.display === 'none' || layer.maskImage !== 'none') {
      return 'none';
    }
    return layer.boxShadow;
  });
  expect(shadow).not.toBe('none');
  expect(shadow).not.toContain('inset');
}

async function expectEdgeRole(plate: Locator, tier: 'subtle' | 'elevated', compactDark = false) {
  const edge = await plate.evaluate((element, tier) => {
    const style = getComputedStyle(element);
    const value = (suffix: string) =>
      Number.parseFloat(style.getPropertyValue(`--neoverse-material-edge-refraction-${suffix}`));
    return {
      opacity: value('opacity'),
      base:
        tier === 'elevated'
          ? Number.parseFloat(
              style.getPropertyValue('--neoverse-surface-glass-elevated-edge-opacity'),
            )
          : value('opacity-subtle'),
      chroma: value('chroma'),
      tierChroma: value(`chroma-${tier}`),
      width: value('width'),
      tierWidth: value(`width-${tier}`),
    };
  }, tier);
  expect(Object.values(edge).every(Number.isFinite)).toBe(true);
  if (compactDark) expect(edge.opacity).toBeGreaterThan(edge.base);
  else expect(edge.opacity).toBe(edge.base);
  expect(edge.chroma).toBe(edge.tierChroma);
  expect(edge.width).toBe(edge.tierWidth);
}

test('dark compact controls have one brighter local rim without lighting quiet actions', {
  tag: ['@chromium-materials', '@desktop-baseline'],
}, async ({ page }) => {
  await disableWebGL(page);
  await page.goto('/react-fixture?theme=dark&material=glass&lang=en&contract-fixtures=1');
  const tabs = page.locator('[data-react-adapter="UiTabs"]');
  for (const [plate, layer] of [
    [tabs.locator('.ui-tabs__rail'), '::before'],
    [page.locator('[data-react-adapter="UiSegmentedControl"]'), '::before'],
    [page.locator('[data-react-adapter="UiAction"]'), '::after'],
    [page.locator('[data-react-adapter="UiAvatar"]'), '::before'],
    [page.locator('.ui-timeline__node').first(), '::before'],
    [page.locator('.ui-step-flow__marker').first(), '::before'],
    [page.locator('[data-react-adapter="UiBadge"]'), '::after'],
    [page.locator('[data-react-adapter="UiNotice"]'), '::after'],
  ] as const) {
    await expectGlassRim(plate, layer);
    const lift = await plate.evaluate((node, pseudo) => {
      const base = getComputedStyle(node).getPropertyValue(
        '--neoverse-material-edge-refraction-opacity-subtle',
      );
      return Number(getComputedStyle(node, pseudo).opacity) - Number(base);
    }, layer);
    expect(lift).toBeGreaterThan(0);
  }
  const list = tabs.locator('.ui-tabs__list');
  expect(await list.evaluate((el) => getComputedStyle(el, '::before').content)).toBe('none');
  const quiet = page.locator('[data-react-adapter="UiIconButton"]');
  await expect(quiet).toHaveCSS('backdrop-filter', 'none');
});

test('dark Glass disclosure stands out on the canvas and transmits backdrop changes', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?theme=dark&material=glass&lang=zh#data-display-disclosure');
  const selector = '[data-design-lab-region="specimen"] .ui-disclosure';
  const disclosure = page.locator(selector);
  await expect(disclosure).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  const [plate] = await page.evaluate(measureContrast, [{ fill: selector }]);
  expect(plate?.ratio).toBeGreaterThanOrEqual(1.2);

  await disclosure.locator('summary').press('Enter');
  const sample = async (gray: number) => {
    await disclosure.locator('..').evaluate((parent, value) => {
      parent.style.backgroundColor = `rgb(${value} ${value} ${value})`;
    }, gray);
    const readings = await page.evaluate(measureContrast, [`${selector} summary`, `${selector} p`]);
    expect(readings).toHaveLength(2);
    for (const reading of readings) expect(reading.ratio).toBeGreaterThanOrEqual(4.5);
    return Number(readings[0]?.background.match(/\d+/)?.[0]);
  };
  const dark = await sample(16);
  expect((await sample(64)) - dark).toBeGreaterThan((64 - 16) * 0.7);
  await sample(255);
});

for (const theme of themes) {
  const url = `/react-fixture?theme=${theme}&lang=en&material=glass&contract-fixtures=1`;

  test(`Glass fields keep the same backdrop when the Inspector starts scrolling (${theme})`, async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    // Fit Input Group's radius editor while keeping the longer OTP form scrollable.
    await page.setViewportSize({ width: mobile ? 390 : 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const scopeFill = async (id: string, scrolls: boolean) => {
      await page.goto(`/?theme=${theme}&lang=zh&material=glass#${id}`);
      await expect(page.locator(`#${id}`)).toBeVisible();
      const inspector = await showInspector(page, mobile);
      const viewport = inspector.locator('.playground-shell__panel-body');
      const scope = inspector.locator('[data-specimen-control="materialScope"] .ui-select');
      await expect(scope).toBeVisible();
      await expect
        .poll(() => viewport.evaluate((node) => node.scrollHeight > node.clientHeight))
        .toBe(scrolls);
      await expect(viewport).toHaveCSS('mask-image', scrolls ? /linear-gradient/ : 'none');
      // Equal translucent fills can still paint differently across backdrop roots.
      await expect(viewport).toHaveCSS('clip-path', 'inset(0px)');
      await expect(scope).toHaveCSS('backdrop-filter', /blur\(/);
      return scope.evaluate((element) => getComputedStyle(element).backgroundColor);
    };

    const fill = await scopeFill('forms-input-group', false);
    if (mobile) await page.keyboard.press('Escape');
    expect(await scopeFill('forms-otp-input', true)).toBe(fill);
    await expect(page.locator('[data-specimen-control="length"] .ui-input')).toHaveCSS(
      'background-color',
      fill,
    );
  });

  test(`Glass drop targets and unchecked choices match text fields with and without transparency (${theme})`, {
    tag: ['@desktop-baseline', '@chromium-materials'],
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const client = await page.context().newCDPSession(page);
    for (const preference of ['no-preference', 'reduce']) {
      await client.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: preference }],
      });
      await page.goto(url);
      const checkbox = page.locator('[data-react-adapter="UiCheckbox"]');
      await checkbox.getByRole('checkbox').uncheck();
      await page.mouse.move(0, 0);
      const field = page.locator('[data-react-adapter="UiInput"]');
      const { fill, filter } = await field.evaluate((node) => {
        const style = getComputedStyle(node);
        return { fill: style.backgroundColor, filter: style.backdropFilter };
      });
      const plates = [
        checkbox.locator('.ui-choice__control'),
        page.locator('.ui-radio > input:not(:checked) + .ui-choice__control').first(),
        page.locator('.ui-file-upload__dropzone'),
      ];
      if (preference === 'reduce') plates.push(page.locator('.ui-file-upload__item').first());
      for (const plate of plates) {
        await expect(plate).toHaveCSS('background-color', fill);
        await expect(plate).toHaveCSS('backdrop-filter', filter);
      }
    }
  });

  test(`Glass control shadows stay outside clipped content (${theme})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const frame = `/frame?theme=${theme}&lang=en&material=glass`;
    await page.goto(`${frame}#dock`);
    await expectUnclippedShadow(page.locator('[data-dock-specimen="standard"] .ui-dock'));

    await page.goto(`${frame}#data-display`);
    await expectUnclippedShadow(page.locator('.ui-avatar').first());
    const tabs = page.locator('[data-tabs-sample="standard"]').getByRole('tablist');
    await expect(tabs).toHaveCSS('overflow-x', 'auto');
    await expect(tabs.locator('..')).not.toHaveCSS('box-shadow', 'none');
    await expect(tabs.locator('..')).toHaveCSS('backdrop-filter', 'none');

    await page.goto(`${frame}#forms-input-group`);
    const group = page.locator('.ui-input-group').first();
    await expectUnclippedShadow(group);
    await expectBoundedBlur(group);
  });

  test(`Glass shell keeps soft outer shadows without outlines through startup (${theme})`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const entry = Promise.withResolvers<void>();
    await page.route(/\/(?:assets\/playground\.js|src\/main\.ts)(?:\?.*)?$/, async (route) => {
      await entry.promise;
      await route.continue();
    });
    const measure = () =>
      page.evaluate(async () => {
        await document.fonts.ready;
        const plate = (selector: string) => {
          const node = document.querySelector(selector);
          if (!node) throw new Error(`Missing ${selector}`);
          const style = getComputedStyle(node);
          const layer = getComputedStyle(node, '::after');
          const rect = node.getBoundingClientRect();
          return {
            box: [rect.left, rect.top, rect.width, rect.height].map(Math.round),
            blur: style.backdropFilter,
            background: style.backgroundColor,
            paintedBorder: ['top', 'right', 'bottom', 'left'].some(
              (side) =>
                style.getPropertyValue(`border-${side}-width`) !== '0px' &&
                style.getPropertyValue(`border-${side}-color`) !== 'rgba(0, 0, 0, 0)',
            ),
            outline: style.outlineStyle,
            shadow: style.boxShadow,
            outer: layer.content === 'none' || layer.display === 'none' ? 'none' : layer.boxShadow,
            overflow: style.overflow,
          };
        };
        return {
          frames: ['toolbar', 'explorer', 'inspector'].map((name) =>
            plate(`.playground-shell__${name}`),
          ),
          wells: [
            '[data-neoverse-layout-handoff="toolbar-theme"]',
            '[data-neoverse-layout-handoff="toolbar-material"]',
            '[data-neoverse-layout-handoff="toolbar-language"]',
            '.playground-explorer__domains',
            '.playground-stage__chrome .ui-segmented-control',
          ].map(plate),
          search: plate('.playground-shell__explorer .ui-input-shell'),
          inspector: plate('.playground-inspector :is(.ui-input-shell, .ui-select-shell)'),
        };
      });

    const locale = theme === 'light' ? 'zh' : 'en';
    // This fixture waits for DOMContentLoaded, which needs the paused entry.
    const navigation = page.goto(
      `/?theme=${theme}&material=glass&lang=${locale}&fps=0#forms-input`,
    );
    try {
      await expect(page.locator('[data-playground-startup]')).toBeVisible();
      const before = await measure();
      for (const frame of before.frames) {
        expect(frame.paintedBorder).toBe(false);
        expect(frame.outline).toBe('none');
        expect(frame.shadow).toBe('none');
        for (const layer of frame.outer.split(/,(?![^(]*\))/)) {
          expect(layer).not.toContain('inset');
          expect(Number.parseFloat(layer.trim().split(/\s+/).at(-2) ?? '0')).toBeGreaterThan(0);
        }
      }
      for (const plate of [...before.frames, ...before.wells]) {
        expect(plate.overflow).toBe('visible');
        expect(plate.outer).not.toBe('none');
      }
      expect(before.search.shadow).not.toBe('none');
      expect(before.inspector.shadow).not.toBe('none');
      entry.resolve();
      await navigation;
      await expect(page.locator('[data-playground-startup]')).toHaveCount(0);
      await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
      await expect(page.locator('#design-lab-inspector .ui-select').first()).toBeVisible();
      expect(await measure()).toEqual(before);

      const client = await page.context().newCDPSession(page);
      await client.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
      });
      for (const [index, frame] of (await measure()).frames.entries()) {
        expect(frame.blur).toBe('none');
        expect(frame.paintedBorder).toBe(false);
        expect(frame.outline).toBe('none');
        expect(frame.shadow).toBe(before.frames[index]?.outer);
        expect(frame.outer).toBe('none');
      }

      await client.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: 'no-preference' }],
      });
      for (const [index, frame] of (await measure()).frames.entries()) {
        expect(frame.blur).toBe(before.frames[index]?.blur);
        expect(frame.shadow).toBe('none');
        expect(frame.outer).toBe(before.frames[index]?.outer);
      }
    } finally {
      entry.resolve();
    }
  });

  test(`Explorer hover and pointer exit keep Glass search and toolbar wells bounded (${theme})`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto(`/?theme=${theme}&material=glass&lang=zh#controls-button`);
    const search = page.locator('[data-specimen-search]');
    const wells = page.locator('.playground-shell__toolbar [role="radiogroup"]');
    await expect(wells).toHaveCount(3);
    await expect(page.locator('[data-playground-startup]')).toHaveCount(0);
    // A screenshot forces a full redraw, hiding the partial-swap seam. Guard
    // the shared render boundary as well as the blur and elevation below it.
    await expect(page.locator('html')).toHaveCSS('filter', 'blur(0px)');
    const toolbar = page.locator('.playground-shell__toolbar');
    await expect(toolbar).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await expectUnclippedShadow(toolbar);
    for (const panel of ['#design-lab-navigation', '#design-lab-inspector']) {
      await expectBoundedBlur(page.locator(panel));
      await expectUnclippedShadow(page.locator(panel));
    }
    const explorer = page.locator('#design-lab-navigation .playground-explorer');
    const active = explorer.locator('[aria-current="location"]');
    const other = explorer.locator('a[href="#controls-icon-button"]');
    await active.hover();
    await other.hover();
    await active.hover();
    for (const well of await wells.all()) {
      await expectBoundedBlur(well);
      await expectUnclippedShadow(well);
      await expect(well).toHaveCSS('box-shadow', 'none');
      await expectBoundedBlur(well.locator('.ui-segmented-control__slider'));
    }
    await search.hover();
    await page.mouse.move(await page.evaluate(() => innerWidth - 1), -1);
    await expect(page.locator(':root:hover')).toHaveCount(0);
    await expect(search.locator('..')).toHaveCSS('box-shadow', (await readShadows(page)).field);
    await expectBoundedBlur(search);
    await expectBoundedBlur(page.locator('[data-explorer-domain-filter]'));
    await expectBoundedBlur(page.locator('#design-lab-inspector .ui-select').first());
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(page.locator('html')).toHaveCSS('filter', 'none');
  });

  test(`Glass controls keep elevation and blur without duplicate WebGL rims (${theme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    const shadows = await readShadows(page);
    const input = page.locator('[data-react-adapter="UiInput"]');
    const textarea = page.locator('[data-react-adapter="UiTextarea"]');
    const shell = page.locator('.ui-textarea-shell').filter({ has: textarea });
    const select = page.locator('[data-react-adapter="UiSelect"]');
    const checkbox = page.locator('[data-react-adapter="UiCheckbox"]');
    const choice = checkbox.locator('.ui-choice__control');
    const toggle = page.locator('[data-react-adapter="UiSwitch"]');
    const track = toggle.locator('.ui-switch__control');
    const radios = page.locator('[data-react-adapter="UiRadioGroup"] .ui-choice__control');
    await expect(radios.first()).toBeVisible();
    const radio = uncheckedRadio(page);
    await expectSoftRadio(radio, shadows.choice);
    await expectNoLocalRim(radio);
    await expectFieldRims(page, 'webgl');
    const fields = [input, textarea, select];
    const choices = [choice, track, ...(await radios.all())];
    for (const plate of [...fields, ...choices]) {
      await expect(plate).not.toHaveCSS('box-shadow', /inset/);
      await expectEdgeRole(plate, 'subtle', theme === 'dark');
    }
    for (const plate of choices) {
      await expect(plate).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    }
    for (const plate of fields) {
      await expectBoundedBlur(plate);
      const host = plate.locator('..');
      await expect(host).toHaveCSS('backdrop-filter', 'none');
      await expect(host).toHaveCSS('box-shadow', shadows.field);
    }
    await expect(shell).toHaveCSS('overflow', 'hidden');
    for (const plate of [shell, select, choice]) {
      expect(await plate.evaluate((el) => getComputedStyle(el, '::before').display)).toBe('none');
    }
    for (const adapter of ['UiTable', 'UiDisclosure']) {
      await expectEdgeRole(page.locator(`[data-react-adapter="${adapter}"]`), 'subtle');
    }
    await select.click();
    const panel = page.locator('.ui-select__popover:visible');
    await expect(panel).toBeVisible();
    await expectEdgeRole(panel, 'elevated', theme === 'dark');
    await page.keyboard.press('Escape');

    const native = checkbox.getByRole('checkbox');
    for (const checked of [true, false]) {
      await native.setChecked(checked);
      await expect(native).toBeChecked({ checked });
      await expect(choice).not.toHaveCSS('box-shadow', /inset/);
      expect(await choice.evaluate((el) => getComputedStyle(el).boxShadow)).toContain(
        shadows.choice,
      );
    }
    await toggle.getByRole('switch').uncheck();
    await expect(track).not.toHaveCSS('box-shadow', /0px 0px 0px [1-9][\d.]*px/);
    const offFill = await track.evaluate((el) => getComputedStyle(el).backgroundColor);
    await toggle.getByRole('switch').check();
    await expect(track).not.toHaveCSS('background-color', offFill);
    await toggle.getByRole('switch').uncheck();
    await radio.evaluate((el) => el.setAttribute('data-neoverse-glass-edge-pass', 'css'));
    await expectGlassRim(radio, '::before');
    await expectSoftRadio(radio, shadows.choice);
    await track.evaluate((el) => el.setAttribute('data-neoverse-glass-edge-pass', 'css'));
    await expect(track).toHaveCSS('box-shadow', /inset/);
    await expect(track).toHaveCSS('backdrop-filter', /blur\(12px\)/);
  });

  test(`Glass fields handle top-layer and reduced-transparency handoffs (${theme})`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    const shadows = await readShadows(page);
    const form = page.locator('[data-text-uncontrolled-form]');
    const input = form.locator('input[name="nativeText"]');
    const checkbox = page.locator('[data-react-adapter="UiCheckbox"]');
    await checkbox.getByRole('checkbox').uncheck();
    const choice = checkbox.locator('.ui-choice__control');
    const number = page.locator('[data-number-fixtures] .ui-input-number:has(input:disabled)');
    const disabled = number.locator('input:disabled');
    await disabled.evaluate((el) => {
      el.setAttribute('data-validation', 'error');
      el.style.setProperty('--neoverse-form-control-validation-error-shadow', '0 0 0 2px red');
    });
    await expect(disabled).toHaveCSS('opacity', '1');
    const validation = await disabled.evaluate((el) => getComputedStyle(el).boxShadow);
    await expect(number).toHaveCSS('box-shadow', shadows.field);
    expect(validation).toContain('rgb(255, 0, 0) 0px 0px 0px 2px');

    const editor = input.locator('..');
    const radio = uncheckedRadio(page);
    for (const [host, plate, rim] of [
      [form, input, editor],
      [checkbox, choice, choice],
      [radio.locator('..'), radio, radio],
    ] as const) {
      await expect(plate).not.toHaveCSS('box-shadow', /inset/);
      await host.evaluate((el: HTMLElement) => {
        el.popover = 'manual';
        el.showPopover();
      });
      await expect(plate).toBeVisible();
      await expectGlassRim(rim, '::before');
      if (plate === radio) {
        await expectSoftRadio(radio, shadows.choice);
      } else if (plate === input) {
        await expect(plate).not.toHaveCSS('box-shadow', /inset/);
      } else {
        const shadow = await choice.evaluate((el) => getComputedStyle(el).boxShadow);
        expect(shadow).toContain(shadows.inset);
      }
      await host.evaluate((el: HTMLElement) => {
        el.hidePopover();
        el.removeAttribute('popover');
      });
      await expectNoLocalRim(rim);
      await expect(plate).not.toHaveCSS('box-shadow', /inset/);
    }
    await form.evaluate((el) =>
      el.style.setProperty('--neoverse-form-control-webgl-shadow', '0 0 5px purple'),
    );
    await expect(input).toHaveCSS('box-shadow', /rgb\(128, 0, 128\) 0px 0px 5px/);
    await input.evaluate((el) => el.setAttribute('data-neoverse-glass-edge-pass', 'css'));
    await expectGlassRim(editor, '::before');
    await expect(input).not.toHaveCSS('box-shadow', /inset|rgb\(128, 0, 128\)/);
    await input.evaluate((el) => el.removeAttribute('data-neoverse-glass-edge-pass'));
    await expectNoLocalRim(editor);
    await expect(input).toHaveCSS('box-shadow', /rgb\(128, 0, 128\)/);
    await form.evaluate((el) => el.setAttribute('data-neoverse-glass-edge-pass', 'css'));
    await expectGlassRim(editor, '::before');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    });
    for (const plate of [input, choice, radio]) {
      await expect(plate).toHaveCSS('backdrop-filter', 'none');
      await expect(plate).toHaveCSS('box-shadow', /inset/);
    }
    await expectNoLocalRim(editor);
  });

  test(`Glass controls retain CSS elevation and consumer overrides without WebGL (${theme})`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await disableWebGL(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    const form = page.locator('[data-text-uncontrolled-form]');
    const input = form.locator('input[name="nativeText"]');
    await expect(input).toBeVisible();
    await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-glass-renderer', 'webgl');
    await expectFieldRims(page, 'css');
    const shadows = await readShadows(page);
    await expect(input.locator('..')).toHaveCSS('box-shadow', shadows.field);
    const radio = uncheckedRadio(page);
    await expectGlassRim(radio, '::before');
    await expectSoftRadio(radio, shadows.choice);
    await form.evaluate((el) =>
      el.style.setProperty('--neoverse-form-control-shadow', '0 0 5px purple'),
    );
    await expect(input).toHaveCSS('box-shadow', /rgb\(128, 0, 128\) 0px 0px 5px/);
    await expect(page.locator('[data-react-adapter="UiDisclosure"]')).toHaveCSS(
      'box-shadow',
      /inset/,
    );
    const slider = page.locator(
      '[data-react-adapter="UiSegmentedControl"] .ui-segmented-control__slider',
    );
    await expect(slider).toHaveCSS('backdrop-filter', /blur\(12px\)/);
    await expect(slider).toHaveCSS('background-image', /linear-gradient/);
    if (theme === 'light') await expect(slider).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
  });
}

test('open selection menus follow live field overrides and return to the page material', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/react-fixture?theme=dark&material=solid&lang=en&contract-fixtures=1');
  for (const selector of ['.ui-combobox', '.ui-multiselect']) {
    const shell = page.locator('[data-selection-fixture]').locator(selector);
    const field = shell.locator('.ui-input');
    const trigger = shell.getByRole('combobox');
    const panel = page.locator('.ui-combobox__popover:visible');
    await expect(field).toHaveCSS('backdrop-filter', 'none');
    await shell.evaluate((el) => el.setAttribute('data-neoverse-material', 'glass'));
    await expectBoundedBlur(field);
    await trigger.press('ArrowDown');
    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await expect(panel).not.toHaveCSS('box-shadow', /inset/);
    await expectGlassRim(panel, '::before');

    await shell.evaluate((el) => el.setAttribute('data-neoverse-material', 'frosted'));
    await expect(panel).toHaveCSS('backdrop-filter', /blur\(36px\)/);
    await expectNoLocalRim(panel);
    await shell.evaluate((el) => el.removeAttribute('data-neoverse-material'));
    for (const surface of [field, panel]) {
      await expect(surface).toHaveCSS('backdrop-filter', 'none');
    }
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
  }
});

test('Glass keeps particle-capture CSS rims and steady hover shadows under WebGL', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/frame?theme=dark&lang=en&material=glass#forms-input');
  await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');

  await page.evaluate(() => {
    const capture = document.createElement('div');
    capture.setAttribute('data-neoverse-particle-capture', '');
    const captured = document.createElement('div');
    captured.id = 'probe-captured-card';
    captured.className = 'ui-card material-role-panel';
    captured.style.cssText = 'width:200px;height:64px';
    capture.append(captured);
    document.body.append(capture);

    const group = document.createElement('div');
    group.id = 'probe-group';
    group.className = 'material-role-group';
    group.dataset.surface = 'auto';
    group.style.cssText = 'width:200px;height:48px;margin-top:16px';
    document.body.append(group);
  });

  const captured = page.locator('#probe-captured-card');
  await expect(captured).toHaveCSS('backdrop-filter', /blur\(/);
  await expectGlassRim(captured, '::before');

  const group = page.locator('#probe-group');
  await group.scrollIntoViewIfNeeded();
  const restShadow = await group.evaluate((el) => getComputedStyle(el).boxShadow);
  await group.hover();
  await expect(group).toHaveCSS('box-shadow', restShadow);
});

test('Glass outer shadows paint on ::after outside the backdrop-filter pass', {
  tag: '@desktop-baseline',
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/frame?theme=dark&lang=en&material=glass#foundation-motion');
  await expect(page.locator('html')).toHaveAttribute('data-neoverse-glass-renderer', 'webgl');

  const card = page.locator('[data-motion-token="easings-linear"]').first();
  await expect(card).toBeVisible();
  await expect(card).toHaveCSS('backdrop-filter', /blur\(/);

  const read = () =>
    card.evaluate((el) => ({
      frameShadow: getComputedStyle(el).boxShadow,
      outerShadow: getComputedStyle(el, '::after').boxShadow,
      afterContent: getComputedStyle(el, '::after').content,
    }));
  const rest = await read();
  expect(rest.frameShadow).toBe('none');
  expect(rest.outerShadow).not.toBe('none');
  expect(rest.outerShadow).not.toContain('inset');
  expect(rest.afterContent).not.toBe('none');

  // CSS-edge opt-in keeps outer shadows separated from backdrop-filter as well.
  await card.evaluate((el) => el.setAttribute('data-neoverse-glass-edge-pass', 'css'));
  const cssEdge = await read();
  expect(cssEdge.outerShadow).not.toBe('none');
  expect(cssEdge.frameShadow).toBe('none');
});
