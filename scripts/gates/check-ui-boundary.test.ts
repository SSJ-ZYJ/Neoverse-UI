import { expect, test } from 'bun:test';
import { disclosureQuery, uiBoundaryIssues } from './check-ui-boundary';

test('reports removed APIs and private styling at their original source lines', () => {
  const examples = [
    ['duplicate-skeleton-material', '@keyframes loading-skeleton {}'],
    ['removed-glass-wrapper', '<UiGlassSurface />'],
    ['material-class-leak', 'class="material-glass-immersive"'],
    ['material-class-leak', 'class="material-role-overlay rounded-panel"'],
    ['material-token-leak', 'color: var(--neoverse-material-solid-focus)'],
    ['glass-runtime-attribute-leak', 'data-neoverse-glass-renderer'],
    ['removed-glass-card-surface', 'surface = "glass-card"'],
    ['removed-typography-token', 'var(--neoverse-typography-body-size)'],
    ['removed-motion-api', 'motionTransitions'],
    [
      'bottom-dock-component-internal-override',
      '.bottom-dock :deep(.ui-navigation-item__label) {}',
    ],
    ['raw-backdrop-filter', '-webkit-backdrop-filter: blur(4px);'],
    ['button-internal-token-override', '--neoverse-control-button-height: 8px;'],
  ] as const;
  const source = examples.map(([, text]) => text).join('\r\n');
  const issues = uiBoundaryIssues('app/Header.vue', source);
  expect(issues).toHaveLength(examples.length);
  for (const [index, [id]] of examples.entries()) {
    expect(issues.some((issue) => issue.startsWith(`app/Header.vue:${index + 1} [${id}]`))).toBe(
      true,
    );
  }
  expect(uiBoundaryIssues('src/Header.tsx', '<UiDock surface="glass-elevated" />')).toEqual([]);
});

test('allows public sampling but still reports private renderer attributes', () => {
  const issues = uiBoundaryIssues(
    'Surface.vue',
    '<UiSurface :data-neoverse-glass-sampling="state" />\n<div data-neoverse-glass-sampling-state data-neoverse-glass-renderer />',
  );
  expect(issues).toEqual([
    expect.stringMatching(/^Surface\.vue:2 .*"data-neoverse-glass-sampling-state"$/),
    expect.stringMatching(/^Surface\.vue:2 .*"data-neoverse-glass-renderer"$/),
  ]);
});

test('reports a glass variable once and still catches a private class on the same line', () => {
  const issues = uiBoundaryIssues(
    'theme.css',
    '.material-glass-subtle { box-shadow: var(--neoverse-material-glass-subtle-shadow); }',
  );
  expect(issues).toHaveLength(2);
  expect(issues).toContainEqual(expect.stringContaining('[material-class-leak]'));
  expect(issues).toContainEqual(expect.stringContaining('[material-token-leak]'));
});

test('a surviving negative Disclosure fallback cannot mask a lost positive query', () => {
  expect(
    disclosureQuery('selector(::details-content) and (not (interpolate-size:allow-keywords))'),
  ).toBe(false);
  expect(disclosureQuery('selector(::details-content) and (interpolate-size:allow-keywords)')).toBe(
    true,
  );
  expect(
    disclosureQuery('(interpolate-size: allow-keywords) and selector(::details-content)'),
  ).toBe(true);
  expect(disclosureQuery('(interpolate-size:allow-keywords) or selector(::details-content)')).toBe(
    false,
  );
});
