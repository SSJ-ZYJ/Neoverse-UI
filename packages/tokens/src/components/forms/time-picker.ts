export const timePickerCssVariables = {
  inlineSize: '--neoverse-time-picker-inline-size',
  rowHeight: '--neoverse-time-picker-row-height',
  selectedBackground: '--neoverse-time-picker-selected-background',
  edgeBlur: '--neoverse-time-picker-edge-blur',
} as const;

export type TimePickerToken = keyof typeof timePickerCssVariables;
