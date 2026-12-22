---
"@neoverse-ui/motion": patch
"@neoverse-ui/react": patch
"@neoverse-ui/tailwind": patch
"@neoverse-ui/vue": patch
---

Add `shape="pill"` to `UiDock` for a capsule-shaped shell, navigation items, and moving selection. The default `shape="rounded"` keeps all three rounded rectangles. Use Sidebar for vertical navigation.
A single ghost icon button with `surface="none"` in the trailing slot shares the Dock surface without a separate tray.

Drag the selection with a mouse or touch in Dock, Sidebar, Tabs, and SegmentedControl. The selection follows the pointer and glides once to the nearest enabled destination or choice on release, without bounce. Dock and Sidebar activate their existing links without owning route state; Sidebar limits dragging to the current group and preserves scrolling from inactive rows. Reduced motion keeps direct dragging and skips the settling glide.
`@neoverse-ui/motion` exports `attachControlSurfaceIndicator` and `ControlSurfaceIndicatorOptions` for the shared Dock/ControlSurface marker and selection geometry; `SelectionIndicatorOptions` and `SelectionPlateOptions` accept `draggable` (and `SelectionIndicatorOptions.optionSelector`). Tabs render dedicated tabpanels and Dock/Sidebar use native links for destinations.
