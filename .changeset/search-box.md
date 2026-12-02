---
'@neoverse-ui/tokens': minor
'@neoverse-ui/tailwind': minor
'@neoverse-ui/vue': minor
'@neoverse-ui/react': minor
'@neoverse-ui/overlay-runtime': patch
'@neoverse-ui/motion': patch
---

Add `UiSearchBox` to Vue and React: a controlled search field with an accessible clear button and optional filters in a labeled dropdown. Activate the query field or use the filter button to open it. Clearing the query preserves filter values, and Enter in the query retains native form submission. Search logic and filter state stay with the consumer.

SearchBox, Select, Combobox, MultiSelect, and DatePicker now expand from their anchors and retract to them without leaving the document overlay layer. Reduced motion skips the animated movement.
