---
"@neoverse-ui/motion": patch
"@neoverse-ui/tailwind": patch
"@neoverse-ui/vue": patch
"@neoverse-ui/react": patch
---

Keep touch targets from overlapping adjacent options in Tabs, SegmentedControl, Dock, and Sidebar. Dragging now moves focus without showing a keyboard ring, and keyboard navigation restores visible focus.

Keep pressed feedback visible during touch gestures, including underline Tabs and reduced-motion SegmentedControl. Tabs show only the moving highlight during a drag. SegmentedControl accepts releases inside the expanded touch target instead of snapping back at the button edge.
