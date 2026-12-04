export const datePickerCssVariables = {
  popoverInlineSize: '--neoverse-date-picker-popover-inline-size',
  popoverPadding: '--neoverse-date-picker-popover-padding',
  headerGap: '--neoverse-date-picker-header-gap',
  daySize: '--neoverse-date-picker-day-size',
  dayRadius: '--neoverse-date-picker-day-radius',
  dayForeground: '--neoverse-date-picker-day-foreground',
  dayMutedForeground: '--neoverse-date-picker-day-muted-foreground',
  dayDisabledForeground: '--neoverse-date-picker-day-disabled-foreground',
  dayHoverBackground: '--neoverse-date-picker-day-hover-background',
  daySelectedBackground: '--neoverse-date-picker-day-selected-background',
  daySelectedForeground: '--neoverse-date-picker-day-selected-foreground',
  todayBorder: '--neoverse-date-picker-today-border',
  weekdayForeground: '--neoverse-date-picker-weekday-foreground',
  navSize: '--neoverse-date-picker-nav-size',
  navRadius: '--neoverse-date-picker-nav-radius',
  footerGap: '--neoverse-date-picker-footer-gap',
  popoverGap: '--neoverse-date-picker-popover-gap',
} as const;

export type DatePickerToken = keyof typeof datePickerCssVariables;
