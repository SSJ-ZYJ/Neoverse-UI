---
'@neoverse-ui/tailwind': patch
'@neoverse-ui/overlay-runtime': patch
---

Keep scrollbar drag targets clear of sidebar links, menu items, selection lists, command results and calendar years without resizing rows when the thumb hides. Use `ui-scrollbar-gutter` on custom interactive scrollports for the same clearance.

Keep replacement scrollports mountable when a Vue component switches views, including the year-to-month transition in the date picker.
