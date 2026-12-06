---
"@neoverse-ui/overlay-runtime": patch
---

Clip `UiImagePreview` shared-element open and close flights against higher-stacked sticky and fixed chrome (such as sticky headers and sub-navigation rails) so returning thumbnails do not paint over site headers, and fall back to a modal fade when the origin thumbnail is fully occluded.
