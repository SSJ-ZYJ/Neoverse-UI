---
'@neoverse-ui/react': patch
'@neoverse-ui/vue': patch
---

Keep `UiDialog` open and the input focused when Escape cancels IME composition. After composition ends, Escape dismisses the dialog unless `closeOnEscape` is `false`.
