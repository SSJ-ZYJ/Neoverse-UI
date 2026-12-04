---
'@neoverse-ui/tailwind': patch
'@neoverse-ui/tokens': patch
---

Limit Disclosure hover and press feedback to the summary chevron. Use one shared Aurora Glass rim for Disclosure, prose details, Input, Textarea, Select, Checkbox, RadioGroup, and Switch instead of combining it with static inset highlights. Preserve the existing backdrop blur, focus and validation feedback, and CSS fallback.

Use the same subtle tint for hover and focus on Glass text fields and Select. Moving the pointer away while the field is focused does not darken its fill. Pressing adds no tint.
