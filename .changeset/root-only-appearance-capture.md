---
'@neoverse-ui/motion': minor
---

Allow `animateAppearanceChange` to skip page-wide snapshot isolation with `hasNamedElements: false` when only the root participates in the transition. Keep the language switch mask out of the live page's inherited styles. Segmented theme switches marked with `data-neoverse-appearance-chrome` glide during the page reveal or fade and blend back as the reveal retracts toward them. Without View Transitions they apply the palette once and animate the thumb.
