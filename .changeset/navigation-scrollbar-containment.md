---
'@neoverse-ui/tailwind': patch
'@neoverse-ui/overlay-runtime': patch
'@neoverse-ui/vue': patch
'@neoverse-ui/react': patch
---

Prevent navigation controls and segmented controls from creating unexpected horizontal or cascaded vertical scrollbars. Contain touch hit-area pseudo-elements and bare slider track bleed within each component's own box, keep tab lists inside outer grid tracks while scrolling internally, keep breadcrumb boxes within their parent's inline-end edge, and bind vertical scrollbars only for vertical navigation lists and menus.
