---
"@neoverse-ui/tokens": patch
"@neoverse-ui/tailwind": patch
"@neoverse-ui/vue": minor
"@neoverse-ui/react": minor
"@neoverse-ui/glass-runtime": patch
"@neoverse-ui/overlay-runtime": patch
---

Polish the current item in Table of Contents, Tag styling, and disabled control feedback. Progress and Slider share a lighter track palette and an Aurora Glass treatment. Slider adds drag feedback and supports continuous values, a native input ID, and accessible value text. Code Block aligns its header, presents language variants as keyboard-operable tabs, and confirms copying with a success field and animated check.

Applications can supply their own Code Block language icons through the Vue `language-icon` slot or the React `renderLanguageIcon` prop.

Labeled dividers keep their captions clear of the rule and retain the selected line pattern in either orientation.

Table of Contents adds a refined rail outline and optional bulleted and numbered outlines through the shared `appearance` prop.

Slider dragging updates the blue fill without resizing the track or waking Glass edge sampling; preview zoom applies at most one intermediate value per frame. Formative error, warning, and success rings are slightly thicker without changing field geometry. Code Block collapse follows the shared spatial motion instead of jumping between heights.

Hover Card panels stay above clipped previews and transformed containers, including in browsers without native popovers.
