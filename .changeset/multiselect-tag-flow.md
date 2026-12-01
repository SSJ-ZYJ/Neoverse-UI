---
'@neoverse-ui/tailwind': patch
'@neoverse-ui/vue': patch
'@neoverse-ui/react': patch
---

Keep MultiSelect tag changes in motion without layout jumps: new tags fade in, removed tags fade in their original slot, and the retained tags and input glide to their new positions while the field height follows a changed wrap. Reduced motion places every change immediately.