---
'@neoverse-ui/glass-runtime': patch
---

Skip Glass edge repaints when a scrollport nested inside a Glass surface contains no Glass surface or occluder. The scrolled content cannot move the parent perimeter, so rapid sidebar and panel scrolling no longer redraw every stationary rim on the fixed canvas and no longer flashes the top chrome.