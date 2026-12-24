export const dockCssVariables = {
  radius: '--neoverse-dock-radius',
  navigationTypeFactor: '--neoverse-dock-navigation-type-factor',
  stacked: {
    itemWidth: '--neoverse-dock-stacked-item-width',
    minHeight: '--neoverse-dock-stacked-min-height',
    iconSize: '--neoverse-dock-stacked-icon-size',
    fontSize: '--neoverse-dock-stacked-font-size',
    gap: '--neoverse-dock-stacked-gap',
    inset: '--neoverse-dock-stacked-inset',
  },
  scale: {
    md: '--neoverse-dock-scale-md',
    lg: '--neoverse-dock-scale-lg',
  },
} as const;

export type DockToken = keyof typeof dockCssVariables;
