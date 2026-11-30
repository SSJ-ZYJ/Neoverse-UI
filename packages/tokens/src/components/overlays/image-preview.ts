export const imagePreviewCssVariables = {
  scrim: '--neoverse-image-preview-scrim',
  toolbarBackground: '--neoverse-image-preview-toolbar-background',
  toolbarShadow: '--neoverse-image-preview-toolbar-shadow',
  toolbarForeground: '--neoverse-image-preview-toolbar-foreground',
  toolbarGap: '--neoverse-image-preview-toolbar-gap',
  buttonSize: '--neoverse-image-preview-button-size',
  buttonRadius: '--neoverse-image-preview-button-radius',
  stagePadding: '--neoverse-image-preview-stage-padding',
  captionForeground: '--neoverse-image-preview-caption-foreground',
  captionSize: '--neoverse-image-preview-caption-size',
  radius: '--neoverse-image-preview-radius',
} as const;

export type ImagePreviewToken = keyof typeof imagePreviewCssVariables;
