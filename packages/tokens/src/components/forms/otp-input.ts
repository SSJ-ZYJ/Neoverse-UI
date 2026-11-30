export const otpInputCssVariables = {
  cellSize: '--neoverse-otp-cell-size',
  cellBlockSize: '--neoverse-otp-cell-block-size',
  gap: '--neoverse-otp-gap',
  separatorGap: '--neoverse-otp-separator-gap',
  cellRadius: '--neoverse-otp-cell-radius',
  cellBackground: '--neoverse-otp-cell-background',
  cellHoverBackground: '--neoverse-otp-cell-hover-background',
  cellFocusBackground: '--neoverse-otp-cell-focus-background',
  cellDisabledBackground: '--neoverse-otp-cell-disabled-background',
  cellForeground: '--neoverse-otp-cell-foreground',
  cellShadow: '--neoverse-otp-cell-shadow',
  cellFocusShadow: '--neoverse-otp-cell-focus-shadow',
  cellFontSize: '--neoverse-otp-cell-font-size',
  separatorForeground: '--neoverse-otp-separator-foreground',
} as const;

export type OtpInputToken = keyof typeof otpInputCssVariables;
