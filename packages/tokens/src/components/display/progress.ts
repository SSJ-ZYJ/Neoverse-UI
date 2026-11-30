export const progressCssVariables = {
  trackSize: {
    sm: '--neoverse-progress-track-size-sm',
    md: '--neoverse-progress-track-size-md',
    lg: '--neoverse-progress-track-size-lg',
  },
  trackRadius: '--neoverse-progress-track-radius',
  trackBackground: '--neoverse-progress-track-background',
  trackShadow: '--neoverse-progress-track-shadow',
  fillBackground: '--neoverse-progress-fill-background',
  fillSuccess: '--neoverse-progress-fill-success',
  fillWarning: '--neoverse-progress-fill-warning',
  fillDanger: '--neoverse-progress-fill-danger',
  indeterminateDuration: '--neoverse-progress-indeterminate-duration',
  circularSize: {
    sm: '--neoverse-progress-circular-size-sm',
    md: '--neoverse-progress-circular-size-md',
    lg: '--neoverse-progress-circular-size-lg',
  },
  circularStroke: {
    sm: '--neoverse-progress-circular-stroke-sm',
    md: '--neoverse-progress-circular-stroke-md',
    lg: '--neoverse-progress-circular-stroke-lg',
  },
  labelGap: '--neoverse-progress-label-gap',
  labelForeground: '--neoverse-progress-label-foreground',
  disabledOpacity: '--neoverse-progress-disabled-opacity',
} as const;

export type ProgressToken = keyof typeof progressCssVariables;
