# Neoverse UI 0.7.0 release candidate

Status: adopted

**Not published to npm.** This candidate adds four Vue and React components
and changes how existing surfaces clip content, tags report removal and embedded
browsers handle scrolling. Start with [Migrating from 0.6.x to 0.7.0](migration-0.7.0.md)
if the consumer customizes those behaviors.

## Coordinated versions

The 80 pending Changesets propose seven minor updates and one patch. The
Version Packages PR determines the final versions and internal dependency ranges.
`0.7.0` identifies the release, not a common version for all eight packages.

| Packages | [Published baseline](release-0.6.1.md) | Candidate |
| --- | --- | --- |
| Tokens, Tailwind, Overlay Runtime | 0.5.1 | 0.6.0 |
| Motion | 0.4.1 | 0.5.0 |
| Glass Runtime | 0.3.2 | 0.4.0 |
| Vue, React | 0.6.1 | 0.7.0 |
| Giscus Theme | 0.2.1 | 0.2.2 |

## New components in both adapters

| Component | When to use it |
| --- | --- |
| `UiTimePicker` | Edit a local 24-hour time by typing or adjusting independent hour and minute columns. Confirm the wheel selection or cancel without changing the value. |
| `UiDistribution` | Show mutually exclusive counts as a ring with a total. For overlapping categories, compare bars against the largest count without summing them. |
| `UiProfileCard` | Present an avatar, status and independent actions without making the whole card clickable. |
| `UiDetailList` | Lay out native term and description groups as rows or a grid, including links and controls in values. |

All four enter **Consumer Validation**. The [component matrix](../architecture/component-contract-matrix.md)
grows from 77 to 81 components: 21 Stable and 60 Consumer Validation. Browser
coverage does not establish real product adoption.

## Changes to existing components

- **Forms and terminals.** `UiNumberInput` can retain invalid text separately
  from the numeric value. `UiFileUpload` can reject an entire batch over the
  file limit and format localized errors. Fields and terminal prompts share
  caret motion. `UiTerminalPrompt` can stay focused and read-only while busy.
- **Navigation and data.** `UiDock` supports stacked links and pending route
  selection. Tabs can label an external panel. Segmented controls can pair
  icons with responsive labels. Tables can stack labeled cells, and pagination
  can show adjacent pages without a known total.
- **Overlays and feedback.** `useAnchoredTooltip` follows the active trigger.
  Context menus and submenus respect reserved viewport edges. Image Preview
  uses the full viewport and returns focus to its thumbnail. Toast can restart
  a timeout for a repeated message or present a single action. `UiSpinner`
  adds `dots`, `bars`, `ripple` and `orbit` alongside the default `ring`.
- **Motion.** Selection indicators follow changing label widths during locale
  switches. `UiPresence` keeps exiting content inert and can fade marked
  foreground content without fading the surface. The [Motion package](../../packages/motion/README.md)
  also adds horizontal drag scrolling with `attachEdgeSpringScroll`.
- **Materials.** Aurora Glass keeps the sides of tall panels visible between
  corner highlights without changing tier blur. Dialogs mask background edges,
  and portaled overlays retain the opening control's material. Frosted tables
  retain blur in Firefox. Giscus buttons and reactions highlight in place.

## Release boundaries

Follow the [release gates](releasing.md#release-gates) for the versioned build.
The Glass optical smoke does not replace [manual optical acceptance](../architecture/material-standards.md#glass-repair-guardrails).
A passing branch build does not establish npm availability; publication requires
[official registry verification](releasing.md#changeset-validation-and-release-completion).
