---
"@neoverse-ui/tokens": minor
"@neoverse-ui/tailwind": minor
"@neoverse-ui/vue": minor
"@neoverse-ui/react": minor
"@neoverse-ui/motion": patch
---

Add a `stacked` appearance to `UiCodeBlock` in Vue and React. With multiple language variants, the tabs move into their own underline strip above a second row carrying the title and copy control; `inline` remains the default single-row header. The active marker (the underline in `stacked`, the background plate in `inline`) moves between tabs with the shared spatial motion instead of switching instantly. Reduced motion keeps a static marker. The appearance is inert for a single language, and tab semantics, keyboard navigation, and copying are unchanged.