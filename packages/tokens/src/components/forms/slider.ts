export const sliderCssVariables = {
  trackSize: '--neoverse-slider-track-size',
  trackRadius: '--neoverse-slider-track-radius',
  trackBackground: '--neoverse-slider-track-background',
  trackShadow: '--neoverse-slider-track-shadow',
  fillBackground: '--neoverse-slider-fill-background',
  fillDisabledBackground: '--neoverse-slider-fill-disabled-background',
  thumbSize: '--neoverse-slider-thumb-size',
  thumbBlockSize: '--neoverse-slider-thumb-block-size',
  thumbBackground: '--neoverse-slider-thumb-background',
  thumbShadow: '--neoverse-slider-thumb-shadow',
  tickSize: '--neoverse-slider-tick-size',
  tickBackground: '--neoverse-slider-tick-background',
  verticalLength: '--neoverse-slider-vertical-length',
  labelGap: '--neoverse-slider-label-gap',
  disabledOpacity: '--neoverse-slider-disabled-opacity',
} as const;

export type SliderToken = keyof typeof sliderCssVariables;
