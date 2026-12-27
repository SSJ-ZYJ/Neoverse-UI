/** Arrange native term and description groups in rows or an adaptive grid */
export type DetailListVariant = 'rows' | 'grid';

/** Align terms with text baselines or the centers of richer values */
export type DetailListAlign = 'baseline' | 'center';

/** Map detail list roles to their CSS variables */
export const detailListCssVariables = {
  rowGap: '--neoverse-detail-list-row-gap',
  pairGap: '--neoverse-detail-list-pair-gap',
  gridGap: '--neoverse-detail-list-grid-gap',
  gridMinWidth: '--neoverse-detail-list-grid-min-width',
  termForeground: '--neoverse-detail-list-term-foreground',
  insetBackground: '--neoverse-detail-list-inset-background',
  insetPadding: '--neoverse-detail-list-inset-padding',
  insetRadius: '--neoverse-detail-list-inset-radius',
} as const;

/** Identify a detail list CSS variable by role */
export type DetailListToken = keyof typeof detailListCssVariables;
