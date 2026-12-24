---
"@neoverse-ui/overlay-runtime": minor
"@neoverse-ui/vue": minor
"@neoverse-ui/react": minor
---

Inline `scrollbarCriticalCss` in the server-rendered head to hide the native document rail before a client-only `UiScrollbar` mounts. The overlay now updates its thumb and visibility after navigation and document height changes without a route-specific `refreshKey`.
