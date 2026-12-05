# Neoverse UI 0.5.0 release record

Status: adopted

Published release record. The release process is [Releasing Neoverse UI](releasing.md);
upgrade steps are in [Migrating to 0.5.0](migration-0.5.0.md).

Published on 2026-12-05. `0.5.0` is a release label, not a version shared by every
package: Tokens, Tailwind and Overlay Runtime reached 0.4.0, Motion and Glass
Runtime reached 0.3.0, Vue and React reached 0.5.0, and Giscus Theme reached 0.2.1.

| Step | Reference |
| --- | --- |
| Candidate merge | [PR #12](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/12) merged `dev` into `main` as `9f40d003` on 2026-12-04. |
| Version packages | [PR #13](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/13) merged as `142a7a2b6ae27a0244a7a93728567d6550e648b6`, whose second parent is the versioned commit `6de127b` (`chore(release): version packages`) on top of `9f40d003`. |
| Release run | [47378982657](https://github.com/SSJ-ZYJ/Neoverse-UI/actions/runs/47378982657) succeeded at `142a7a2b`: release quality, all three Chromium shards, the Glass optical smoke, the Windows gate, packing and `Publish to npm`. |
| Registry | The `Publish to npm` job ran `bun run verify:published` against the official registry without local overrides and succeeded. npm records publication between 04:11 and 04:18 UTC on 2026-12-05. |
| Tags and releases | The eight package tags point to `142a7a2b`; GitHub Releases were created 2026-12-05 04:10 UTC. |

The version PR consumed 171 Changeset records. Release ran its own Chromium, Windows
and SwiftShader verification on `142a7a2b`; Firefox and WebKit interaction smoke ran
on the same tree in six shards each, all successful, and the cross-browser workspace
build was skipped because the verified build was reused.

## Coordinated versions

| Packages | Previous | Published |
| --- | --- | --- |
| Tokens, Tailwind, Overlay Runtime | 0.3.1 | 0.4.0 |
| Motion, Glass Runtime | 0.2.2 | 0.3.0 |
| Vue, React | 0.4.0 | 0.5.0 |
| Giscus Theme | 0.2.0 | 0.2.1 |

## What shipped

- **Three equal materials.** Solid, Frosted and Aurora Glass resolve through
  `data-neoverse-material` scopes and `SurfaceRole` recipes across all seven roles in
  both themes. Frosted uses native CSS `backdrop-filter` with `@supports`,
  `prefers-reduced-transparency` and `forced-colors` degradation.
- **Breaking API changes.** `Material` replaces `MaterialMode`, `SurfaceRole`
  replaces `MaterialSurfaceRole`, and `getSurfaceClass(selection, role)` replaces
  `surfaceClasses` and `materialSurfacePresets`. Automatic markup no longer emits
  `material-auto`, Solid recipe classes or explicit Glass tier classes. The
  temporary M5 Frosted preview tokens and the unused `secondary` action color roles
  were removed.
- **29 new public components.** `UiAvatar`, `UiCodeBlock`, `UiCombobox`, `UiCommand`,
  `UiContextMenu`, `UiDataTable`, `UiDatePicker`, `UiDialog`, `UiDivider`,
  `UiDrawer`, `UiEmptyState`, `UiHoverCard`, `UiImagePreview`, `UiInputGroup`,
  `UiMultiSelect`, `UiNumberInput`, `UiOTPInput`, `UiPagination`, `UiProgress`,
  `UiProse`, `UiScrollArea`, `UiSearchBox`, `UiSidebar`, `UiSlider`, `UiSpinner`,
  `UiTableOfContents`, `UiTabs`, `UiTag` and `UiToast` bring the matrix from 36 to
  65 entries. All 29 enter as Consumer Validation.
- **Cursor-anchored overlays.** Overlay Runtime accepts a `point` anchor, so a
  panel opened at the pointer reuses the same viewport flip, clamping and CSS-zoom
  compensation as an element trigger. `UiContextMenu` builds on it with manual
  popovers for the parent and nested submenu.
- **Page transitions and layout motion.** Motion ships nine zero-experimental page
  transition presets with shared-background preservation, element morphing and
  directional choreography, plus the shared layout-width motion used for language
  switches.
- **Glass Runtime.** Edge repaints pause while the page is hidden, respect the
  frame cap under zoom and resize, share clipping measurements per paint, skip
  scrollports that contain no Glass surface, and allocate no canvas or WebGL
  context on a page whose surfaces all resolve to Solid or Frosted.
- **License.** Every public package switched from MIT to the Star And Thank Author
  License 2.0 (SATA). It has no SPDX identifier, so package metadata records
  `SEE LICENSE IN LICENSE`.

`@neoverse-ui/react` now declares `react-dom` as a peer alongside `react`, because
the context menu portals its panel and submenu into the document body.

## Maturity at publication

The published matrix holds 65 components: 21 Stable and 44 Consumer Validation.
The 21 Stable components are Button, IconButton, Action, Surface, Card,
ControlSurface, Dock, NavigationItem, SegmentedControl, Badge, StatusIndicator,
Notice, Skeleton, the four terminal primitives, StatCard, Timeline, StepFlow and
Scrollbar. `materialMaturity` records `glass: existing`, `solid: existing` and
`frosted: experimental`; Frosted is not promoted by engineering verification.
`reactValidation` records browser-runtime evidence for 58 adapters, with release
visual coverage validated for Breadcrumb and TerminalEcho only and real React
product consumption still pending for all of them.

## Verification boundaries

Automated evidence covers the release gates, both themes, desktop and touch
viewports, reduced motion, reduced transparency, forced colors and the SwiftShader
optical smoke. The following remain outside it:

- Optical appearance of Aurora Glass is accepted manually against
  [Material standards](../architecture/material-standards.md); the browser suite
  samples no pixels.
- Real consumer acceptance is per-component evidence in
  `contracts/component-matrix.json`; a green release run does not promote a
  component's maturity.
- Assistive technology and OS input-method acceptance stay manual.
