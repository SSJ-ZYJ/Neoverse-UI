---
'@neoverse-ui/overlay-runtime': patch
'@neoverse-ui/vue': patch
'@neoverse-ui/react': patch
---

Keep `UiHoverCard` in the document overlay layer so floating toolbars, media players, toasts, and modal surfaces at a higher layer stay above it; the portal still escapes clipped and transformed triggers.
