---
"@neoverse-ui/vue": patch
"@neoverse-ui/react": patch
---

Keep the last two characters of one- to four-character Han names in `UiAvatar` initials, so a three- or four-character name reads by its given name. Shorter names stay whole, other names keep the existing initials rule, and an explicit `fallback` still overrides both.
