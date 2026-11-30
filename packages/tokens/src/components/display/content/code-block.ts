export const codeBlockCssVariables = {
  copySize: '--neoverse-code-block-copy-size',
  copyRadius: '--neoverse-code-block-copy-radius',
  languageTabsDivider: '--neoverse-code-block-language-tabs-divider',
  copyForeground: '--neoverse-code-block-copy-foreground',
  copyHoverBackground: '--neoverse-code-block-copy-hover-background',
  copyCopiedForeground: '--neoverse-code-block-copy-copied-foreground',
  toolbarGap: '--neoverse-code-block-toolbar-gap',
  collapsedMaxBlockSize: '--neoverse-code-block-collapsed-max-block-size',
  toggleBackground: '--neoverse-code-block-toggle-background',
  toggleForeground: '--neoverse-code-block-toggle-foreground',
  toggleHoverBackground: '--neoverse-code-block-toggle-hover-background',
} as const;

export type CodeBlockToken = keyof typeof codeBlockCssVariables;
