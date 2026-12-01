---
'@neoverse-ui/tokens': patch
'@neoverse-ui/tailwind': patch
'@neoverse-ui/vue': patch
'@neoverse-ui/react': patch
---

Redesign ScrollArea with one clipped surface that follows the active material, a full-width fixed header, and inset native scrollbars. The height limit covers both the header and content, and overflow cues stay at the edges of the scrolling content.

Glass and Frosted soften every edge that has more content with progressive blur and fade, including the bottom and horizontal edges. The fixed header has no hard divider in those materials. Solid, reduced transparency, and forced colors retain a crisp divider and the original overflow cues.

All four fades use the same depth measured from the content edge, independently of native scrollbar placement. The scroll region uses its visible header as its default accessible name, or “Scroll area” when no header is provided. Set `ariaLabel` for a custom or localized name.