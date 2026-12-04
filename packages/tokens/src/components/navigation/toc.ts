/** Select the visual outline of a table of contents */
export type TableOfContentsAppearance = 'rail' | 'bulleted' | 'numbered';

export const tableOfContentsCssVariables = {
  gap: '--neoverse-toc-gap',
  linkPaddingBlock: '--neoverse-toc-link-padding-block',
  linkPaddingInline: '--neoverse-toc-link-padding-inline',
  indent: '--neoverse-toc-indent',
  radius: '--neoverse-toc-radius',
  foreground: '--neoverse-toc-foreground',
  hoverForeground: '--neoverse-toc-hover-foreground',
  hoverBackground: '--neoverse-toc-hover-background',
  activeForeground: '--neoverse-toc-active-foreground',
  activeBackground: '--neoverse-toc-active-background',
  guideColor: '--neoverse-toc-guide-color',
  railWidth: '--neoverse-toc-rail-width',
  markerWidth: '--neoverse-toc-marker-width',
  bulletSize: '--neoverse-toc-bullet-size',
  fontSize: '--neoverse-toc-font-size',
  lineHeight: '--neoverse-toc-line-height',
} as const;

export type TableOfContentsToken = keyof typeof tableOfContentsCssVariables;
