---
'@neoverse-ui/motion': patch
'@neoverse-ui/tailwind': patch
---

Dock, SegmentedControl, Tabs and Sidebar stretch only the selection background as it moves. The glide takes 10% longer than a spatial transition and releases stretch gently, even when the slider is already on target. Compact Dock selections stay within the outermost links while dragging and reversing direction. Rapid switches continue from the visible position and size under CSS zoom. Reduced motion still lands immediately. Use `selectionReboundEasing` for the same gentle return, limited to 2% of the travel and 1.2 pixels.
