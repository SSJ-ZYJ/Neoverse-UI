export const dataTableCssVariables = {
  toolbarGap: '--neoverse-data-table-toolbar-gap',
  selectionWidth: '--neoverse-data-table-selection-width',
  sortGlyphSize: '--neoverse-data-table-sort-glyph-size',
  stickyBackground: '--neoverse-data-table-sticky-background',
  emptyPaddingBlock: '--neoverse-data-table-empty-padding-block',
  footerGap: '--neoverse-data-table-footer-gap',
  pageSize: '--neoverse-data-table-page-size',
  pageRadius: '--neoverse-data-table-page-radius',
  pageHoverBackground: '--neoverse-data-table-page-hover-background',
  summaryForeground: '--neoverse-data-table-summary-foreground',
} as const;

export type DataTableToken = keyof typeof dataTableCssVariables;
