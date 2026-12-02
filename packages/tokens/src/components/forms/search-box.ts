/** CSS Variable names for SearchBox layout */
export const searchBoxCssVariables = {
  gap: '--neoverse-search-box-gap',
  iconSize: '--neoverse-search-box-icon-size',
  clearInset: '--neoverse-search-box-clear-inset',
} as const;

/** Named SearchBox layout tokens */
export type SearchBoxToken = keyof typeof searchBoxCssVariables;
