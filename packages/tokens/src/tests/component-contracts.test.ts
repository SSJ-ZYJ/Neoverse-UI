import { expect, test } from 'bun:test';
import { cssVariables } from '../index.js';
import { readTokenCss } from './css-helpers.test-support.js';

test('keeps inset component states on shared material roles', async () => {
  const [materialCss, formCss, disclosureCss, proseCss] = await Promise.all([
    readTokenCss('materials/glass.css'),
    readTokenCss('components/forms/form-control.css'),
    readTokenCss('components/display/content/disclosure.css'),
    readTokenCss('components/display/content/prose.css'),
  ]);

  expect(materialCss).toContain('--neoverse-surface-inset-rest-background:');
  expect(materialCss).toContain('--neoverse-surface-inset-hover-background:');
  expect(materialCss).toContain('--neoverse-surface-inset-strong-background:');
  expect(materialCss).toContain('--neoverse-surface-inset-disabled-background:');

  expect(formCss).toContain(
    '--neoverse-form-control-hover-background: var(--neoverse-surface-inset-hover-background);',
  );
  expect(formCss).toContain('--neoverse-surface-inset-disabled-background');
  expect(disclosureCss).toContain(
    '--neoverse-disclosure-hover-fill: var(--neoverse-surface-inset-hover-fill);',
  );
  expect(disclosureCss).toContain('--neoverse-disclosure-edge-active:');
  expect(disclosureCss).toContain(
    '--neoverse-disclosure-open-fill: var(--neoverse-surface-inset-strong-fill);',
  );
  expect(proseCss).toContain(
    '--neoverse-prose-quote-background: var(--neoverse-surface-inset-rest-background);',
  );
  expect(proseCss).toContain('--neoverse-surface-inset-edge-active');
  expect(proseCss).toContain('--neoverse-surface-inset-alternate-fill');
  expect(proseCss).toContain('--neoverse-prose-inline-code-shadow:');
  expect(proseCss).toContain('--neoverse-surface-inset-active-highlight');
});

test('exposes the public skeleton effect tokens', () => {
  expect(cssVariables.components.skeleton.pulseMidOpacity).toBe(
    '--neoverse-skeleton-pulse-mid-opacity',
  );
  expect(cssVariables.components.skeleton.backdropFilter).toBe(
    '--neoverse-skeleton-backdrop-filter',
  );
});

test('keeps immersive scrollbars on shared affordance roles', async () => {
  const css = await readTokenCss('components/surfaces/scrollbar.css');
  expect(css).toContain('var(--neoverse-effect-rail-track)');
  expect(css).toContain('var(--neoverse-effect-rail-thumb)');
  expect(css).toContain('var(--neoverse-effect-rail-thumb-hover)');
  expect(css).toContain('var(--neoverse-effect-rail-thumb-active)');
});

test('resolves every shared control effect strength used by scrollbar states', async () => {
  const css = await readTokenCss('semantic/control-effects.css');
  const definitions = new Set(
    Array.from(css.matchAll(/(--neoverse-effect-strength-\d+)\s*:/g), (match) => match[1]),
  );
  const references = Array.from(
    css.matchAll(/var\((--neoverse-effect-strength-\d+)\)/g),
    (match) => match[1],
  );
  expect([...new Set(references.filter((name) => !definitions.has(name)))]).toEqual([]);
});

test('keeps button surfaces independent of theme accents', async () => {
  const [buttonCss, sharedControlCss] = await Promise.all([
    readTokenCss('components/actions/button.css'),
    readTokenCss('components/actions/shared-control.css'),
  ]);
  const semanticCss = `${buttonCss}\n${sharedControlCss}`;
  const buttonTokens = [
    'primary-background',
    'primary-foreground',
    'primary-border',
    'primary-shadow',
    'primary-hover-background',
    'primary-hover-shadow',
    'primary-active-background',
    'button-edge',
    'button-edge-hover',
    'button-edge-active',
    'button-edge-carrier',
    'button-filter',
    'button-refraction-gradient',
    'button-press-glow',
    'button-edge-refraction-opacity',
    'button-hover-background',
    'button-active-background',
    'button-ghost-active-background',
    'secondary-background',
    'secondary-border',
    'secondary-hover-background',
    'secondary-shadow',
    'secondary-hover-shadow',
    'secondary-filter',
  ];

  for (const token of buttonTokens) {
    const declaration = semanticCss.match(
      new RegExp(`--neoverse-control-${token}:([\\s\\S]*?);`),
    )?.[1];

    expect(declaration).toBeDefined();
    expect(declaration).not.toMatch(/accent-(?:primary|secondary|tertiary)/);
    expect(declaration).not.toMatch(/material-(?:tint|edge-highlight|inner-glow|bloom)/);
  }
});

test('exposes a border token for each semantic tag variant', () => {
  for (const variant of ['info', 'success', 'warning', 'danger'] as const) {
    expect(cssVariables.components.tag[`${variant}Border`]).toBe(
      `--neoverse-tag-${variant}-border`,
    );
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
  expect(codeBlockCss).toContain(
    '--neoverse-code-block-copy-radius: var(--neoverse-radius-control-compact);',
  );
});

test('keeps grouped controls on a compact, shared geometry contract', async () => {
  const [sharedControlCss, controlSurfaceCss, navigationItemCss, segmentedControlCss, motionCss] =
    await Promise.all([
      readTokenCss('components/actions/shared-control.css'),
      readTokenCss('components/surfaces/control-surface.css'),
      readTokenCss('components/navigation/navigation-item.css'),
      readTokenCss('components/navigation/segmented-control.css'),
      readTokenCss('foundation/motion.css'),
    ]);

  expect(sharedControlCss).toContain('--neoverse-control-compact-height: var(--neoverse-space-8);');
  expect(sharedControlCss).toContain(
    '--neoverse-control-compact-radius: var(--neoverse-radius-control-compact);',
  );
  expect(sharedControlCss).toContain('--neoverse-control-compact-line-height: normal;');
  expect(controlSurfaceCss).toContain(
    '--neoverse-control-surface-group-height: var(--neoverse-space-9);',
  );
  expect(controlSurfaceCss).toContain(
    '--neoverse-control-surface-control-height: var(--neoverse-control-compact-height);',
  );
  expect(controlSurfaceCss).toContain(
    '--neoverse-control-surface-segmented-height: var(--neoverse-space-6);',
  );
  expect(controlSurfaceCss).toContain(
    '--neoverse-control-surface-padding: var(--neoverse-space-1);',
  );
  expect(controlSurfaceCss).toContain(
    '--neoverse-control-surface-padding-block: var(--neoverse-control-surface-padding);',
  );
  expect(controlSurfaceCss).toContain(
    '--neoverse-control-surface-padding-inline: var(--neoverse-control-surface-padding);',
  );
  expect(controlSurfaceCss).toContain(
    '--neoverse-control-surface-corner-radius: var(--neoverse-control-corner-radius);',
  );
  expect(controlSurfaceCss).toContain('--neoverse-control-surface-inner-radius: max(');
  expect(controlSurfaceCss).toContain('var(--neoverse-control-surface-boundary-width) -');
  expect(controlSurfaceCss).toContain('--neoverse-control-surface-trailing-radius:');
  expect(controlSurfaceCss).toContain('--neoverse-control-surface-navigation-edge-inset: calc(');
  expect(controlSurfaceCss).toContain('--neoverse-control-surface-divider-height: 1rem;');
  expect(controlSurfaceCss).toContain(
    '--neoverse-control-surface-divider-gap: var(--neoverse-space-0);',
  );
  expect(controlSurfaceCss).toContain(
    '--neoverse-control-surface-indicator-duration: var(--neoverse-motion-state-duration);',
  );
  expect(controlSurfaceCss).toContain(
    '--neoverse-control-surface-indicator-easing: var(--neoverse-motion-state-easing);',
  );
  expect(controlSurfaceCss).toContain('--neoverse-control-surface-trailing-padding');
  expect(navigationItemCss).toContain(
    '--neoverse-navigation-item-height-md: var(--neoverse-control-surface-control-height);',
  );
  expect(navigationItemCss).toContain(
    '--neoverse-navigation-item-padding-block-md: var(--neoverse-space-1);',
  );
  expect(navigationItemCss).toContain('--neoverse-navigation-item-gap: 0.375rem;');
  expect(navigationItemCss).toContain(
    '--neoverse-navigation-item-font-size-md: var(--neoverse-font-size-sm);',
  );
  expect(navigationItemCss).toContain(
    '--neoverse-navigation-item-compact-gap: var(--neoverse-space-1);',
  );
  expect(navigationItemCss).toContain(
    '--neoverse-navigation-item-compact-indicator-inset: var(--neoverse-space-0);',
  );
  expect(navigationItemCss).toContain(
    '--neoverse-navigation-item-indicator-inset: var(--neoverse-space-0);',
  );

  for (const declaration of [
    '--neoverse-control-segmented-inset: 0.25rem;',
    '--neoverse-control-segmented-embedded-inset: var(--neoverse-space-0);',
    '--neoverse-control-segmented-option-min-width-compact: max-content;',
    '--neoverse-control-segmented-option-min-width: 2.5rem;',
    '--neoverse-control-segmented-embedded-option-min-width: var(--neoverse-space-8);',
    '--neoverse-control-segmented-option-height-sm: var(--neoverse-control-surface-control-height);',
    '--neoverse-control-segmented-option-padding-block-sm: 0.2rem;',
    '--neoverse-control-segmented-option-padding-inline-sm: var(--neoverse-space-3);',
    '--neoverse-control-segmented-embedded-option-padding-inline-sm: 0.5rem;',
    '--neoverse-control-segmented-corner-radius: var(--neoverse-radius-pill);',
    '--neoverse-control-segmented-option-radius: var(--neoverse-radius-pill);',
    '--neoverse-control-segmented-rounded-corner-radius: var(--neoverse-control-corner-radius);',
    '--neoverse-control-segmented-rounded-option-radius: max(',
    '--neoverse-control-segmented-slider-duration: var(--neoverse-motion-state-duration);',
    '--neoverse-control-segmented-slider-easing: var(--neoverse-motion-state-easing);',
  ]) {
    expect(segmentedControlCss).toContain(declaration);
  }
  expect(motionCss).toContain(
    '--neoverse-motion-easing-spring-soft: cubic-bezier(0.3, 1.16, 0.48, 1);',
  );
});

test('keeps dark selection states on the same translucent Glass opacity role', async () => {
  const [controls, materials] = await Promise.all([
    readTokenCss('semantic/control-effects.css'),
    readTokenCss('semantic/material-effects.css'),
  ]);
  for (const state of ['', '-hover', '-press']) {
    const name = `--neoverse-effect-choice-selected${state}-fill-dark`;
    const fill = controls.split(`${name}:`)[1]?.split(';')[0];
    expect(fill).toContain('var(--neoverse-glass-selection-opacity, 100%)');
    expect(fill?.trim()).toMatch(/transparent\s*\)$/);
  }
  expect(materials).toContain(
    '--neoverse-glass-selection-opacity: var(--neoverse-effect-strength-28);',
  );
});
