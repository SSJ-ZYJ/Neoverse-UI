---
"@neoverse-ui/tailwind": patch
---

Reduce flicker and missing text when scrolling dense Vue and React lists. Table bodies now use Solid for automatic controls while row stripes, dividers, and hover feedback keep the table's material. Add `ui-solid-content` to a panel or each card in a grid to keep its backdrop without blurring every control. Explicit child material scopes still take precedence, and nested Aurora Glass surfaces keep using the shared renderer for their edges.
