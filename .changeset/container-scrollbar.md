---
'@neoverse-ui/overlay-runtime': minor
'@neoverse-ui/tailwind': minor
'@neoverse-ui/tokens': minor
'@neoverse-ui/giscus-theme': patch
'@neoverse-ui/vue': patch
'@neoverse-ui/react': patch
---

Use `UiScrollbar` on documents and local containers, with vertical, horizontal or both rails. Pass a scrollable element as `target`, `null` while it mounts, or omit `target` for the document. Scrollable components now use the same overlay rails without reserving layout space.

Preformatted terminal lines, prompts and recorded commands now use independent horizontal overlay scrollbars. The standalone Giscus themes leave comment field scrollbars to the browser.

Breaking change: remove `.scrollbar-immersive` from your markup. Use `UiScrollbar` for a styled overlay or keep the browser default. Remove native-only overrides for `railInset`, `trackMargin`, `thumbMinLength`, `thumbBorderWidth` and `thumbHoverBorderWidth` from `cssVariables.components.scrollbar.immersive` and their corresponding CSS variables.
