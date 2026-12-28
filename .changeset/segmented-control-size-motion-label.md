---
"@neoverse-ui/vue": patch
"@neoverse-ui/react": patch
"@neoverse-ui/tailwind": patch
---

Mark `UiSegmentedControl` text option labels with `data-neoverse-size-motion-label` (`.ui-segmented-control__label`) so layout size motion keeps labels on one line without height jumps during locale or label width changes, while preserving narrow-container wrapping at rest.
