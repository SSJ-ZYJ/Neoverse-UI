import { expect, test } from 'bun:test';
import { readTokenCss } from './css-helpers.test-support.js';

test('keeps inset component states on shared material roles', async () => {
  const [formCss, disclosureCss, proseCss] = await Promise.all([
    readTokenCss('components/forms/form-control.css'),
    readTokenCss('components/display/content/disclosure.css'),
    readTokenCss('components/display/content/prose.css'),
  ]);

  expect(formCss).toContain(
    '--neoverse-form-control-hover-background: var(--neoverse-surface-inset-hover-background);',
  );
  expect(formCss).toContain('--neoverse-surface-inset-disabled-background');
  expect(disclosureCss).toContain(
    '--neoverse-disclosure-hover-fill: var(--neoverse-surface-inset-hover-fill);',
  );
  expect(disclosureCss).toContain(
    '--neoverse-disclosure-open-fill: var(--neoverse-surface-inset-strong-fill);',
  );
  expect(proseCss).toContain(
    '--neoverse-prose-quote-background: var(--neoverse-surface-inset-rest-background);',
  );
  expect(proseCss).toContain('--neoverse-surface-inset-edge-active');
  expect(proseCss).toContain('--neoverse-surface-inset-alternate-fill');
  expect(proseCss).toContain('--neoverse-surface-inset-active-highlight');
});

test('keeps immersive scrollbars on shared affordance roles', async () => {
  const css = await readTokenCss('components/surfaces/scrollbar.css');
  for (const role of ['track', 'thumb', 'thumb-hover', 'thumb-active']) {
    expect(css).toContain(`var(--neoverse-effect-rail-${role})`);
  }
});

test('keeps button surfaces independent of theme accents', async () => {
  const [buttonCss, sharedControlCss] = await Promise.all([
    readTokenCss('components/actions/button.css'),
    readTokenCss('components/actions/shared-control.css'),
  ]);
  const surfaces = /--neoverse-control-(?:primary|secondary|button(?!-accent-))-[\w-]+:[^;]+;/g;
  for (const css of [buttonCss, sharedControlCss]) {
    const declarations = css.match(surfaces);
    expect(declarations).not.toBeNull();
    for (const declaration of declarations ?? []) {
      expect(declaration).not.toMatch(/accent-(?:primary|secondary|tertiary)/);
      expect(declaration).not.toMatch(/material-(?:tint|edge-highlight|inner-glow|bloom)/);
    }
  }
});

test('derives each nested radius from its owner contour and inset', async () => {
  const [tabsCss, disclosureCss, overlayCss, formCss, codeBlockCss] = await Promise.all([
    readTokenCss('components/navigation/tabs.css'),
    readTokenCss('components/display/content/disclosure.css'),
    readTokenCss('components/overlays/overlay.css'),
    readTokenCss('components/forms/form-control.css'),
    readTokenCss('components/display/content/code-block.css'),
  ]);

  expect(tabsCss).toContain('--neoverse-tabs-tab-radius: max(');
  expect(tabsCss).toContain('var(--neoverse-tabs-list-boundary-width)');
  expect(disclosureCss).toContain('--neoverse-disclosure-summary-radius: max(');
  expect(disclosureCss).toContain('var(--neoverse-disclosure-padding)');
  expect(overlayCss).toContain('--neoverse-overlay-item-radius: max(');
  expect(overlayCss).toContain('var(--neoverse-overlay-menu-padding)');
  expect(formCss).toContain('--neoverse-input-step-radius: max(');
  expect(formCss).toContain(
    '--neoverse-select-option-radius: var(--neoverse-overlay-item-radius);',
  );
  expect(codeBlockCss).toContain('--neoverse-code-block-language-tab-radius: max(');
});

test('shares compact height and selection motion across grouped controls', async () => {
  const [surface, navigation, segmented] = await Promise.all([
    readTokenCss('components/surfaces/control-surface.css'),
    readTokenCss('components/navigation/navigation-item.css'),
    readTokenCss('components/navigation/segmented-control.css'),
  ]);

  expect(surface).toContain(
    '--neoverse-control-surface-control-height: var(--neoverse-control-compact-height);',
  );
  expect(navigation).toContain(
    '--neoverse-navigation-item-height-md: var(--neoverse-control-surface-control-height);',
  );
  expect(segmented).toContain(
    '--neoverse-control-segmented-option-height-sm: var(--neoverse-control-surface-control-height);',
  );
  for (const role of ['duration', 'easing']) {
    const value = `var(--neoverse-motion-state-${role})`;
    expect(surface).toContain(`--neoverse-control-surface-indicator-${role}: ${value};`);
    expect(segmented).toContain(`--neoverse-control-segmented-slider-${role}: ${value};`);
  }
});

test('keeps dark selection states on the same translucent Glass opacity role', async () => {
  const controls = await readTokenCss('semantic/control-effects.css');
  for (const state of ['', '-hover', '-press']) {
    const name = `--neoverse-effect-choice-selected${state}-fill-dark`;
    const fill = controls.split(`${name}:`)[1]?.split(';')[0];
    expect(fill).toContain('var(--neoverse-glass-selection-opacity, 100%)');
    expect(fill?.trim()).toMatch(/transparent\s*\)$/);
  }
});
