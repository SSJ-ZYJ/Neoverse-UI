export const inputGroupCssVariables = {
  radius: '--neoverse-input-group-radius',
  minHeight: '--neoverse-input-group-min-height',
  addonPaddingInline: '--neoverse-input-group-addon-padding-inline',
  addonBackground: '--neoverse-input-group-addon-background',
  addonForeground: '--neoverse-input-group-addon-foreground',
  addonHoverBackground: '--neoverse-input-group-addon-hover-background',
  addonDisabledForeground: '--neoverse-input-group-addon-disabled-foreground',
  divider: '--neoverse-input-group-divider',
  focusShadow: '--neoverse-input-group-focus-shadow',
  gap: '--neoverse-input-group-gap',
} as const;

export type InputGroupToken = keyof typeof inputGroupCssVariables;
