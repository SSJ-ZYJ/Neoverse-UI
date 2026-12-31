---
"@neoverse-ui/overlay-runtime": patch
"@neoverse-ui/glass-runtime": patch
---

Reduce stutter when scrolling sidebars. Local scrollbars follow native scrolling when supported, and isolated vertical groups of Glass controls can scroll without redrawing stationary edges. The scrollbar and edge fades no longer repaint the entire Glass scene as they appear or disappear.
