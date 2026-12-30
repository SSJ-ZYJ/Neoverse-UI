export const radiusCssVariables = {
  none: '--neoverse-radius-none',
  xs: '--neoverse-radius-xs',
  sm: '--neoverse-radius-sm',
  md: '--neoverse-radius-md',
  lg: '--neoverse-radius-lg',
  xl: '--neoverse-radius-xl',
  '2xl': '--neoverse-radius-2xl',
  pill: '--neoverse-radius-pill',
  control: '--neoverse-radius-control',
  controlInner: '--neoverse-radius-control-inner',
  controlCompact: '--neoverse-radius-control-compact',
  card: '--neoverse-radius-card',
  panel: '--neoverse-radius-panel',
} as const;

export type RadiusToken = keyof typeof radiusCssVariables;

/** Explicit control sizes stay constant across Continuous and Round renderers. */
export type ControlRadius = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'pill';

/** Keep shape keywords separate from the length-only RadiusToken domain */
export const cornerCssVariables = {
  shape: '--neoverse-corner-shape',
  round: '--neoverse-corner-round',
  continuous: '--neoverse-corner-continuous',
  capsule: '--neoverse-corner-capsule',
} as const;
