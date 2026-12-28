---
'@neoverse-ui/overlay-runtime': patch
'@neoverse-ui/tailwind': patch
'@neoverse-ui/vue': patch
'@neoverse-ui/react': patch
---

Hide `UiScrollbar` and cancel active drags while a dialog, modal drawer or image preview locks the document. The rail resumes at the current page position after the last lock closes or unmounts, without changing native scrollbar preferences or scrolling inside the overlay.
