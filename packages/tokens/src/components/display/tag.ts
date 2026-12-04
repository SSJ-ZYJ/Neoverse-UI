export const tagCssVariables = {
  removeSize: '--neoverse-tag-remove-size',
  removeRadius: '--neoverse-tag-remove-radius',
  removeForeground: '--neoverse-tag-remove-foreground',
  infoBorder: '--neoverse-tag-info-border',
  successBorder: '--neoverse-tag-success-border',
  warningBorder: '--neoverse-tag-warning-border',
  dangerBorder: '--neoverse-tag-danger-border',
  hoverBackground: '--neoverse-tag-hover-background',
  activeBackground: '--neoverse-tag-active-background',
  selectedRing: '--neoverse-tag-selected-ring',
  selectedBackground: '--neoverse-tag-selected-background',
  disabledOpacity: '--neoverse-tag-disabled-opacity',
  pressScale: '--neoverse-tag-press-scale',
} as const;

export type TagToken = keyof typeof tagCssVariables;
