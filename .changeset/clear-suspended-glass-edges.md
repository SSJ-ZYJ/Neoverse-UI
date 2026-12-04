---
'@neoverse-ui/glass-runtime': patch
---

Clear transitioning WebGL edges during `suspend()` and add `suspend({ exclude })` so whole-page route slides keep stationary chrome painted without leaving ghosted card rims across the viewport.
