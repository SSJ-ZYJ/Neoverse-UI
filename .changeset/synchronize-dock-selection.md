---
"@neoverse-ui/react": patch
"@neoverse-ui/tailwind": patch
"@neoverse-ui/tokens": patch
"@neoverse-ui/vue": patch
---

Move the Dock selection background and indicator together in Vue and React, keeping a single soft edge on the background. Strengthen selected hover feedback in SegmentedControl, Tabs, Pagination, NavigationItem, Sidebar, and Dock without changing the resting fills or blur. With reduced motion, the Dock background and indicator settle immediately on the selected item.

Custom navigation tracks that use the shared selection plate also show hover and press feedback on the selected destination.
