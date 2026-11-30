export const hoverCardCssVariables = {
  maxInlineSize: '--neoverse-hover-card-max-inline-size',
  padding: '--neoverse-hover-card-padding',
  radius: '--neoverse-hover-card-radius',
  triggerRadius: '--neoverse-hover-card-trigger-radius',
  contentGap: '--neoverse-hover-card-content-gap',
} as const;

export type HoverCardToken = keyof typeof hoverCardCssVariables;
