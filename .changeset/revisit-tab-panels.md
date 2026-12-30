---
'@neoverse-ui/vue': patch
'@neoverse-ui/react': patch
---

Allow `UiTabs` to start without a selected panel by passing `null` as `modelValue` in Vue or `value` in React. Use `@reselect` or `onReselect` to return from a detail view when the reader activates the current tab again.
