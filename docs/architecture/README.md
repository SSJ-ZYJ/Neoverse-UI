# Architecture

Status: adopted

[Chinese documentation](../zh-CN/README.md)

## Workspace principles

The repository is a Bun workspace. Public-package dependencies use explicit SemVer ranges that match the registry contract, while Bun links matching local workspaces during development; root scripts call package scripts in dependency order rather than relying on a task orchestrator. Published packages are ESM-only. TypeScript packages emit declarations and source maps, while CSS packages publish generated files from `dist`.

## Package boundaries and maturity

| Package / app | Maturity | Boundary |
| --- | --- | --- |
| `@neoverse-ui/tokens` | Stable | Framework-agnostic CSS Variables, token-name maps, and surface preset contracts |
| `@neoverse-ui/tailwind` | Stable | Tailwind v4 semantic theme and shared component selectors |
| `@neoverse-ui/motion` | Stable | CSS motion aliases and reduced-motion policy |
| `@neoverse-ui/overlay-runtime` | Consumer Validation | Framework-agnostic top-layer positioning, tracking, and dismiss runtime |
| `@neoverse-ui/glass-runtime` | Consumer Validation | Optional Glass edge rendering with WebGL and CSS fallback |
| `@neoverse-ui/vue` | Consumer Validation | Vue 3 SFC integration |
| `@neoverse-ui/react` | Consumer Validation | React 19 adapters for consumer-validated shared components |
| `@neoverse-ui/giscus-theme` | Published 0.2.0 | Standalone light/dark Giscus theme CSS |
| `apps/playground` | Consumer Validation | Design Lab, frame route, and browser e2e fixtures |

The dependency direction is:

```text
tokens -> tailwind
tokens -> motion
overlay-runtime -> vue
overlay-runtime -> react
tokens + tailwind + motion + overlay-runtime -> vue
tokens + tailwind + motion + overlay-runtime -> react
tokens + tailwind + motion + overlay-runtime + vue + react -> playground
glass-runtime -> playground (optional enhancement)
```

Vue and React are intended to share Token names, Tailwind foundation, Material values, Motion aliases, accessibility expectations, and API semantics. They are not expected to share Vue or React component source code.

## Tokens

`@neoverse-ui/tokens` owns the raw CSS Variable contract and TypeScript names. The source is layered so theme mapping stays separate from reusable roles:

```text
packages/tokens/src/
  index.ts  css-variables.ts
  foundation/   primitives.css  geometry.css  typography.css  layout.css  motion.css  fonts.css  + TS maps
  semantic/     semantic.css    effects.css   surface-effects.css  control-effects.css  + TS maps
  materials/    glass.css       solid.css     frosted.css     material.ts  glass-material.ts  surface-presets.ts
  components/   component-variables.ts + domain folders (actions, display, feedback, forms, navigation, overlays, surfaces, terminal)
  themes/       light.css       dark.css
  tests/        unit and CSS variable contract tests
```

The TypeScript `cssVariables` map composes foundation domains from `src/foundation/`, semantic roles from `src/semantic/`, material maps from `src/materials/`, and one token map per component from the domain directories under `src/components/`. The CSS build emits `@neoverse-ui/tokens/css` in order: primitives, semantic roles, foundation layers, light mapping, component defaults, then the canonical dark mapping.

Tokens defines Material, Surface Role, and explicit surface selections. Both
adapters emit the same unresolved role. Tailwind selects a Solid, Frosted, or
Aurora Glass recipe from the nearest valid DOM scope. The optional edge runtime
enhances positively eligible Glass surfaces only. Portaled overlays reuse the
invocation scope without a provider. See [material selection](material-standards.md#shared-material-selection).

## Tailwind Foundation

`@neoverse-ui/tailwind` imports the token and Motion CSS, maps semantic values through Tailwind v4 `@theme inline`, and exposes the component selector facade. Shared material surface recipes live in `src/materials/*.css` and component CSS is grouped by domain under `src/components/<domain>/*.css`; `copy-theme.ts` flattens them for the generated package entries. The package does not own application source paths.

The foundation provides semantic utilities such as `bg-surface-raised`, `text-primary`, `border-subtle`, `rounded-control`, `shadow-card`, and `ring-focus`. Business source is checked for accidental primitive color, radius, and shadow utilities.

The [hover feedback classes](../../packages/tailwind/README.md#hover-feedback) expose the
same link plate as Breadcrumb, underline as Prose, and quiet wash as menu rows
without requiring component markup. These are CSS behaviors, not adapters.
Quiet controls share hover capability, disabled and press rules with custom
rows. A control can paint the resulting color directly or place it behind
its content to preserve a material fill. Selected dates, tabs and tree rows
keep their selection instead of replacing it with a transient wash.
The Hover feedback page (`foundation-hover`) in Motion demonstrates all three
on native elements without navigating away. The copyable HTML, Nuxt and
React examples retain normal link navigation.

### Package entries

| Entry | Contents |
| --- | --- |
| `.` / `./index.css` | Compiled zero-config consumer bundle: Tailwind utilities over the Vue/React `src` trees + the theme |
| `./theme.css` | Semantic theme + Material utilities (source of the compiled bundle) |
| `./components.css` | Component selector facade flattened from `src/materials/*.css` and `src/components/<domain>/*.css` |
| `./prose.css` | Standalone `.neoverse-prose` content semantics for headings, lists, definitions, code, quotes, tables, disclosures, and inline reading states; reading width remains a separate layout role |

The playground-only compiled bundle is emitted as `dist/playground.css` and is not exported; the package does not own application source paths — the compiled entry exists only so consumers without their own Tailwind build still receive a complete utility set.

## Vue components

`@neoverse-ui/vue` contains the current Vue 3 SFC components:

```text
UiButton
UiIconButton
UiAction
UiBreadcrumb
UiNavigationItem
UiSegmentedControl
UiTableOfContents
UiSidebar
UiControlSurface
UiDock
UiSurface
UiCard
UiProse
UiCodeBlock
UiCheckbox
UiRadioGroup
UiSwitch
UiField
UiInput
UiTextarea
UiSelect
UiNumberInput
UiSlider
UiInputGroup
UiSearchBox
UiOTPInput
UiCombobox
UiMultiSelect
UiDatePicker
UiTimePicker
UiFileUpload
UiPopover
UiDialog
UiDrawer
UiToast
UiDropdownMenu
UiHoverCard
UiImagePreview
UiCommand
UiContextMenu
UiTable
UiDisclosure
UiTabs
UiAvatar
UiPagination
UiEmptyState
UiBadge
UiStatusIndicator
UiNotice
UiTooltipSurface
UiSkeleton
UiProgress
UiSpinner
UiTag
UiDivider
UiDataTable
UiTree
UiCarousel
UiScrollbar
UiScrollArea
UiPresence
UiReveal
UiStagger
UiCollapse
UiGrid
UiGridItem
UiSplitPane
UiStack
UiContainer
UiAppShell
UiTerminalSurface
UiTerminalLine
UiTerminalTranscript
UiTerminalPrompt
UiTerminalEcho
UiStatCard
UiDistribution
UiProfileCard
UiDetailList
UiTimeline
UiStepFlow
```

The adapters compose Tailwind classes and preserve native interaction.
`UiAction` defaults to an anchor and accepts a framework link renderer.
`UiNavigationItem` owns current-page semantics and selection feedback, not route
state; its default `surface="none"` lets the surrounding chrome own the plane.
Its marker follows the bottom and start edges around the corner, keeping its
stroke thin when placement changes.
Set `wrapLabel` to let a long label wrap and grow the row beyond its minimum
height. The default truncates the label; compact items keep their accessible
text without displaying it. Add `ui-navigation-selection-track--accent` to a
`ui-navigation-selection-track` for a soft accent fill shared by its links
and moving plate. A hidden plate does not extend the scroll range.
`UiSurface` is the generic material primitive; `UiCard` adds standard card
radius and padding. Button, Card, ControlSurface, SegmentedControl, and Dock
default to `surface="auto"`; see their [shared recipes](material-standards.md#solid-material).

`UiProfileCard` places custom status and actions beside profile text. In `responsive`
mode it switches to a portrait layout at the `lg` layout container breakpoint.
Use `ui-profile-avatar` with `data-tone` for a matching avatar preview.
`UiDetailList` accepts native term/value groups in rows or a grid. Apply
`ui-section-title` to the heading itself to give a leading SVG an icon plate;
`ui-section-title--success` and `ui-section-title--neutral` change its tone
without changing the heading level. `UiDistribution` renders named counts
as a ring for parts of one total or bars for overlapping categories.
`UiTable` updates row highlights immediately when a pointer crosses rows.
Data can wrap in a narrow column. Place a compact `UiButton` or `UiAction`
directly in a cell to keep its label on one line.
Inside a card, set `glassNesting="inherit"` on `UiTable` to leave backdrop
sampling and the outer shadow to the card. Headers, striping, selection, and
horizontal scrolling stay local to the table.

For a simple table, `stacked` switches to a list of labeled rows when the
table container is at most 48rem wide. Supply a localized `data-label` on each
cell and keep the corresponding `<th scope="col">` in the table header for
assistive technology. Mark an optional trailing action cell with
`data-table-action`. Without `stacked`, narrow tables scroll horizontally.

When the server returns a cursor rather than a total, omit `totalPages` on
`UiPagination`. Set `page`, `hasPrevious` and `hasNext` from the response.
Only the two adjacent actions and the current page label appear. The caller
maps page changes to cursors and resets the page when filters change. Pass
`totalPages` for direct access to numbered pages.

SegmentedControl keeps its roving tab stop on the checked option while focus
is outside the group. Text options share the available width and stay on one
line, using the side padding before clipping. Put long groups in a horizontal
scroll strip to keep every label readable. Set `stretch` to fill the container
with equal-width options.
The thumb adjusts to each option's width without stretching past it.
When translated labels resize the row, SegmentedControl and Tabs keep the
selection aligned with the same option. Choosing another option still slides
the selection to its new position.
On press, all thumb shapes scale uniformly around their center. The pill
press token controls both axes. Selection and keyboard interaction remain
available with `surface="none"`. ControlSurface owns grouped chrome and trailing separation.
`hoverMode="static"` holds the surface steady as descendants hover, and
`edgeMode="local"` keeps the surface and its descendants on CSS edges.
Dock specializes that composition for floating navigation. Routing, destination state,
icons, and trailing controls stay consumer-owned. With `navigationIndicator`
enabled, ControlSurface and Dock move the active background and indicator
together. Only Dock adds horizontal drag gestures. The background has one
soft boundary and a distinct hover tint for each material without changing the
resting tint, blur, or indicator position. With reduced motion, both settle
directly on the destination.
The shared indicator divides out CSS `zoom` and ancestor `scale` to commit
geometry in the group's layout pixels. `UiStatusIndicator` leaves live-region
announcements to the caller.

`UiDock` arranges a small set of links and optional trailing actions in one
horizontal row. `shape="rounded"` (default) gives the shell, navigation items,
and moving selection rounded rectangles; `shape="pill"` makes all three
capsules. Tab navigation follows DOM order. For static output, set
`navigationIndicator` to `false` to keep each item's own active styling.
Use `UiSidebar` for vertical navigation.

With `layout="inline"` (default), the icon sits beside the label.
Pass `compact` to both Dock and its navigation items to collapse the row
around the icons. The active plate follows the links as their widths change.
Pass `widthMotionKey` for other label changes such as a language switch.
Use `layout="stacked"` for bottom navigation. Each `UiNavigationItem` shows
its icon above its label, and a single plate marks the current item without
an underline. Keep the label visible by leaving the item's `compact` off.
Stacked links use the same density at both scales and grow together when text wraps.
The row fits its container up to the preferred width of all links and gaps.
Set a width on the Dock to divide the available space equally, or set
`--neoverse-dock-stacked-item-width` to budget for an extra destination.
The page owns positioning, breakpoints, safe-area padding and scroll clearance.

## React components

The current source of `@neoverse-ui/react` provides the same components listed above, including consumer-driven navigation, feedback, terminal, presentation and scrollbar adapters. This is a source inventory, not an assertion that every adapter has real React product acceptance; see [framework parity](framework-parity.md) and the [published baseline](../releases/release-0.6.1.md).

React adapters share the same Tailwind component selectors, Surface presets, native interaction semantics, and accessibility expectations as Vue. Canonical Shared and Consumer Driven remain distinct maturity tracks even where both adapters now exist. `UiAction` supports `asChild` routing composition, `UiBreadcrumb` exposes a custom item renderer seam, and `UiDock` shares ControlSurface's navigation indicator while leaving navigation content and active state to the consumer. Native controls preserve refs and platform attributes. Form controls share the state and accessibility rules documented in [`form-control-contract.md`](./form-control-contract.md). Top-layer controls share the positioning and dismiss rules documented in [`overlay-contract.md`](./overlay-contract.md).

Framework parity is declared in `contracts/framework-parity.json` and validated by `scripts/gates/check-framework-parity.ts`. The contract covers public components, shared option/item structures, and shared literal unions, including Consumer Driven adapters. Framework-native binding names are normalized explicitly—for example Vue `modelValue` maps to React `value`/`checked`, while Vue `readonly` maps to React `readOnly`. This parity does not promote maturity or replace real consumer evidence. The React Runtime Fixture is checked against `component-matrix.json` rather than a handwritten component list, so a newly runtime-validated adapter cannot silently miss browser coverage.

### Table of contents appearance

`UiTableOfContents` shares one `appearance` prop in Vue and React. `rail`
(default, retained as the compatibility identifier) has no structural guide or
entry markers. `bulleted` adds filled root and hollow nested bullets; `numbered`
adds entry numbers. All three compose `UiNavigationItem` with a start indicator
and the same moving selection plate as Sidebar. Hover, press, focus, and
selection follow the navigation item's material and motion. The outline owns
level indentation, wrapping, native anchors, `aria-current="location"`, and
`maxLevel`. When a link targets an existing section, selection follows the
reading position during the scroll instead of jumping ahead to the destination.
Customize row feedback through the shared navigation item tokens.

### Selection and navigation responsibilities

- Use `UiSegmentedControl` to set one value, such as choosing a list or grid for
  the same collection. Its checked state belongs to a radio group, not a panel.
  With `variant="icon-label"`, icons and text appear side by side when they
  fit. In narrower groups the icons keep their accessible names, and options
  without an icon keep their text. For an animation that starts at the selected
  button, use `@option-select` in Vue or `onOptionSelect` in React. It receives
  `(value, button)` on user selection; the value binding still receives only
  the value.
- Use `UiTabs` to switch between named content panels on the current page.
  Each tab controls a panel and participates in arrow-key navigation.
- Use `UiDock` for a horizontal row of direct destinations and optional
  trailing actions.
- Use `UiSidebar` for vertical navigation that can group, scroll, and collapse
  as part of an application layout, with separate header and footer content.
  The brand slot reserves space for avatar shadows and focus rings without
  shifting the collapse button.

Pressing the current selection shrinks its background to 95% around the
center without scaling the label, icon or hit area. This applies to segmented
controls, standard, pill and card tabs, stacked Dock, pagination and inline code
language tabs. Selections with a bottom or leading marker, including Sidebar
and Table of Contents, keep their size. Reduced motion skips the scale change.

Mouse and touch drags move the selection with the pointer. SegmentedControl,
Tabs, and Dock drag horizontally; Sidebar drags vertically. Start a navigation
drag on the current item with the shared indicator enabled. The nearest
enabled option activates once on release. Unequal tabs and segments change
their painted width without resizing the layout box during a drag. The plate
lengthens along the direction of travel and relaxes when the pointer stops.
On release it carries forward motion toward the destination, or eases in from
rest after a pause. The leading edge settles first and the trailing edge
catches up in one small rebound, bounded by travel and edge clearance.
The track, labels, icons and Dock marker do not stretch.
In a compact Dock, dragging stops at the outermost links. An interrupted
glide stays within the same bounds even when the Dock is scaled.
Releasing off the side of the track or canceling restores the committed
selection. Reduced motion keeps direct dragging and immediate press feedback
but skips the settling glide. Underline Tabs thicken the marker during a press or drag. A drag
moves focus to the destination without showing a keyboard ring. Keyboard
navigation restores visible focus and remains available without dragging.

### Sidebar navigation selection

`UiSidebar` aligns expanded navigation rows to the start and centers compact
icons in the collapsed rail. The collapse button stays reachable below the
brand when space is narrow. `navigationIndicator` (default true) moves one
background and its marker together between active `UiNavigationItem` children. Mark category
wrappers with `data-neoverse-selection-group`; a selection that crosses one of
those boundaries resets at the destination instead of travelling over group
headers. Setting it to `false` restores the per-item selected paint. Both
adapters share the same layout and preserve the static selection under reduced
motion or forced colors.
Dragging stays within the current group and its visible rows. Touch scrolling
can start on inactive rows and other parts of the navigation area.
When the active item changes or the navigation area shrinks, Sidebar scrolls
its own list just enough to expose the current row. This does not move focus
or scroll the document. An ordinary render does not undo manual scrolling.

### Loading indicators

In Vue and React, `UiSpinner` accepts `variant="ring"` (default), `dots`,
`bars`, `ripple`, or `orbit`. The glyph and optional `label` stay together
inline. Set `block` to center them across the available width. Without a
visible label, use `ariaLabel` for the status announcement. Reduced motion
keeps each glyph visible without animation.

Set `color` and `labelColor` independently with CSS colors, including `var()`
references. Omit them for theme defaults. `duration` sets one animation cycle
in milliseconds; omitted or nonpositive values use `--neoverse-spinner-duration`
(900 ms by default). For example, `<UiSpinner variant="orbit" color="teal" label="Syncing" />`
works in both adapters.

### Tabs appearance

In Vue and React, `UiTabs` uses `variant` for geometry and the selection marker:

| Value | Use |
| --- | --- |
| `standard` (default) | Compact track with a moving filled selection |
| `underline` | Open row with a fine divider. Tabs share the available width so the accent line reaches either end. |
| `pill` | Rounded track and a moving selection pill |
| `card` | Borderless track with rounded top corners and a rounded-top selection flush on its squared bottom edge |

`underline` leaves the parent surface visible in every material. The other
variants paint their track and selection in the nearest `data-neoverse-material`
scope. Tabs do not expose a `surface` prop.
In Aurora Glass, `standard` and `pill` tracks keep the shared directional edge
and material hairline instead of a flat component border, so the track stays
visible without replacing the surface's optical rim.

Changing the variant or the local material preserves the selected value,
keyboard navigation, and tab-to-panel associations. Switching a tab replaces
the panel content in place without replaying an entrance fade or animating the
Tabs root box size. Arrow keys reveal off-screen tabs within the track.

Without `stretch`, `standard` and `pill` size to their labels in auto grid columns
and centered flex rows. Use `stretch` to fill the row and share space according
to label width. Labels keep their text when the row is too narrow; the track then
scrolls horizontally.
On touch screens, the extra hit area ends within the gap or track padding.

With no panel content, Tabs omits the empty panel. For a panel outside Tabs,
give each option a unique `id` and pass the external panel's ID as `panelId`.
Set `role="tabpanel"` on that panel and bind `aria-labelledby` to the active
option's ID. Derive both IDs from a per-instance `useId()` prefix for stable
server rendering. With internal content, Tabs manages the association itself.

Pass `null` as `modelValue` (Vue) or `value` (React) when no panel is current.
The first enabled tab stays reachable by keyboard. Omitting the value still
selects the default or first enabled tab. Activating the current tab by click,
Enter or Space emits `reselect` in Vue or calls `onReselect` in React with its
value, without reporting a value change.

### Tree, carousel, file upload, and content folding

- `UiTree` implements the WAI-ARIA TreeView contract (`role="tree"`,
  `role="treeitem"`, `role="group"`, roving `tabindex`, arrow/Home/End/Enter/Space/
  `*` sibling-expand, and single-character typeahead) with controlled or uncontrolled
  `expandedIds` and `selectedIds`, optional hierarchy lines (`showLines`), and
  single/multiple/none selection modes in both Vue and React. Expanding or
  collapsing a branch animates its height unless reduced motion is requested.
  Closing descendants stop accepting input immediately. Toggling a branch
  keeps keyboard focus on its tree item without changing the selection.
- `UiCarousel` uses CSS scroll-snap (`scroll-snap-type`) with touch/pointer swipe
  synchronization, prev/next controls, pagination indicators, RTL-aware keyboard
  navigation, configurable `slidesPerView`, and optional autoplay that pauses on
  hover, focus, hidden documents, and `prefers-reduced-motion: reduce`.
  With `loop`, Next on the last page returns to the first page and Previous
  on the first returns to the last. Intermediate scroll positions do not
  replace the requested page during navigation. If the viewport resizes during
  a transition, the carousel follows the requested slide to its new position.
  Swiping or using the wheel takes control back from programmatic navigation.
  Page indicators keep fixed hit areas while the active mark fades between them.
- `UiFileUpload` handles native file selection, drag-and-drop, client-side
  validation (`accept`, `maxSize`, `maxFiles`), and status/progress rendering
  (reusing `UiProgress`) while leaving network upload transport to the consumer.
  Set `rejectBatchOnOverflow` to reject an oversized drop before selecting
  any files, and `formatRejection` to translate the feedback as the locale changes.
- Independent content folding reuses `UiDisclosure` (native `<details>/<summary>`
  with `::details-content` motion, a grid track in browsers without intrinsic
  size interpolation, and native `<details name>` grouping) and `UiCollapse`
  (controlled `animateDisclosure()` region); no duplicate accordion primitive is added.
- [`UiTimePicker`](form-control-contract.md#time-entry) combines a grouped text input
  with a popover for adjusting hours and minutes. Both adapters share the
  parsing and scroll-snap behavior in Overlay Runtime.
- Secondary expansion candidates (`UiCalendar`, `UiVirtualList`,
  `UiColorPicker`) remain deferred until real consumer requests establish their
  boundaries; range slider needs are already covered by `UiSlider`'s dual-thumb
  `[number, number]` mode.

## Code Block language icons

The built-in letter marks are fallbacks, not brand icons. For production, use
the application's icon library, such as [Simple Icons](https://simpleicons.org/),
and import only the SVG icons the application uses. `UiCodeBlock` does not
require an icon library or fetch icon assets.

The Vue `language-icon` slot and React `renderLanguageIcon` prop receive the
active language identifier exactly as supplied in `language` or `variants`.
Leave the Vue slot empty for an unsupported language, or return `null` in
React, to keep the built-in mark. The icon is decorative; the visible language
label remains the accessible text. Pass an unfocusable SVG or image.

Vue, using the `simple-icons` package:

```vue
<script setup>
import { UiCodeBlock } from '@neoverse-ui/vue';
import { siTypescript } from 'simple-icons';
</script>

<template>
  <UiCodeBlock language="ts" code="const count: number = 2;">
    <template #language-icon="{ language }">
      <svg v-if="language === 'ts'" viewBox="0 0 24 24" focusable="false">
        <path :d="siTypescript.path" fill="currentColor" />
      </svg>
    </template>
  </UiCodeBlock>
</template>
```

React, using the same icon path:

```tsx
import { UiCodeBlock } from '@neoverse-ui/react';
import { siTypescript } from 'simple-icons';

<UiCodeBlock
  language="ts"
  code="const count: number = 2;"
  renderLanguageIcon={(language) =>
    language === 'ts' ? (
      <svg viewBox="0 0 24 24" focusable="false">
        <path d={siTypescript.path} fill="currentColor" />
      </svg>
    ) : null
  }
/>;
```

## Code block syntax tokens

`UiCodeBlock` and the `.neoverse-code-block` / `figure[data-code-block]`
selectors do not include a syntax highlighter. The block owns the frame,
header, copy control, line numbers, focus lines, diff rows, and token colors;
the caller supplies already-tokenized markup through the Vue default slot or
React `children`. The plain `code` prop renders one unstyled line per source
line, while a slot or `children` value bypasses line generation entirely.

For switchable sources, use the Vue `#variant="{ code, language }"` slot or
React `renderVariant={({ code, language }) => ...}`. The renderer receives the
selected variant and supplies the contents of `<code>`. The copy button uses
the original variant string, including blank lines and trailing newlines.
The library site uses Refractor to tokenize examples and maps the resulting
syntax tree to semantic roles without inserting raw HTML.

The language badge, title, variant tabs and copy control belong to the
non-scrolling header. Inline language tabs start at the leading edge, before
the optional title. The copy button stays at the trailing edge. A successful
copy draws a check at its final size and
eases back to the copy icon when confirmation ends. Reduced motion switches
both icons immediately. Structured blocks scroll their `pre` content; bare
Markdown `pre[data-language]` fences keep the generated language row outside
the horizontal scrollport by scrolling the direct `code` child instead.

| Feature | Markup |
| --- | --- |
| Line wrapper | `<span class="line">` or `[data-line]`; required for line numbers, focus lines, and diff rows |
| Focused line | `.line.highlighted` or `[data-highlighted-line]` |
| Diff row | `.line.diff.add` / `[data-diff="add"]` and `.line.diff.remove` / `[data-diff="remove"]` |
| Token | `data-token="<role>"` or the Prism-compatible `.token.<role>` |

Token roles are `comment`, `keyword`, `string`, `number`, `function`, `type`,
`operator`, `punctuation`, `variable`, `property`, `inserted`, and `deleted`.
Each role resolves to a `--neoverse-prose-code-token-*` variable in Tokens, so
token colors follow the selected theme and material. Inline highlighter colors
override those variables and stay fixed across theme or material changes.

Line numbers come from CSS counters driven by `showLineNumbers` and
`startLine`. The `highlight` prop applies only to lines generated from `code`;
it does not mark custom-rendered lines. For single sources, copying uses the
`code` string or, if absent, the text of the rendered markup.

A highlighter used with these components must emit the markup above:

- Shiki already wraps each line in `<span class="line">`, and its highlight and
  diff transformers emit the matching `highlighted` and `diff add` / `diff
  remove` classes. Pass only the inner `<code>` content, because the block
  renders its own `<pre>` and `<code>`. Map Shiki scopes to `data-token` when
  token colors must follow the theme; the default inline `style` colors do not.
- Prism emits `.token.*` names that match the selector aliases, except that
  `class-name` must map to `type`. Prism does not wrap lines, so add line
  wrappers after highlighting; splitting source before highlighting breaks
  tokens that span lines.
- highlight.js emits `hljs-*` classes that these styles do not target. Remap
  them to `data-token` or use another highlighter.

```vue
<UiCodeBlock title="tier.ts" :show-line-numbers="true" :highlight="[3]">
  <span v-html="highlightedLines" />
</UiCodeBlock>
```

The slot renders HTML, so sanitize any source that is not trusted.

## Responsive layout primitives

Vue and React expose material-free UiGrid, UiStack, and UiContainer. Import the
shared component stylesheet through the normal Tailwind or framework CSS entry.
Layout props are resolved without viewport access; CSS applies the same
mobile-first breakpoints before hydration and after resize.

- UiGrid accepts either columns (integer from 1 through 12) or minColumnWidth
  (positive rem length up to 80rem). The former creates equal shrinkable tracks;
  the latter fits as many tracks as the available width allows without setting
  a child minimum wider than its parent. The default is one column. Optional
  `rowGap`, `columnGap`, `align`, `justify`, and `flow` (`row`, `column`,
  `row-dense`, `column-dense`) refine track alignment and packing without
  leaking custom properties into nested grids.
- `UiGridItem` provides declarative responsive placement inside `UiGrid` via
  `colSpan` (`1` through `12` or `'full'`), `rowSpan` (`1` through `12` or
  `'auto'`), `colStart` (`1` through `13` or `'auto'`), `align`, and `justify`.
  Items inside a container-responsive grid automatically follow the same
  `nv-layout` container query scope unless `responsiveTo="viewport"` is set.
- UiStack accepts a direction of row or column (defaulting to column) plus
  responsive `align`, `justify`, and `wrap` (`nowrap`, `wrap`, `wrap-reverse`).
  Both UiGrid and UiStack accept gap as a space token from 0 through 32,
  defaulting to token 4. Add `data-density` to opt a group into spatial gap
  transitions when switching density. Reduced motion keeps the change instant.
  Responsive objects accept `base`, `sm`, `md`, `lg`,
  `xl`, and `2xl`; missing keys retain the previous value and unknown keys are
  rejected.
- UiContainer accepts the shared width roles sm through 2xl, reading, wide or
  full. Default width is lg; padded=false removes the logical inline gutter.
  UiContainer does not establish a CSS query container unless queryScope is set.
- `UiSplitPane` arranges `primary` and `secondary` panes with a draggable,
  keyboard-accessible `role="separator"` handle (`Arrow` keys, `Shift` 5x step,
  `PageUp`/`PageDown`, `Home`/`End` bounds, and `Enter` or double-click layout
  restore to `defaultSize`). Minimum percentages (`minPrimary`, `minSecondary`)
  clamp both pointer and keyboard input using complementary `fr` tracks so the
  handle never causes overflow. Jumps to a bound and restores ease into place;
  dragging follows the pointer directly. Setting `stackBelow` (with viewport or
  `responsiveTo="container"` queries) stacks horizontal panes on narrow widths
  and restores the saved split ratio when space returns. Vertical panes need a
  definite block size from their parent (for example `block-size: 22rem` or a
  height style); proportional row tracks cannot resolve against auto height, so
  content would otherwise choose the pane heights.
- Shared CSS-first layout helpers cover aspect ratios (`.ui-aspect-ratio` with
  `data-nv-aspect` presets or `--nv-aspect-ratio`), sticky regions
  (`.ui-sticky-top`, `.ui-sticky-bottom`, `.ui-sticky-below-header` layered via
  `--neoverse-layout-layer-sticky`), and responsive visibility for both
  viewports (`data-nv-show-from` / `data-nv-hide-from`) and named containers
  (`data-nv-container-show-from` / `data-nv-container-hide-from`, failing open
  when no `nv-layout` scope exists).
- Native structural elements can be selected using as; source order,
  keyboard navigation and material remain the caller's responsibility.

### Container queries

Set `queryScope` (`query-scope` in Vue templates) on UiContainer and
`responsiveTo="container"` (`responsive-to="container"` in Vue) on a
descendant UiGrid or UiStack. The descendant responds to the nearest named
`nv-layout` scope's content-box inline size. A scope does not query itself.
An unrelated unnamed container does not intercept the query; a nested
`nv-layout` scope does. With no matching scope or container query support,
only `base` applies; there is no viewport fallback. Without the opt-in,
UiGrid and UiStack use viewport breakpoints as before.

| Key | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| Viewport minimum (rem) | 40 | 48 | 64 | 80 | 96 |
| Container minimum (rem) | 24 | 40 | 56 | 72 | 88 |

These query thresholds are separate from UiContainer's width roles. Use
`ui-layout-query-scope` on an existing block, such as a UiCard, when an
additional wrapper would change the layout. It enables inline-size
containment, so the scope needs a width from its parent or explicit sizing;
do not put it on an intrinsically sized element expecting its children to set
its width. App CSS can add a second container name without removing
`nv-layout`. Auto-fit Grid still derives its tracks from available space;
container breakpoints can change its gap without changing the track policy.

```tsx
<UiContainer width="full" padded={false} queryScope>
  <UiGrid responsiveTo="container" columns={{ base: 1, md: 2, lg: 3 }}>
    {cards}
  </UiGrid>
</UiContainer>
```

### Application shell

`UiAppShell` arranges an optional header, navigation sidebar, main content,
an optional supplementary aside, and an optional footer. Supply landmarks
and skip-link targets in the content; the shell adds neutral wrappers,
not a second `main` or a nested navigation role. Vue uses the named
`header`, `sidebar`, `aside`, and `footer` slots plus the default slot.
React uses the corresponding content props plus `children`.

The regions stay mounted in source order. Below the `lg` viewport
breakpoint all regions stack. At `lg` either side region can share the
main row; when both are supplied, the aside joins at `xl`. Omitted side
regions reserve no column. `gap` is a shared space token (default 4)
between the body regions. Desktop side columns use the existing sidebar
width token. Size the shell for the page rather than embedding it in a
narrow preview inside a wide window.

When a `UiSidebar` collapses in a side column, the adjacent content follows
the changing column width. Reduced motion places both regions immediately.

The shell does not set page height, start a scroll container, add
containment, choose a material, animate window resizing, or operate an
overlay. Compose UiSidebar, UiDrawer, UiDock and UiScrollArea as needed;
the caller owns their open state and motion.

When adapting an existing sticky header, either set `stickyHeader` on
`UiAppShell` (which pins `.ui-app-shell__header` at `--neoverse-layout-layer-sticky`)
or apply sticky positioning directly to `.ui-app-shell__header`. Passing
`responsiveTo="container"` switches the shell's `lg` and `xl` rules from
viewport media queries to the nearest named `nv-layout` container query scope.

To change placement without replacing content, set `sidebarPlacement` or
`asidePlacement` to `'stack'`, `'side'`, or `'auto'`. A scalar applies
at both desktop breakpoints; a map can set `lg` and `xl` separately.
An unset `lg` behaves as `auto`; an unset `xl` inherits `lg`.
All regions still stack below `lg`. `stack` gives the region a full row
without changing source order; `side` requests a side column at that
breakpoint. The shell does not hide content,
move focus, persist preferences, or create mobile drawers. For example,
a reading page may keep supplementary details below the article until
`xl` with `asidePlacement={{ lg: 'stack', xl: 'side' }}`.

### Opt-in layout motion

Normal viewport and container breakpoints use CSS only. For a deliberate
local layout change with retained DOM nodes, create
`attachScopedLayoutReflow(owner)` from `@neoverse-ui/motion`. Mark the
direct children that may move with `data-neoverse-layout-item`. Call
`capture()` just before changing state, `reconcile()` after the DOM
commit but before paint (Vue `nextTick` or a React layout effect), and
`dispose()` on unmount. Calls are synchronous except for the framework
commit. Do not treat the helper as a replacement for route or skeleton
handoffs.

Only retained, opted-in nodes can start a translation. The helper does
not interpolate size, keep removed nodes alive, or observe viewport
changes. Use `data-neoverse-layout-static` for an element or subtree that
must move immediately. Glass and overlay-owned nodes are excluded;
reduce-motion users get the CSS layout immediately. Keep the owner
small and avoid wrapping a shared overlay or application shell in it.

Layout primitives and query samples keep their layout containers unpainted. Their visible
sample tiles use the normal adaptive Control or Surface recipe, so the same
layout follows the Playground's Glass, Solid, and Frosted selection.

The Application Shell, JSON layout, Layout primitives, and Split pane
demonstrations animate the live regions when a visitor explicitly changes a
preset or discrete layout option. Layout changes that would make two cards
cross split the movement into clear lanes and round the turn where there is
clearance. The shared easing applies once to the entire route, not again at
each turn. The stage follows the occupied height without clipping shadows or
overlaying card copies. Reversing starts from the visible positions.
Viewport changes and reduced-motion presets still apply immediately.

### Experimental JSON layout

The Design Lab's `#layout-schema` page exercises a private version 1 JSON format.
The package exports are unchanged. The prototype maps a bounded tree to existing
Container, Grid, Stack, Card and Button adapters in Vue and React. Text is
rendered as plain text; actions name callbacks supplied by the host. Changing a
preset keeps the same IDs and does not replace the focused Button.

The parser checks the version, fields, component and action allowlists, unique
IDs, allowed responsive values and breakpoint names before rendering. Limits
are 24 KiB of UTF-8 input, 64 nodes, eight levels and 160 characters per text
label. No arbitrary markup, styles, URLs or module imports can be supplied by
the document. The experiment does not include an editor, persistence, a public
protocol, or AI integration.

## Adapter source layout

Vue and React use matching `src/components/<category>/` directories:
`actions`, `display`, `forms`, `layout`, `motion`, `navigation`, `overlays`, `surfaces`,
and `terminal`, with unit tests grouped under `src/tests/`. Give each public or private component its own file. Keep
category-specific helpers next to the components that use them. The package
entry re-exports the public API; internal modules import from the owning
source files, not the package entry. Category paths are not public imports.

`bun run check:component-layout` enforces categorized adapter files,
one component per React file, and re-export-only TypeScript package entries.

## Overlay runtime

`@neoverse-ui/overlay-runtime` owns framework-agnostic anchored-overlay behavior. It computes viewport coordinates, supports automatic top/bottom flipping and edge clamping, accounts for CSS zoom, tracks scroll/resize while open, and uses the native Popover API when available. Browsers without Popover support keep the same fixed-position contract through the fallback class rather than falling back to container-relative absolute positioning.

`UiPopover`, `UiDropdownMenu`, and `UiSelect` all consume this runtime instead of owning independent positioning algorithms. Framework adapters remain responsible for state bindings, focus policy, ARIA roles, and menu keyboard semantics. Generic Aurora Glass rules deliberately exclude top-layer panels from their normal `position: relative` context so runtime-owned viewport coordinates remain authoritative.

Display-only semantic primitives do not gain a `surface` prop merely for API symmetry. `UiBadge` owns status/semantic color, `UiStatusIndicator` owns presence language, `UiSkeleton` owns loading geometry/effect, and `UiScrollbar` manages scrollbar overlays. Consumers should wrap those primitives in `UiSurface`, `UiCard`, or `UiControlSurface` when a material plane is needed instead of making every primitive an Aurora Glass surface.

`UiAvatar` shows an image, initials or a neutral person glyph. The default placeholder is `initials`, and an explicit `fallback` replaces the derived characters. Names of one to four Han characters keep their last two characters, so a three- or four-character name reads by its given name; other names use the first two initials or characters. With `placeholder="icon"`, consumers can replace the glyph through the `icon` slot or prop. Both placeholders use a centered line box with a line height of 1. Small avatars cap initials at the `2xs` font size and reset letter spacing so two full-width characters fit inside the circle. The accessible name retains the full identity.

`UiScrollbar` supports auto-hide, thumb dragging, track jumps and native rail visibility through `hideNative`. Omit `target` or pass `undefined` for the document rail (`data-scrollbar-scope="document"`). Layout and navigation changes refresh the rail automatically; `refreshKey` is an optional explicit invalidation. For a client-only document rail, shells that always hide the native rail can inline `scrollbarCriticalCss` in the server head. It leaves scrolling native and does not hide the rail with scripting disabled.

`UiScrollbar` uses the browser's `ScrollTimeline` to move the document thumb during asynchronous scrolling. Firefox without `ScrollTimeline` keeps its native document rail. Other standalone browsers without a timeline retain script positioning. Local scrollports are independent of this document policy.

`UiScrollbar` leaves the document rail to the host in recognized in-app browsers, Android WebViews with the `wv` marker and iOS WebViews with a mobile WebKit signature without browser branding. Detection runs after mount and is heuristic. For a custom host, set `nativeOnly` on every document rail to disable the overlay even during SSR. This takes precedence over `hideNative`; setting `hideNative` to false alone still allows the overlay.

When a dialog, modal drawer or image preview locks the document, the document rail hides immediately and cancels any thumb drag. Scrollable content inside the overlay remains usable. Closing or unmounting the last lock restores the rail at the current document position and resumes auto-hide without changing `hideNative`.

For both document and local scrolling, `orientation` accepts `"vertical"` (default), `"horizontal"` or `"both"`. Enable native overflow on the chosen axes, for example `overflow: auto` with `orientation="both"`.

For a local vertical rail (`data-scrollbar-scope="container"`), pass the scrolling `HTMLElement` as `target`. Place the focusable, labeled `overflow-y: auto` element and `UiScrollbar` as the only children of a `position: relative` wrapper that matches the element’s dimensions. The rail is absolutely positioned over the target and tracks resizing and child changes independently of document locks. Pass `null` until the element mounts: the rail stays inactive and never takes over the document. `nativeOnly` disables either overlay.

`UiScrollArea`, terminal transcripts, code blocks, sidebars, popups and Playground scrollports already use the same overlay. Do not add a second rail to these scrollports.

Without an overlay, scrollbar appearance belongs to the browser. Only `UiScrollbar` uses the shared rail geometry, thumb backgrounds and inset edge highlight.

## Material / Aurora Glass policy

[Continuous corner geometry](material-standards.md#continuous-corner-geometry)
belongs to the existing Tokens foundation. `cssVariables.radius` still names
lengths only; `cssVariables.corner` names the contour keywords and inherited
shape choice. Both adapters expose the shared `ControlRadius` presets through
`radius`. Tailwind applies the chosen geometry before hydration. The Radius page
shows Round and Continuous at equal radii in each material, reporting the
computed result rather than assuming that the browser fulfilled the request.

Material values are token-owned. Ordinary Surface Solid, Subtle, and Elevated use Tailwind composition. Aurora Glass is the single glass material, with Light, Standard, and Immersive tiers: `material-glass-subtle`, `material-glass-elevated`, and `material-glass-immersive`. These stable technical identifiers do not name separate styles. Consumers import `glassMaterial` from `@neoverse-ui/tokens` for `name.zh/en` and `tiers.subtle/elevated/immersive` short names; see [material standards](material-standards.md). CSS supplies the complete baseline: opaque fallback, tint, backdrop sampling, saturation, directional refraction field, shadow, and reduced-transparency behavior.

Independent Aurora Glass surfaces must render their own tint, border, backdrop filter, and shadow **before hover**, including when nested inside an Aurora Glass layout. Vue and React `UiSurface` therefore default to `glassNesting="local"`; `UiCard` also retains its own material without a nesting override. Only a layout grouping that deliberately borrows its parent's Aurora Glass plane should set `glassNesting="inherit"` (Vue: `glass-nesting="inherit"`). A component that intentionally has no material should use `surface="none"` instead. Never flatten all unmarked nested Aurora Glass elements: that silently removes real card surfaces in the Playground and consumer compositions. Normal-state material and reduced-transparency fallbacks must remain independently testable, without relying on hover or the optional WebGL renderer.

`@neoverse-ui/glass-runtime` is an optional shared renderer, not a prerequisite for any base component. Follow the [Glass repair guardrails](material-standards.md#glass-repair-guardrails) when changing it. Its policy is:

| Tier | Default | Runtime policy |
| --- | --- | --- |
| Light (`subtle`) | CSS baseline | automatically discovered when the renderer is mounted |
| Standard (`elevated`) | CSS baseline | automatically discovered when the renderer is mounted |
| Immersive (`immersive`) | CSS baseline | automatically discovered when the renderer is mounted |

The WebGL edge blends with live backdrop pixels instead of sampling or
displacing neighboring pixels. CSS owns the body tint, blur, and shadows.
For directional lighting, fallback behavior, and optical limits, see
[Aurora Glass edge reflection](material-standards.md#aurora-glass-edge-reflection).

For whole-page position/opacity transitions the renderer exposes an opt-in
`suspend()` / `resume()` lightweight path: it clears transitioning edges (or
omits only excluded subtrees via `suspend({ exclude })` so stationary chrome
stays painted) and skips per-frame enumeration and occlusion probes until one
full refresh on resume. Size, stacking and top-layer changes still need a full
refresh. The contract and recommended wiring live in the
[glass-runtime README](../../packages/glass-runtime/README.md#pausing-edge-repaints-for-page-transitions).

Unit tests verify runtime ownership, composition, scheduling and accessibility
transitions. Chromium integration tests check tier blur, shared canvas placement,
shadow separation and the CSS fallback when WebGL is absent. A separate Linux
Chromium + SwiftShader suite measures lit/unlit pixel deltas, edge continuity,
corner emphasis and interior leakage in fixed scenes and over live DOM and
canvas changes. These checks do not prove spatial refraction or final
appearance. Dynamic background response and real-device performance remain
subject to manual acceptance.

## Motion

`UiDataTable` moves retained rows when sorting and transitions page and empty
state changes without moving the table header. `UiAvatar` transitions between
the image and its fallback when the source changes, loads or fails. These
effects run on the content rather than the material surface. Reduced motion
shows the final state directly.

`@neoverse-ui/motion` is framework-agnostic. It owns the base duration/easing scale plus `feedback`, `state`, and `spatial` semantic roles. Shared component CSS consumes those roles directly, and the same stylesheet ships the presence engine: the `data-neoverse-motion` presets, the `.nv-*` enter/exit classes and top-layer `.nv-presence`. Every preset resolves to the same frame variables, so an exit returns along the path the entrance took. Declared fallback profiles (`data-neoverse-motion-fallback`) cover engines without the filter pass or individual transform properties, and `@supports not (filter: blur(1px))` applies the filter fallback automatically. It also owns the DOM behavior that CSS cannot express: page-change choreography in `startViewTransition` (eight standard View Transition presets with scoped `nv-page` region snapshots and WAAPI fallbacks, plus the optional WebGL particle `dissolve`), and the layout width primitives `captureLayoutWidths` / `animateLayoutWidths`, which reconcile a group of boxes whose content changes size. The width primitives sample every rendered box before the update, resolve all natural endpoints before the first animation starts, animate on the `spatial` role, and let an interrupted run continue from the frame it reached because the sample reads the animated style. Boxes that grow temporarily lock their copy to one line (`white-space: nowrap`, `overflow: clip`, restored on finish or cancellation); otherwise the longer replacement text wraps inside the still-narrow box and its height jumps mid-animation. Endpoint measurement assumes fonts have finished loading. Framework adapters stay in the component packages: Vue exposes `useLayoutWidthMotion`, which owns the pre/post update phases, viewport-resize and reduced-motion termination, and unmount cleanup. Reduced motion removes spatial distance and collapses durations so component state remains predictable.

Motion owns the shared blink and stretch animation for form and terminal carets.
Tailwind component styles apply the blink and define the caret appearance.
The component stylesheet imports Motion CSS before its component rules,
including when imported directly.

Mounted disclosure regions use the reusable `animateDisclosure()` primitive. It animates one region between zero and its natural height on the `state` role, applies `hidden`/`inert`/`aria-hidden` while closed, continues from the visible frame when reversed, and restores the consumer's inline `height` and `overflow` when it settles. The Motion Disclosure specimen, `UiCollapse`, and the Explorer family lists use it.

Scroll-triggered reveals and sequential list/card staggers build on the same presence presets without adding a second animation engine. `attachScrollReveal()` and `applyMotionStagger()` (exposed declaratively in Vue and React as `UiReveal` and `UiStagger`) leave content visible in SSR and without JavaScript, observe the viewport or nearest `[data-neoverse-scroll-root]` container, reveal immediately on descendant `focusin` or `prefers-reduced-motion`, and release transitional styles on settle so Aurora Glass surfaces keep uninterrupted backdrop sampling. Vue and React also expose lifecycle wrappers `useScopedLayoutReflow`, `useSharedElementTransition` (with `sharedElementAttrs`), and `useLayoutWidthMotion`. JS-driven scroll-linked parallax is intentionally omitted from 0.6.0 because per-frame scroll transforms conflict with Aurora Glass backdrop/edge stability and cross-browser CSS scroll-driven animations remain uneven.

Cross-replacement handoffs (such as replacing a pre-paint startup shell or skeleton subtree with mounted content) use `captureLayoutHandoff()` and `reconcileLayoutHandoff()` keyed by `data-neoverse-layout-handoff`. Regions marked `data-neoverse-layout-handoff-resize` animate their block size on the `spatial` role first so flow siblings ride along without double displacement, while residual position deltas FLIP-glide with additive transforms and no opacity layers.

Use `attachLayoutHandoff()` for a replaceable handoff: the incoming root owns one run until settlement or `cancelLayoutHandoff()`. For persistent nodes, `attachLayoutSizeMotion()` observes component size attributes by default and excludes independent motion subtrees through `exclude`. See [Motion](../../packages/motion/README.md#layout-handoff-motion).
With `rootAttributesOnly`, newly inserted targets register without starting
a transition. Only a watched root attribute starts size motion.

For theme reveals, `animateAppearanceChange()` accepts an element or an
`origin` in viewport CSS pixels (`{ x: event.clientX, y: event.clientY }`).
A dismissed menu can pass the saved pointer position without a DOM anchor.

In the Motion specimen, spacing that leaves with the list is inside the animated
region, so applying `hidden` at the end of the exit does not shift the hint.

## Density and touch strategy

Controls retain compact painted dimensions on every viewport. On coarse pointers, Button, SegmentedControl and Tabs expand their touch targets by up to 8px without changing layout. Adjacent options in SegmentedControl, Tabs, Dock and Sidebar share the gap instead of extending into the next option, including disabled options. Disabled pseudo-elements do not intercept input. The same core components serve desktop and touch; `focus-visible`, keyboard navigation and disabled behavior remain explicit component contracts.

## Design Lab

`apps/playground` uses Bun.serve for the HTML shell, `/frame` theme-isolated documents, built Tailwind CSS, and the Vite browser bundle. The shell and isolated `/frame` use the normal consumer root size (16px). `App.vue` selects the shell or independent frame. `LabWorkspace` owns the active hash, preferences, drawer state, and Preview Stage scroll restoration on reload.

The Vite development server serves shared styles from a separate build cache. The CSS watcher serializes rebuilds and atomically replaces the served stylesheet only after compilation succeeds; package builds do not clear the development cache.

The Playground watches the Vue adapter's type-only entry and its domain files
outside the Vite app root. A props type edit invalidates the Vue compiler's leaf
and re-export caches and batches one browser refresh, even if a previous
compilation failed before Vite could record its dependencies. Ordinary component
and stylesheet edits still use Vite's normal hot updates.

Before the browser entry runs, the shell uses the workspace grid and chrome styles with noninteractive placeholders. A pre-paint script applies the same theme and language precedence as the mounted workspace, including the stored theme and stage background on reload. It also selects the docs canvas from the same deep-link hash: a docs entry paints the two-column reading shell immediately, while a stage entry keeps the third Inspector column and stage tools. The toolbar, Explorer and Inspector mount independently of the initial preview. Scroll restoration waits for the preview to render so the stage has its full scroll height.

Design Lab 2.0 keeps its toolbar fixed above an Explorer and one centre canvas. Stage entries add an Inspector; docs entries use the centre column as a reading surface. `labFamilies` is the single Explorer taxonomy: Foundations, Actions, Forms, Navigation, Overlays, Feedback, Data display, Surfaces & materials, Motion, Terminal, Compositions, and a separated Lab tools family. A family is only a grouping; it owns no overview page. `familyPages` classifies every browsable page into exactly one family, and each page is one component or one deliberately composed scene. Foundations and Lab use the reading canvas; the other families use the stage canvas. Search matches family or page names in either language, API names, and tags without maintaining another inventory. Legacy module galleries remain frame-only QA fixtures and never re-enter the Explorer.

Explorer family rows share a leading label inset and align their counts and chevrons in the same trailing columns. In the Chinese interface, family names display English below Chinese in smaller, muted text, with wrapping instead of truncation. Page names retain a compact inline English suffix. The reading aid is hidden from the accessible name; the English interface shows the English name alone. Family rows expand directly into their component pages; only the active family is open by default, a search expands every match, and an aggregate QA fixture never becomes a third level in the tree.

In Aurora Glass, the toolbar and side panels use soft outer shadows in both
themes, without decorative outlines. The Explorer and Inspector clip only
their scrolling content and fades, leaving room for the shadow outside each
panel. The startup skeleton uses the same surface, field and segmented control
recipes. It opens the linked family and reserves the localized title, English
reading aid, description and Inspector rows from the catalogue. The overview
respects the saved Glass tier. A preview waiting on a chunk keeps the same
placeholder layout as the first paint, from a single field to a multi-column
material comparison.

The shell scroll containers and the isolated frame document keep native
scrolling without promoting their contents through a scroll-position hint.
Offscreen rendering containment is confined to passive gallery content;
interactive previews retain visible focus and overlay overflow.

The Dialog scrim dims the Inspector and Stage without disabling their
backdrop filters. The portaled Dialog keeps its own body blur and optical edge.

The library site at `/` has its own navigation. Links between the site and
`/playground` load the destination before switching views in the same document.
Only the active view is mounted. Opening a link in a new tab still loads its
standalone page. The home page pairs the introduction and component
link with a package installation panel. The introduction and component
samples use Aurora Glass. Selecting Vue or React
updates the command without changing the package manager (npm, pnpm, Yarn
or Bun). Usage examples live on the corresponding detail pages. Narrow screens
stack the introduction and installation panel. Below them, staggered columns
of decorative component samples fade into the page background. The samples
are outside the tab order. Reduced motion skips the entrance animations.
Components, Design standards and Scenes share the Explorer catalogue. The
header uses pill tabs for these sections. The home page leaves all three
unselected. Opening a detail keeps its section selected; activating that tab
again returns to the section index. The URL and browser history track the
current page. Each component and design exercise pairs Preview and Code tabs
in one panel.
Vue and React share one preview. Reading or copying `App.vue` or `App.tsx`
does not change the running example. Reset restores the preview without
changing the selected file. Below the example, the API lists props, types,
declared defaults, required inputs, events and content slots. Types and defaults
follow the Vue declarations. Different React prop names appear alongside the
Vue names, and component callbacks are listed separately.
Installation commands stay on the home page.
Changing pages resets the preview, tab, source file, search and scroll position.
Theme, language and material remain shared.

Components and Design standards use the same left navigation layout.
The directory scrolls independently, marks the current page and opens as
a drawer on narrow screens. The list fades only at edges with more content;
the scrollbar, heading and search stay clear. The design directory groups guidelines above
the color, layout, material and motion references. A layout or motion recipe
listed in both directories keeps the navigation it was opened from.

`/#/foundations` pairs each design rule with an interactive example. Choose
interaction, color, typography, layout, materials, motion or accessibility,
or search the rules and reference examples in either language. A topic link
such as `/#/foundations/interaction` opens the same exercise from a component
or scene. Tab through the reading preferences to compare the switch, prose
link and standalone action. The hover reference shows the same rules with
HTML, Nuxt, React and CSS examples. The Playground overview links back to
the standards; each topic opens its detailed preview or Playground editor.

The main navigation opens the standalone `/playground` workspace. The link
in an example opens that example on the canvas with the selected source
file, language, theme and material. Input values and other local state
do not cross pages. The Inspector edits literal properties in the current
file. Edit expressions, event handlers and state directly in `App.vue` or
`App.tsx` below the canvas. The preview runs locally in a sandbox with the
bundled framework and UI library, without access to `fetch` or site storage.
A syntax error leaves the last compiled preview in place.
Select a file above the editor to run its draft. Copy takes the current file, and
Reset example restores both files and their initial state. Drafts are local
to this page and language. Docs returns to the original directory and tab
with the last selected file, not the edited source. Choosing another
Explorer entry opens that entry's regular workspace.
Existing root links such as `/#controls-button` open the corresponding
Playground page.

The toolbar compares Solid, Frosted and Aurora Glass on the same optical
target. View Surface opens the sample's editor. The Inspector shows its API,
preset, backdrop blur, saturation and adapter packages. Its Glass tier choice
survives material switches and reloads. The Explorer footer counts families
and browsable pages, excluding frame-only fixtures.

The overview starts on the optical background. Stage and Docs pages start on
a flat canvas. A saved background choice — solid, tint, gradient or optical —
takes precedence on all three, starting with the first paint of the skeleton.
Only the centre column changes. Docs omit zoom, the move handle and the
Inspector. The centre column keeps its heading and description and scrolls
as one document.

A stage specimen route mounts exactly the preview declared by that catalogue
entry. The keyed Stage section owns the deep-link anchor and focus target;
leaving the route unmounts the instance. A preview may be a single Vue adapter
or a deliberately composed scene. It does not select children from a gallery
or use CSS to hide sibling specimens.

The startup skeleton fades over the mounted workspace without dimming the
canvas. When changing pages, the site and Playground keep the current page
visible while the next preview loads. A slow change shows a progress bar.
Only the latest selection can move focus or replace the page. On a direct
visit, a slow stage or docs preview appears under its fading skeleton in
the same grid slot. The incoming preview sets the scroll height immediately;
the outgoing skeleton cannot intercept input. Both skeletons fade out with
the standard duration and symmetric easing. Within the site or Playground,
the previous view fades away over the new content as it glides upward.
Only the outgoing snapshot fades, so the live preview accepts input and
Glass and Frosted surfaces sample the backdrop throughout the entrance.
Without View Transitions, only the upward movement runs. Navigation stays
in place. Entering Playground and returning to the site glide in opposite
directions. During a document glide, the incoming
view does not replay its own entrance. The home page staggers its introduction
and samples without fading their container. Reduced motion skips these transitions
and the skeleton handoffs.

The background pickers use the shared SegmentedControl with
`surface="auto"`. The Playground defines the backdrop presets, not
the selector's casing, selection plate, or interaction styles.

Focus still moves to the stage for deep links and history, but the shell paints the visible ring only after keyboard input; pointer navigation and the initial load stay ring-free, and the page heading receives the same designed ring as a specimen title. Composition specimens frame their scene at a declared measure — the reading width by default, a narrower measure for sidebar scenes — and start below the heading, while single-component specimens remain centered on the stage.

Compositions sit directly on the selected Stage backdrop. They do not add a
decorative card or an independent backdrop around the scene; a card or toolbar
that is itself the specimen retains its configured material. The Inspector
edits the component's public `radius` prop. Reset restores the component's
own default rather than forcing one size on every specimen.

Discrete appearance choices in the Inspector use Motion's live region fade; no
snapshot can cover the shell or Inspector. Compact layout, density and Divider
label alignment use the component's spatial motion instead of fading the preview. Reduced
motion applies both kinds of edit without a visible transition.

A focused specimen exposes a move handle in the stage header: drag it, or use the arrow keys with Shift for a larger step, to place the component anywhere inside the stage; Home or a double-click recenters it. Movement translates the preview directly, so it never joins the specimen's tab order, never wraps the component in a shrink-to-fit container, and never creates a backdrop root around nested Aurora Glass. The isolated `/frame` route paints its comparison stages with the same optical field, so a specimen keeps one backdrop language between the shell and its isolated render.

Focused previews start at 100%. The Stage zoom slider scales continuously from
25% to 400% on a logarithmic track, so a drag changes the same ratio at every
size and fine control stays available near 100%. The minus and plus buttons
step by 10%, and Ctrl + wheel over the preview zooms around the pointer. The
percentage button restores original size and position. Zoom is visual only: the
specimen keeps its 100% layout and is scaled for inspection, so text, rows, and
percentage widths never reflow.
A magnified preview is never clipped to an inner box, so its shadows paint in
full; drag any non-interactive part of it, or use the move handle, to pan it.
The stage chrome and specimen heading keep their own layer above the preview, so
a magnified body never covers the stage tools or the title.
The workspace remains the only scroll port, so the page itself never scrolls
sideways. Zoom does not change Inspector settings. Opening another specimen
restores 100%. Fallback overlay panels inside a scaled preview convert the
rendered scale when they position, so a Select still opens against its trigger.

Every entry in `labSpecimens` declares a `FocusedPreview`: either a localized renderer for a read-only Inspector or a `SpecimenDefinition` that opens one editable `SpecimenSession`. A read-only preview can still support native interactions without exposing a session to the Inspector. Every component specimen whose public API exposes an appearance variant has an editable session: Button, IconButton, Action, SegmentedControl, NavigationItem, ControlSurface, Dock, Badge, StatusIndicator, Skeleton, Notice, Toast, TooltipSurface, Avatar, Table, Disclosure, EmptyState, StatCard, Surface (including the three Aurora Glass tiers), Card, Input, Textarea, Select, Checkbox, RadioGroup, Switch, Field, Tabs and Terminal. Every editable component and composition session also exposes a session-owned local Material Scope selector (`Inherit global`, `Solid`, `Frosted`, `Aurora Glass`) that applies `data-neoverse-material` on the focused preview wrapper without mutating global preferences or adding public component props; `Reset` restores it to `Inherit global` alongside edited props and state. Data-only specimens (Breadcrumb, Pagination, Timeline, StepFlow) and the four overlay specimens stay read-only; overlays own focus, placement and light dismiss, which an Inspector value cannot reproduce. To add a page, register its explicit renderer on the catalogue entry in `features/catalogue/` and add its id to one `familyPages` list. Interactive definitions live in `features/specimens/` and are re-exported through `lab-interactive-specimens.ts`; they provide typed initial props, an initial state factory, and editable controls. The session rejects undeclared edits, invalid values, and edits to temporarily disabled fields.

The Inspector Information section resolves a page's component API names against `contracts/component-matrix.json` and lists the owning packages, so a shared component shows both `@neoverse-ui/vue` and `@neoverse-ui/react` in one place. Pages without public API names, such as material matrices and composed scenes, show no package row.

The Stage provides a shared backdrop for component pages and focused
scenes. Surfaces & materials also uses local comparison pages: the material
comparison page renders the same workspace under
adjacent Solid, Frosted, and Aurora Glass scopes, with one standard Tabs example
per material. The Material foundation page (`#materials-foundation`) exercises all
seven surface roles, five backdrop types, same-material and 3×3 mixed-material
nesting, and interactive states. Its nesting scene compares inherited Solid
Tabs with a local Aurora Glass override. The Lab theme and theme-isolated
`/frame` links expose the Light and Dark palettes without a second theme resolver.

Legacy module hashes remain frame-only QA routes and render the complete galleries, including fixed state matrices and optical fixtures. Page hashes render their single component page in both the shell and `/frame`; the isolated frame never combines pages back into a gallery. The Inspector opens the isolated page and anchors it directly without transferring local edits. `/react-fixture` remains the React contract host. Neither isolated entry mounts the shell.

Colors provides separate Primitive palettes (`#foundation-colors`) and Semantic color roles
(`#foundation-semantic-colors`) docs pages. Each page owns its heading; the preview components do not repeat it.

`UiEmptyState` shares four `variant` values across Vue and React: `default`
uses the centered layout and the standard Aurora Glass card preset (`glass-elevated`).
`outlined` frames the centered content with a
strong dashed border, `compact` aligns content in a dense row and wraps actions
when space runs out, and `subtle` uses the shared subtle Surface with actions
below its text.
Variants do not require an icon or action, and do not change the accessible name
or description.
The two centered variants distinguish their optional icon tile with a local
directional rim in Aurora Glass or a thin neutral outline in other materials.

The Empty State specimen and Data Display gallery compare onboarding, no
results, passive activity, and restricted access. The Inspector's Content
group selects a scenario; its Appearance group uses that scenario's default
variant or overrides it independently.

The Card page has one editable Card specimen. Its Inspector changes the
`surface` prop without replacing the card or its contents. The frame-only Card
QA gallery compares default, elevated, and transparent surfaces using the same
card content and keeps the backdrop QA matrix separate from the comparison.

ControlSurface previews and gallery specimens use automatic Aurora Glass edge
rendering. Only the edge-mode comparison requests the local CSS edge explicitly.

Focused compositions may reuse individual scenes from QA, but do not mount the
gallery containing them. The project workspace shares the selected view between
its control group and project card. Each view keeps its own checklist; the
archive is read-only. Toolbars use the group recipe, cards use the panel recipe,
and tables own their surface. They all follow the selected material unless the
Inspector explicitly overrides a surface. The reduced-transparency comparison
shows one project at the same level of detail in all three material scopes.
The isolated frame also checks the explicit Immersive tier.

The older `#foundation-layout-shape`
link remains a read-only overview of the three focused geometry groups; the
independent spacing, radius, and border pages expose the full token sets.

The Spacing docs page and its focused specimen share the same token-backed
rulers and layout examples. The rulers compare lengths from a common origin
and report rendered CSS pixels. The layout examples distinguish responsive
container padding from the gap between grid items.

The Colors docs pages share a responsive gallery. Primitive
palettes group shade steps below one CSS variable pattern per family. Semantic
colors use role lists with the theme swatch, CSS variable, and Tailwind utility
together. Both layouts wrap instead of scrolling sideways and render without
per-swatch backdrop filters or Glass edges.

The Typography docs pages separate interface type tokens from a single bilingual
Markdown reading sample. The interface scale groups samples by role, uses a
single size for role labels, and keeps utility classes and CSS variables in
a disclosure. Within each group only the sample takes the demonstrated size.
The article combines CommonMark headings, emphasis, links,
nested lists and quotes, a hard line break, a code block, an image, and a
thematic break with common extensions: strikethrough, task lists, aligned
table columns, and linked footnotes. HTML additions show definition lists,
abbreviations, highlights, keyboard keys, and a native disclosure. The
article inherits the selected Playground material without adding a Markdown
parser or mounting parallel material examples.
The article puts syntax labels and source above each sample, then closes the
caption with one complete accent underline whose both ends are fully rounded.
An accent-ink label and primary-ink monospace source keep the annotation
distinct from body prose without boxing it as another block.
Labels distinguish common extensions and HTML from standard Markdown.
The six heading sizes follow the article as one comparison with their
source markers and size tokens.

The interface title scale is fixed, not fluid: `title-sm` is `--neoverse-font-size-md`
(16px), `title-md` is `--neoverse-font-size-lg` (18px) and `title-lg` is
`--neoverse-font-size-xl` (20px), so the three roles stay strictly ordered at
every viewport width. `.ui-dialog__title` is the `title-md` consumer; component
titles such as `.ui-step-flow__title` and `.ui-timeline__title` use `title-sm`.

Markdown elements share the `.neoverse-prose` layer. Its heading roles remain
independent of the interface title scale; links reveal a pill-ended underline
on hover or keyboard focus that spans the full link box from left to right.
Sentence punctuation stays outside the anchor: a trailing full-width punctuation
inside the link extends the underline over its advance, and an autolink can also
swallow it into the href. Reduced motion removes the fade, and forced colors keep
a native underline.

Both `UiCodeBlock` adapters accept `variants`, a list of `{ language, code, label? }`
entries with unique language identifiers. An empty or omitted list keeps `code`,
`language`, and custom slot or children behavior. A nonempty list replaces the
single source and selects its first entry by default. With multiple entries,
each language is a tab in a `tablist` named by `languageLabel`; Arrow keys,
Home, and End move selection between tabs, and only the active tab enters the
Tab order. Rendering and copying use the selected source. The active tab and
the single-language badge show a decorative language icon when recognized and a
generic code icon otherwise; the text label remains visible in either case.
After a copy, the copy button switches to a success field, a green check with a
short scale-in, and a polite status message. Set `appearance="stacked"` to move
the variant tabs into their own underline strip above a second row carrying the
title and copy control; the default `inline` keeps one compact header row. Both
appearances move the active marker between tabs with the shared spatial motion,
and reduced motion keeps a static marker. The appearance applies only when
multiple variants are present, so a single language keeps the inline badge.
The Code Block inspection page combines this editable specimen with the legacy
fenced Markdown examples.

The focused Scrollbar specimen demonstrates `UiScrollbar` with a local `target`. The document-bound `UiScrollbar` and its ownership checks stay in the frame; the focused renderer does not bind the shell document to demonstrate a container scrollbar.

Effective props are the session's overrides over the specimen's explicit initial props. Omitted props are resolved by the component, not the Playground. The Inspector marks changed values and can remove an override to inherit the component default where the specimen leaves the prop unset. Preview events and the editor share one specimen-owned value for controlled inputs and selections. Reset clears overrides and restores the specimen's initial interaction state without remounting its component. The session lives in memory only: leaving a specimen discards it, a reload starts again from the specimen's initial state, and navigation history restores selection rather than edits. Locale, theme, and browser hover, focus, and press do not participate in this session.

Select and Checkbox suspend their value editors while the specimen is disabled;
Select does the same while read-only. Neither clears the current value. The
Tabs editor lists enabled tabs only; the preview retains its disabled tab so
keyboard navigation still demonstrates skipping it. Variant-specific state
editors appear only for the variant that owns them, so SegmentedControl lists
its selected option, selected theme, or selected language one at a time instead
of offering controls that cannot affect the current preview.

### Composition presets

Control Cluster, Floating Toolbar, Project Card, and Docs Toolbar use the same
`SpecimenSession` and Inspector as editable components. A composition's ID is
its existing `labSpecimens` ID. Its definition binds one real scene renderer to
declared field controls and a nonempty list of `CompositionPreset<Id, Props, State>`
baselines. The first preset is the default. Preset IDs are stable, unique within
the scene, and independent of their localized labels.

A composition preset specifies its complete scene configuration and initial
controlled state, not the defaults of its public child components. The session
validates the baselines against the declared field controls and keeps immutable
copies. Inspector edits remain in session-local overrides and controlled state.
Selecting a preset clears both editable layers in one update. Reset does the
same without changing the selected preset. Neither operation remounts the
scene root or its persistent controls; optional sections mount and unmount as
their configuration changes.

| Composition | Built-in presets (default first) | Editable fields |
| --- | --- | --- |
| Control Cluster | Default Workspace, Compact Workspace | Density, surface, status visibility, Focus / Review / Archive |
| Floating Toolbar | Standard Toolbar, Compact Toolbar | Density, surface, first artwork and download action visibility, Canvas / Inspect / History |
| Project Card | Detailed Card, Overview Card | Content detail, card surface, status badge, delivery progress (0–100) |
| Docs Toolbar | Reading Toolbar, Editing Toolbar | Density, surface, Copy link visibility, Read / Edit / Preview |

Modes are controlled by the focused composition session; the isolated scenes
use their default configuration and own their mode locally without an
Inspector. Project Card binds one value to its percent label and `UiProgress`.
Compact layouts use token spacing and the same component sizes. Padding and
gap transitions use the spatial motion role and are disabled when reduced motion is
requested.

Composition scenes compose public components and shared primitives instead of
rebuilding their DOM. The Reading composition uses `UiProse`, `UiCodeBlock`
with stacked language variants, a `UiSurface` table plate, and `UiDisclosure`.
Docs Navigation Group mounts `UiSidebar`. Chapter selection and previous/next
actions share one reading position. The Docs Toolbar keeps drafts separate from
saved text for each language until the page closes. Workspace settings preview
density, language, motion, and alert thresholds locally; importing a saved JSON
file replaces those preferences only after validation.
A scene may choose its content and layout; it does
not own a second code-block header, progress bar, or navigation plate.

A configuration change moves focus only when it removes the control that owns
it: the scene focuses a stable control in the same action group, and otherwise
leaves focus where it is. Inspector-driven changes therefore keep focus in the
Inspector, while Reset keeps focus on a surviving scene control. The scenes do
not poll focus or observe the document; the policy runs once per hide.

At the shared `xl` / 1280px breakpoint, the Explorer and Inspector become persistent columns. Below it, the same panels open as native modal dialogs with the background inert, keyboard focus inside the dialog, and focus returned to the opening control on dismissal. Selecting an item closes the drawer and moves focus to the page root without creating a history entry for the drawer itself.

The native backdrop dims the page outside the drawer without filtering it.
Its cutout moves with the panel so the drawer's Light-tier Glass blurs the
page rather than the scrim. The drawer uses a local CSS edge throughout its
top-layer transition; inline controls borrow the panel's backdrop.

Explorer and Inspector links explicitly join the tab order so the same navigation is available in WebKit when it skips links with implicit tab stops.

Playground-only composition helpers keep specimen structure consistent without becoming consumer API. `LabSpecimenSection` owns section spacing and the header divider for frame QA galleries. `LabSpecimenHeader` owns section typography across QA galleries, nested examples and state rows: section headings use `title-lg` (20px) with `body-md` descriptions, and nested headings use `title-md` (18px) with `body-sm` descriptions. This does not change the type scale inside the examples. `playground-token-grid` uses the available content width rather than fixed viewport column counts, while `playground-specimen-panel` and `playground-specimen-row` provide shared specimen geometry. Page specimens select material through `UiSurface surface="..."` instead of directly attaching Aurora Glass implementation classes; the toolbar and side panels are application chrome boundaries. `StateRow` exposes stable `data-specimen-state-row` markers only for Design Lab validation; these markers are not public component API.

Changing the shell language fades the outgoing snapshot over the live UI with
the `state` role. The live UI keeps its DOM, focus, route, and specimen session.
The outgoing capture excludes the viewport Glass canvases, as the theme
transition does.
A `data-neoverse-locale-group` row joins the same update: retained children
resize together and reconcile remaining position changes on the `spatial`
role. Without the View Transition API the copy changes immediately but the row
still moves. Reduced motion skips both effects.

The shell, isolated frame, and React Runtime Fixture animate the width and
height of existing controls when DOM updates change their natural size. This
covers Inspector sizes and resets, density and scale changes, and content
changes in persistent controls. The animation runs on the `spatial` role
without scaling text or replacing elements. Initial and newly mounted sizes,
native resize gestures, and viewport resizing are not animated.
Language changes use the same size motion beneath the outgoing snapshot.
Compact labels, including StatusIndicator labels during Inspector status changes,
stay on one line and reveal their full text as space becomes available.
Language and compact-mode changes use the same clipping behavior: no
intermediate ellipsis, separate label fade or extra copy. The page crossfade
is independent of this label treatment.
Intentional multiline Explorer labels are not constrained. On the overview,
translated introductory copy changes height on the `spatial` role while the
material sample keeps its proportions.

Controls, cards, and visible surfaces declare their own participation: a
size-motion target carries `data-neoverse-size-motion` and a compact label
inside it carries `data-neoverse-size-motion-label`. Vue and React adapters emit
these markers on compact controls, `UiCard`, visible `UiSurface` containers
(`surface !== 'none'`), composite display/feedback containers, form groups,
navigation containers, and inline overlay triggers, so observers can watch one
marker selector instead of an enumerated list of component classes. Compact-label
locking scopes to each label's owning target (`label.closest(targets) === element`),
so resizing an outer card or surface never clips descendant control labels.
Wrapping text uses `data-neoverse-size-motion-label="flow"` to retain its
destination line breaks while the viewport expands or contracts. A scrollport
can mark its single inner box with `data-neoverse-size-motion-label="content"`
to keep the destination layout without animating individual cells.
Layout-only `UiSurface surface="none"` containers omit the marker unless
opted in, and scoped owners such as `UiTerminalSurface` explicitly opt out of
root surface tracking. The shell group excludes marked elements owned by
narrower observers, Explorer rows, width-motion and page-transition stages,
and layout preset panels. The preset animation alone sizes the live cards,
including when the visitor reverses a transition.

`@neoverse-ui/motion` exposes the appearance transition and size observer
independently of the Playground. The [Motion package guide](../../packages/motion/README.md#appearance-and-control-size-transitions)
describes consumer setup and the single-line translated-label strategy used by
the Inspector's isolated preview link.

ControlSurface and inline Dock also transition their `scale` through shared CSS in
consumer applications. The zoom transition is disabled when reduced motion
is requested.

The Transitions specimen (`foundation-motion-playground`) compares the theme
reveal and crossfade, groups the brand, navigation and preference boxes into a
single language transition, resizes text and icon buttons together and demonstrates
horizontal edge scrolling. It runs in the shell and isolated frame. Appearance
changes in the isolated frame do not overwrite shell preferences.

Navigation fades the Stage heading with the `state` role and gives the focused
specimen a short `spatial` offset. Route changes do not snapshot the Stage
outside the dedicated Motion specimen. Drawer travel uses the `spatial` role.
Reduced motion disables the spatial animations.

The shell toolbar shows the FPS counter by default. Use `?fps=0` to hide it
and stop sampling. Sampling pauses while the document is hidden. The isolated
frame does not sample frames.

`StateRow layout="wide"` reserves a full row for multi-component comparisons;
nested QA matrices receive the same space automatically. Preview content wraps
within the stage instead of imposing its max-content width. Shared
`playground-preview-columns` grids use the available container width for tier,
form and composition examples. Specimen cards size to their own content rather
than stretching their preview to match the tallest neighbouring card.

Specimen and QA stages render components without additional CSS zoom. Standard and compact Dock specimens, including the consumer-parity composition, explicitly use `scale="md"`; larger scales belong only in labeled scale-comparison examples. This prevents stage enlargement from stacking with component scaling and the shell's presentation root size.

Shared tokens own default component geometry; use public sizes instead of overriding internal selectors. Explicit composition scaling remains opt-in. Local `file:` consumers use `scripts/sync/sync-consumer.ts` to build and verify every installed copy before serving CSS; see [consumer sizing](consumer-sizing.md).

The validation area also acts as the Playground Contract Lab. `apps/playground/src/catalogue/compositions/contract-lab.ts` derives component maturity, release-visual status, runtime validation, and framework parity from the repository contracts instead of maintaining a second component inventory. Interaction-heavy specimens declare stable state ids and browser checks; `StateRow` exposes non-localized `data-contract-state` markers so automation does not depend on English copy. The Contract Lab table mirrors the component matrix and exposes explicit Vue and React runtime-validation entry points. These `data-contract-*` attributes are development/test instrumentation only and are not part of the public package API.

Test layers, spec ownership and commands are maintained in the [testing registry](../testing/README.md).

## Theme model

Consumers set `data-theme="light"`, `data-theme="dark"`, or `data-theme="system"` on the root. Light values are mapped from `themes/light.css`; one canonical dark declaration body is emitted for explicit dark and system-dark selectors. `data-theme` is the only supported theme-selection contract.

The Playground resolves and applies that contract through one framework-neutral
engine, `apps/playground/src/runtime/theme-runtime.ts`. On a fresh navigation, the
order is `?theme=` → the shared `neoverse-design-lab.preferences` record →
the system default; on reload the stored choice takes priority. The engine
owns `data-theme` and the `prefers-color-scheme` observer and reports resolved
changes to subscribers, including the Vue `runtime/theme-state.ts` binding.

The shell reveals the new palette from the center of the newly selected theme
button on desktop or the compact toggle to the farthest viewport corner. A
feathered circular mask follows a 640ms symmetric curve. Pointer and keyboard
activation use the same origin. `?theme-motion=fade` selects the original toolbar
crossfade, also used for changes without a control origin. If view
transitions are unavailable, the theme uses the existing token color
transition. `data-neoverse-system-theme-motion` enables this transition before
a system palette change reaches JavaScript. Reduced motion applies the
palette immediately. The outgoing
snapshot does not block pointer input. A new appearance request interrupts the
previous effect without dropping its pending preference update.
When switching back between the two palettes during a reveal or fade, the
same snapshot reverses from its current progress. The toolbar shows the latest
choice immediately; the live palette commits once the reversed snapshot covers
it, avoiding a full-viewport color jump.
Palette updates settle their new color and shadow transitions while the
snapshot still covers them. Glass controls do not replay the previous tint
after the reveal. The segmented thumb keeps interpolating its feedback fill
when pressed or released, independently of selection travel.

The language switch crossfades the outgoing copy while the live toolbar
selection slides to the new language, including when the Motion Playground
initiates the switch.

## Verification

Commands, gate composition and the sequential check runner are owned by the [testing registry](../testing/README.md#check-runner).

Material tiers, customization, component audit and hover/press policy: [Material standards](material-standards.md).
