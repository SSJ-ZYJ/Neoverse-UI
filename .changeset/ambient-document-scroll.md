---
"@neoverse-ui/glass-runtime": patch
"@neoverse-ui/tailwind": patch
---

Measure nearby Glass surfaces during document scrolling and reuse unobstructed fixed edges. Tall Glass cards around inherited tables retain their tint while scrolling and restore backdrop sampling at rest. Paint the document gradients once on a fixed layer; use `data-neoverse-ambient="none"` on `body` to supply your own background and pseudo-element.
