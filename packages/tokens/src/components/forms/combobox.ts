export const comboboxCssVariables = {
  popoverGap: '--neoverse-combobox-popover-gap',
  popoverMaxBlockSize: '--neoverse-combobox-popover-max-block-size',
  optionMinHeight: '--neoverse-combobox-option-min-height',
  optionPaddingBlock: '--neoverse-combobox-option-padding-block',
  optionPaddingInline: '--neoverse-combobox-option-padding-inline',
  optionRadius: '--neoverse-combobox-option-radius',
  optionHoverBackground: '--neoverse-combobox-option-hover-background',
  optionActiveBackground: '--neoverse-combobox-option-active-background',
  optionSelectedForeground: '--neoverse-combobox-option-selected-foreground',
  optionDescriptionForeground: '--neoverse-combobox-option-description-foreground',
  emptyForeground: '--neoverse-combobox-empty-foreground',
  toggleSize: '--neoverse-combobox-toggle-size',
  toggleForeground: '--neoverse-combobox-toggle-foreground',
  clearForeground: '--neoverse-combobox-clear-foreground',
} as const;

export type ComboboxToken = keyof typeof comboboxCssVariables;
