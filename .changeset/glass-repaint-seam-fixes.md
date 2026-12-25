---
"@neoverse-ui/glass-runtime": patch
"@neoverse-ui/motion": patch
"@neoverse-ui/tailwind": patch
---

Fix intermittent stray divider lines and seams on Aurora Glass during hover and page transitions without changing tier body blur. Native page View Transitions now hide the viewport WebGL and chroma canvases from snapshots and repaint on completion. Explicit `data-neoverse-glass-occluder` elements join rectangle tracking between sample points and invalidate cached occlusion on movement; fixed/sticky chrome transform transitions repaint edges, ancestor `clip-path: inset(...)` bounds intersect canvas scissors, and particle-capture clones keep local CSS glass rims. Sampled Glass surfaces no longer toggle outer bloom or inset highlight stacks on hover over live backdrop filters. Pure transform animations on non-surface, non-occluding descendants inside Glass (such as track pucks) no longer keep per-frame edge repaints running; WebGL edge passes only track surface, occluder, and layout-changing motion. Sampled Aurora Glass surfaces now paint outer drop shadows on a `::after` shadow carrier (`inset: 0`, `z-index: -1`) while keeping `inset` hairlines on the frame and tier `backdrop-filter` blur unchanged, preventing Chromium partial-damage strips caused by combining outer box-shadow blur with backdrop blur in one filter pass.
