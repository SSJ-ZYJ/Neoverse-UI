---
"@neoverse-ui/motion": minor
"@neoverse-ui/tailwind": minor
"@neoverse-ui/vue": minor
"@neoverse-ui/react": minor
---

Add `attachSelectionPlate` to Motion and apply it to `UiSidebar` and `UiTableOfContents` in Vue and React. One selected background now moves between active entries with the shared spatial motion instead of repainting each item. Selections marked with `data-neoverse-selection-group` reset at the destination when they cross a group boundary instead of travelling over group headers. `UiSidebar` exposes `navigationIndicator` (default true). Reduced motion and forced colors keep the static selected state.