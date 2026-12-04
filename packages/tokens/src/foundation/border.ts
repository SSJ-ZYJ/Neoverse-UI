export const borderCssVariables = {
  width: {
    none: '--neoverse-border-width-none',
    thin: '--neoverse-border-width-thin',
    strong: '--neoverse-border-width-strong',
  },
  style: {
    solid: '--neoverse-border-style-solid',
    dashed: '--neoverse-border-style-dashed',
    dotted: '--neoverse-border-style-dotted',
    double: '--neoverse-border-style-double',
    none: '--neoverse-border-style-none',
  },
} as const;

export type BorderWidthToken = keyof typeof borderCssVariables.width;
export type BorderStyleToken = keyof typeof borderCssVariables.style;
