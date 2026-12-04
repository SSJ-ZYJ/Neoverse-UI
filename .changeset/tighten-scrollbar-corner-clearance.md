---
'@neoverse-ui/tokens': patch
'@neoverse-ui/tailwind': patch
---

Tighten the immersive scrollbar's rounded-corner clearance. The default track margin now reserves an 8px end gap for card-sized corners, and rounded containers derive half their fitted radius instead of reserving the full 16px corner. ScrollArea derives the inset from `--neoverse-scroll-area-radius`; drawers and the Design Lab stage use their fitted panel radius; the Design Lab panel body keeps an 8px top gap because its block-end margin already clears the panel's bottom corner. The thumb still travels the rail without the oversized top and bottom gaps that made scrolling read as detached. Horizontal rails follow the same rule.