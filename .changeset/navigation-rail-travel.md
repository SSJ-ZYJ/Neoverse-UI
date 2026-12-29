---
'@neoverse-ui/tailwind': patch
'@neoverse-ui/motion': patch
'@neoverse-ui/react': patch
'@neoverse-ui/vue': patch
---

Keep the navigation marker attached to the moving selection background during Sidebar drags, route changes and table of contents updates. ControlSurface now moves both together when `navigationIndicator` is enabled, including between items of different widths. Navigation markers use the system highlight color in forced colors mode.
