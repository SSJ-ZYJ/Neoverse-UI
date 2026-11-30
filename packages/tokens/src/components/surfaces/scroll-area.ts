export const scrollAreaCssVariables = {
  maxBlockSize: '--neoverse-scroll-area-max-block-size',
  shadowSize: '--neoverse-scroll-area-shadow-size',
  shadowColor: '--neoverse-scroll-area-shadow-color',
  headerBackground: '--neoverse-scroll-area-header-background',
  headerPaddingBlock: '--neoverse-scroll-area-header-padding-block',
  headerPaddingInline: '--neoverse-scroll-area-header-padding-inline',
  radius: '--neoverse-scroll-area-radius',
} as const;

export type ScrollAreaToken = keyof typeof scrollAreaCssVariables;
