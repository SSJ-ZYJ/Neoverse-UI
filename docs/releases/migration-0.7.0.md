# Migrating from 0.6.x to 0.7.0

Status: adopted

[Chinese](../zh-CN/releases/migration-0.7.0.md)

**0.7.0 is a release candidate, not an npm release.** Use the
[coordinated versions](release-0.7.0.md#coordinated-versions) to plan the
upgrade. For production, keep the [published 0.6.1 versions](release-0.6.1.md)
until the new packages are available. From 0.5.x, follow the
[0.6.0 guide](migration-0.6.0.md) first.

## Update the dependencies you use

1. After publication, update the adapter and every `@neoverse-ui/*` package
   imported directly by the consumer in one lockfile change. A range such as
   `^0.6.1` does not accept `0.7.0`. An adapter-only project does not need to
   install its transitive dependencies separately.
2. Keep one CSS entry: the adapter's `index.css` or a
   [custom Tailwind CSS 4 build](../../packages/tailwind/README.md#tailwind-css-4),
   not both. Rebuild custom CSS with the matching Tokens and Tailwind versions.
   Update the optional Glass Runtime if the project uses it.
3. Check the resolved dependency tree for overrides that still force the old
   runtime or stylesheet versions. Run the consumer's typecheck and production
   build before reviewing the rendered result.

## Review changed defaults

| If the consumer relies on… | What to change |
| --- | --- |
| A rounded Aurora Glass `UiSurface` cropping its children | Overflow is now visible by default. Set `contentOverflow="clip"` to crop both content and shadow. To keep the shadow, clip only an inner content wrapper. |
| A list animating removal of a `UiTag` | Standalone tags now finish their exit before emitting `remove` (Vue) or calling `onRemove` (React). Put `data-neoverse-managed-exit=""` on the tag when the parent owns the exit. Reduced motion skips the wait. |
| A custom document scrollbar in an embedded browser | `UiScrollbar` defers to the native rail in recognized in-app browsers and mobile WebViews. Set `nativeOnly` for other hosts that need the same behavior. Do not hide the native rail globally in those hosts. |
| Local size animations on controls | `attachLayoutSizeMotion` now watches sizing attributes by default. Use `exclude` for subtrees with their own motion, or `attributes` to replace the watched list. Sidebar items and wrapping navigation rows are excluded by default. |
| Custom material rules for portaled panels | Overlays inherit the opening control's material. Check menus opened inside a local material scope before removing overrides that copied the page theme into the portal. |

`UiScrollbar` refreshes on navigation and document height changes. Keep
`refreshKey` only for explicit invalidation. Inline `scrollbarCriticalCss` in
the server head only for a client-only rail that always hides the native one.
A modal lock hides the custom rail and cancels dragging until the last lock ends.

## Check typed wrappers

- Add `icon-label` to exhaustive `UiSegmentedControl` variant mappings and
  `action-only` to `UiToast` presentation mappings. The latter makes the
  message a button and defaults to no timeout. Pass `resetKey` when a repeated
  announcement needs a fresh timeout.
- `UiPagination.totalPages` is now optional. Keep supplying it for numbered
  pages. For an unknown total, omit it and supply `hasPrevious` and `hasNext`.
  Narrow the optional value before using it in arithmetic.
- For `UiNumberInput` with a controlled `draft`, keep the raw text separate
  from the numeric value. An invalid draft yields `null`; do not replace the
  draft with the last valid number on every edit.

## Replace local workarounds where applicable

- Use `stretch` on `UiSegmentedControl` for equal widths, `wrapLabel` on
  `UiNavigationItem` for long labels and `widthMotionKey` on an inline `UiDock`
  for locale changes. Use `stacked` on `UiTable` with a localized `data-label`
  on each cell for narrow containers.
- For a noninteractive hint, bind `useAnchoredTooltip()` to the trigger and
  `UiTooltipSurface` as shown in the [tooltip guide](../architecture/overlay-contract.md#tooltip-surface).
  Before capturing a page after closing a menu, await `waitForOverlayExit(document)`
  from [Overlay Runtime](../../packages/overlay-runtime/README.md). Capture only
  on `closed`; `open` and `aborted` do not mean the page is clear.
- In embedded Chromium with legacy CSS zoom, call `installCssZoomGeometry(window)`
  from Overlay Runtime before mounting controls, not during server rendering.
  For Glass, use [`surfaceOcclusionProps`](../../packages/glass-runtime/README.md)
  only where tracked surfaces and explicit occluders are the only elements that
  can cover an edge.

## Verify the upgrade

1. In both themes, inspect rounded images, tall Glass panels and dialogs over
   controls. Check that reduced transparency restores opaque fills and forced
   colors retain a visible focus indicator.
2. Remove a tag with and without reduced motion. Confirm one removal per action.
   Switch languages while changing the selected item and check the final label
   and indicator position.
3. Open Image Preview from a thumbnail, close it with Escape and check focus
   and page scroll position. In a WebView, check that the host rail remains usable.
4. If adopting [time entry](../architecture/form-control-contract.md#time-entry),
   bind a string with `v-model` in Vue or `value` and `onValueChange` in React.
   Typed edits can be partial. Confirm that Enter commits the wheel draft as
   `HH:mm` and Escape discards it without changing the previous value.
