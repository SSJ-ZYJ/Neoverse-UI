export const sidebarCssVariables = {
  inlineSize: '--neoverse-sidebar-inline-size',
  collapsedInlineSize: '--neoverse-sidebar-collapsed-inline-size',
  paddingBlock: '--neoverse-sidebar-padding-block',
  paddingInline: '--neoverse-sidebar-padding-inline',
  gap: '--neoverse-sidebar-gap',
  headerGap: '--neoverse-sidebar-header-gap',
  toggleSize: '--neoverse-sidebar-toggle-size',
  toggleRadius: '--neoverse-sidebar-toggle-radius',
  toggleHoverBackground: '--neoverse-sidebar-toggle-hover-background',
  background: '--neoverse-sidebar-background',
  borderColor: '--neoverse-sidebar-border-color',
  radius: '--neoverse-sidebar-radius',
} as const;

export type SidebarToken = keyof typeof sidebarCssVariables;
