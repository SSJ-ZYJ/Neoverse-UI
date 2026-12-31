---
"@neoverse-ui/glass-runtime": patch
---

Skip unnecessary hit tests as disjoint Glass cards and Docks move. Recheck edge masks when ordinary overlays move, scroll, or change stacking order without requiring `surfaceOcclusionProps`.
