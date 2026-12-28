---
'@neoverse-ui/glass-runtime': minor
---

Expose `surfaceOcclusionProps` for Vue and React containers where only tracked surfaces and occluders can cover Glass edges. The renderer skips hit tests for disjoint surfaces and keeps normal edge masking on overlap.
