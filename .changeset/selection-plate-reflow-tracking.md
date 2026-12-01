---
"@neoverse-ui/motion": patch
---

Keep the shared selection plate on its item while a reflow animation runs inside the track. An expanding disclosure above the active entry used to move the item without a size or attribute change, so the plate kept the geometry it measured at the start of the run and settled away from the selection. The plate now follows every frame of a running size animation, keeps its spatial transition for selection changes and paint-only transitions, and restores the transition when the animation ends.
