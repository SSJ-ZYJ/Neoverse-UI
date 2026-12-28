---
"@neoverse-ui/tokens": patch
"@neoverse-ui/tailwind": patch
---

Keep blurred outer shadows off Aurora Glass segmented wells and text fields to prevent stray lines during partial repaints in Chromium. Text fields and Select keep their elevation on the surrounding shell, with focus and validation feedback on the control. Fixed-header scroll panels keep their bottom fade at the end of the list instead of behind the header.
