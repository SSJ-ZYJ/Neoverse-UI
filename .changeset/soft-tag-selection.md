---
'@neoverse-ui/tailwind': patch
'@neoverse-ui/vue': patch
'@neoverse-ui/react': patch
---

Give tags a rounded fill and matching semantic text instead of a hard outline. Selection smoothly shifts the label and reveals a dot without moving nearby tags. Reduced motion switches states immediately. Keyboard focus and forced-color cues remain visible.

Standalone tags lift, shrink and fade before firing the remove callback, even inside a staggered entrance. If a parent already handles the exit, set `data-neoverse-managed-exit` on the tag to keep immediate removal requests. SearchBox and MultiSelect fade their clear buttons without delaying value changes or focus restoration.
