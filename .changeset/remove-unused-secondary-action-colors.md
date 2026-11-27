---
'@neoverse-ui/tokens': minor
'@neoverse-ui/tailwind': minor
---

Remove the unused secondary action color roles from `cssVariables.color.action` (`secondary`, `secondaryHover`, `secondaryActive`, and `secondaryForeground`), the corresponding `--neoverse-color-action-secondary*` CSS variables, and their Tailwind utilities (`bg-action-secondary*` and `text-action-secondary-foreground`).

Consumers using these names directly must remove them or choose colors for their intended role. Secondary text, secondary accents, and the shared `variant="secondary"` controls are unchanged.
