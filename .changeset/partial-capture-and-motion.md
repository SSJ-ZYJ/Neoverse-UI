---
'@neoverse-ui/motion': minor
'@neoverse-ui/glass-runtime': patch
'@neoverse-ui/tailwind': minor
---

Theme reveals accept viewport coordinates as well as elements. Root-attribute size motion tracks newly mounted targets without animating content updates.

A page-only snapshot can keep stationary Glass edges visible with `suspend({ exclude: page })`. Set `data-neoverse-glass-sampling="paused"` on an individual Glass surface to temporarily use its opaque fallback during capture.
