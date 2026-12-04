export const multiselectCssVariables = {
  fieldGap: '--neoverse-multiselect-field-gap',
  fieldPaddingBlock: '--neoverse-multiselect-field-padding-block',
  fieldPaddingInline: '--neoverse-multiselect-field-padding-inline',
  tagMaxInlineSize: '--neoverse-multiselect-tag-max-inline-size',
  clearSize: '--neoverse-multiselect-clear-size',
  clearForeground: '--neoverse-multiselect-clear-foreground',
  clearHoverBackground: '--neoverse-multiselect-clear-hover-background',
} as const;

export type MultiselectToken = keyof typeof multiselectCssVariables;
