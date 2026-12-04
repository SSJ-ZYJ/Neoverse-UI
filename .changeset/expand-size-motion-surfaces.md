---
'@neoverse-ui/motion': patch
'@neoverse-ui/vue': patch
'@neoverse-ui/react': patch
---

Extend layout size motion (`data-neoverse-size-motion` and `data-neoverse-size-motion-label`) beyond compact controls to `UiCard`, visible `UiSurface` containers (`surface !== 'none'`), `UiStatCard`, `UiEmptyState`, `UiNotice`, `UiTag`, `UiTable`, `UiDataTable`, `UiTimeline`, `UiProgress`, `UiSpinner`, `UiDivider`, `UiInputGroup`, `UiSearchBox`, `UiBreadcrumb`, `UiStepFlow`, `UiTableOfContents`, `UiTooltipSurface`, and inline trigger buttons (`UiPopover`, `UiDropdownMenu`, `UiHoverCard`), while keeping layout-only `surface="none"` surfaces and scoped owners like `UiTerminalSurface` opted out. Scope `attachLayoutSizeMotion` single-line label locks to each label's nearest owning target (`label.closest(targets) === element`) so resizing an outer card or surface never clips descendant control labels.
