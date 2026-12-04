export const spinnerCssVariables = {
  size: {
    sm: '--neoverse-spinner-size-sm',
    md: '--neoverse-spinner-size-md',
    lg: '--neoverse-spinner-size-lg',
  },
  strokeWidth: '--neoverse-spinner-stroke-width',
  duration: '--neoverse-spinner-duration',
  foreground: '--neoverse-spinner-foreground',
  track: '--neoverse-spinner-track',
  gap: '--neoverse-spinner-gap',
  labelForeground: '--neoverse-spinner-label-foreground',
} as const;

export type SpinnerToken = keyof typeof spinnerCssVariables;
