/**
 * Hashes that must paint the docs canvas before the browser entry loads.
 * The inline startup script cannot import the catalogue (it would pull Vue and
 * the component chunks into the shell), so this small cache is checked against
 * `labModules`/`labSpecimens` by the playground unit suite.
 */
export const docsCanvasHashes = [
  'foundation-colors',
  'foundation-semantic-colors',
  'foundation-typography',
  'layout-shape-spacing',
  'layout-shape-radius',
  'layout-shape-border',
  'layout-shape-shadow',
  'foundation-layout-shape',
  'materials-core',
  'materials-foundation',
  'materials-presets',
  'foundation-motion',
  'foundation-motion-page',
  'content-code-block',
  'content-callout',
  'content-divider',
  'foundation-prose',
  'composition-reading',
  'composition-docs-article-header',
  'composition-docs-navigation-group',
  'composition-docs-content-surface',
  'composition-standard-mode',
  'composition-accessibility-mode',
  'lab-consumer-parity',
  'giscus-themes',
] as const;
