export const commandCssVariables = {
  inlineSize: '--neoverse-command-inline-size',
  maxBlockSize: '--neoverse-command-max-block-size',
  panelPadding: '--neoverse-command-panel-padding',
  inputHeight: '--neoverse-command-input-height',
  listPadding: '--neoverse-command-list-padding',
  optionPaddingBlock: '--neoverse-command-option-padding-block',
  optionPaddingInline: '--neoverse-command-option-padding-inline',
  optionRadius: '--neoverse-command-option-radius',
  optionActiveBackground: '--neoverse-command-option-active-background',
  optionSelectedForeground: '--neoverse-command-option-selected-foreground',
  groupForeground: '--neoverse-command-group-foreground',
  emptyForeground: '--neoverse-command-empty-foreground',
  shortcutForeground: '--neoverse-command-shortcut-foreground',
} as const;

export type CommandToken = keyof typeof commandCssVariables;
