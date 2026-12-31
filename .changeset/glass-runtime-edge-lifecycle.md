---
"@neoverse-ui/glass-runtime": patch
---

Release unused WebGL contexts and keep fully suspended edges clear until resume. Preserve DOM clipping, complex corners and foreground occlusion rather than dropping masks. Adapt WebGL1 contours and high-density drawing to device limits. Bound the canvas on long pages, avoid unrelated scroll probes and animation redraws, and resolve modern CSS colors in the surface's color scheme.
