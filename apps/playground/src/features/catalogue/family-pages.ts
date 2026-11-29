import type { FamilyId, SpecimenId } from './lab-modules';

/**
 * The single classification source. Order inside each family defines the
 * Explorer and next-page order; a unit test rejects unclassified pages.
 */
export const familyPages = {
  foundations: ['foundation-colors', 'foundation-semantic-colors', 'foundation-typography'],
  'layout-elevation': [
    'layout-shape-spacing',
    'layout-shape-radius',
    'layout-shape-border',
    'layout-shape-shadow',
    'foundation-layout-shape',
  ],
  materials: ['materials-core', 'materials-foundation', 'materials-presets'],
  motion: [
    'foundation-motion',
    'foundation-motion-presence',
    'foundation-motion-playground',
    'foundation-motion-disclosure',
    'foundation-motion-page',
  ],
  actions: ['controls-button', 'controls-icon-button', 'controls-action'],
  forms: [
    'forms-input',
    'forms-textarea',
    'forms-select',
    'forms-checkbox',
    'forms-radio-group',
    'forms-switch',
    'controls-segmented-control',
    'forms-field-states',
  ],
  navigation: [
    'controls-breadcrumb',
    'controls-navigation-item',
    'data-display-tabs',
    'data-display-pagination',
    'dock-component',
  ],
  overlays: [
    'overlays-popover',
    'overlays-dropdown-menu',
    'overlays-context-menu',
    'overlays-dialog',
    'overlays-drawer',
    'status-feedback-tooltip',
  ],
  feedback: [
    'status-feedback-badge',
    'status-feedback-indicator',
    'status-feedback-skeleton',
    'status-feedback-notice',
    'status-feedback-toast',
  ],
  'data-display': [
    'data-display-avatar',
    'data-display-table',
    'data-display-disclosure',
    'data-display-empty-state',
    'data-display-stat-card',
    'data-display-timeline',
    'data-display-step-flow',
  ],
  surfaces: ['materials-surface', 'card-card', 'controls-surface', 'scrollbar-component'],
  content: ['content-code-block', 'content-callout', 'content-divider'],
  terminal: ['terminal-composition'],
  'reading-scenes': [
    'foundation-prose',
    'composition-reading',
    'composition-docs-article-header',
    'composition-docs-navigation-group',
    'composition-docs-toolbar',
    'composition-docs-content-surface',
  ],
  'workspace-scenes': [
    'composition-standard-mode',
    'composition-accessibility-mode',
    'composition-control-cluster',
    'composition-project-card',
    'composition-floating-toolbar',
  ],
  lab: ['lab-consumer-parity', 'giscus-themes'],
} as const satisfies Record<FamilyId, readonly SpecimenId[]>;
