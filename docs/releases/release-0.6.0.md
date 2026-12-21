# Neoverse UI 0.6.0 release record

Status: adopted

Published release record. The release process is [Releasing Neoverse UI](releasing.md);
upgrade steps are in [Migrating to 0.6.0](migration-0.6.0.md).

Published on 2026-12-09. `0.6.0` is a release label, not a version shared by every
package: Tokens, Tailwind and Overlay Runtime reached 0.5.0, Motion reached 0.4.0,
Glass Runtime reached 0.3.1, Vue and React reached 0.6.0, and Giscus Theme stayed
at 0.2.1.

| Step | Reference |
| --- | --- |
| Preparation | [PR #14](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/14) merged `dev` into `main` as `eda9b25e`; follow-up [PR #16](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/16) merged as `757bcaa3`. |
| Version packages | [PR #15](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/15) merged as `65adec17f55d68c017c59c133e92366d78237340` (`chore(release): version packages`) on top of `757bcaa3`. |
| Release run | [48250198415](https://github.com/SSJ-ZYJ/Neoverse-UI/actions/runs/48250198415) succeeded at `65adec17`: release quality, Chromium shards, the Glass optical smoke, the Windows gate, packing and `Publish to npm`. |
| Registry | The `Publish to npm` job ran `bun run verify:published` against the official registry without local overrides and succeeded. npm records publication between 07:48 and 07:50 UTC on 2026-12-09. |
| Tags and releases | Seven package tags point to `65adec17f55d68c017c59c133e92366d78237340`; GitHub Releases were created 2026-12-09 07:47 UTC. `@neoverse-ui/giscus-theme` was unchanged. |
| History | [PR #17](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/17) merged `dev` history into `main` as `77060f87` after publication. |

The version PR consumed 19 Changeset records.

## Coordinated versions

| Packages | Previous | Published |
| --- | --- | --- |
| Tokens, Tailwind, Overlay Runtime | 0.4.0 | 0.5.0 |
| Motion | 0.3.0 | 0.4.0 |
| Glass Runtime | 0.3.0 | 0.3.1 |
| Vue, React | 0.5.0 | 0.6.0 |
| Giscus Theme | 0.2.1 | 0.2.1 (unchanged) |

## What shipped

- **CSS-first layout system.** `UiGrid`, `UiGridItem`, `UiStack`, `UiContainer`,
  `UiSplitPane` and `UiAppShell` cover responsive alignment, distribution,
  wrapping, container queries, resizable keyboard-accessible split panes and
  shell side-region placement, with aspect-ratio, sticky and responsive
  visibility utilities. No public API was removed; the release is additive.
- **Declarative motion.** `UiReveal`, `UiStagger` and `UiCollapse` wrap SSR-safe
  `attachScrollReveal` and `applyMotionStagger`, with `attachScopedLayoutReflow`,
  `useScopedLayoutReflow`, `useSharedElementTransition` (`sharedElementAttrs`)
  and `useLayoutWidthMotion` in both adapters.
- **12 new public components.** `UiAppShell`, `UiGrid`, `UiGridItem`,
  `UiSplitPane`, `UiStack`, `UiContainer`, `UiReveal`, `UiStagger`, `UiCollapse`,
  `UiTree`, `UiCarousel` and `UiFileUpload` bring the matrix from 65 to 77
  entries. All 12 enter as Consumer Validation.
- **Image Preview flight.** The live image animates between an optional
  thumbnail and the modal in both directions, with a theme-aware Glass toolbar,
  dismissal on empty canvas, clipping against sticky and fixed chrome, and a
  return-arrow reset icon.
- **Date Picker inline navigation.** Choose a year, then a month and day in one
  dialog using a local depth transition; selected dates use a soft accent and
  commit as soon as they are chosen.
- **Interaction and optical refinements.** Switch keeps one canvas-rendered
  Glass edge, appearance cutouts preserve ancestor zoom, closed disclosure
  content leaves the optical scene, Escape restores focus without a keyboard
  ring, pointer presses clear stale focus rings, Tabs and SegmentedControl
  cancel drag-following clicks, and the terminal prompt restores caret gliding.

## Maturity at publication

The published matrix holds 77 components: 21 Stable and 56 Consumer Validation.
The 21 Stable components are unchanged from 0.5.0. `materialMaturity` records
`glass: existing`, `solid: existing` and `frosted: experimental`.
`reactValidation` records browser-runtime evidence for 61 adapters, with release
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
