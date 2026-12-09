---
"@neoverse-ui/motion": patch
"@neoverse-ui/react": patch
"@neoverse-ui/tailwind": patch
"@neoverse-ui/vue": patch
---

Follow a held horizontal drag across Tabs and activate the nearest enabled tab on release, with the selection marker tracking the pointer and reduced motion keeping direct dragging. SegmentedControl now cancels the native click that follows a drag even when the engine retargets it to the origin option, so the released selection stays snapped instead of springing back.