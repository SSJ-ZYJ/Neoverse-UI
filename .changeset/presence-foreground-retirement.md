---
'@neoverse-ui/motion': minor
'@neoverse-ui/vue': minor
'@neoverse-ui/react': minor
---

Keep leaving presence branches inert and restore interaction on reversal. Vue and React `UiPresence` now settle hidden or reduced-motion exits immediately, accept a `failsafeMs` deadline, and support `contentReveal` to fade marked foreground content without dimming its surface. `UiEmptyState` marks its icon, text and action automatically. Vue `presence()` also guards native transition branches and supports foreground-only motion.
