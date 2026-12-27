# @neoverse-ui/vue

[Chinese](README.zh-CN.md)

Vue 3 components for the Neoverse UI design system, with Aurora Glass as the shared glass material. Light, Standard, and Immersive are its tiers, not separate styles. Use the [Tokens `glassMaterial` metadata](../tokens/README.md#aurora-glass) for localized display labels; `glass-*` surface identifiers remain stable. See [material standards](../../docs/architecture/material-standards.md).

```sh
bun add @neoverse-ui/vue
```

```ts
import { UiButton, UiCard, UiDisclosure, UiDock, UiNotice, UiTable, UiTooltipSurface } from '@neoverse-ui/vue';
```

Consumers without their own Tailwind build can import the packaged design-system styles. This entry forwards to the compiled shared consumer bundle, including Tokens, Motion, Material, component selectors, and the utilities required by the adapters:

```css
@import '@neoverse-ui/vue/index.css';
```

`UiDock` is a public floating-navigation shell built on the shared `UiControlSurface` contract. Consumers provide their own `UiNavigationItem` children, route state, icons, and optional `trailing` controls; the Dock owns chrome, scale, compact layout, divider geometry, and shared navigation-indicator behavior. `shape` is `rounded` (default) or `pill`, matching the shell, navigation items and moving selection; use `UiSidebar` for vertical navigation. `UiNavigationItem` also exposes a `suffix` slot inside its label for secondary text that must share the primary text baseline, and forwards a `decoration` slot alongside its built-in selection indicator.

For bottom navigation, set `layout="stacked"` on `UiDock` and pass the icon through the `UiNavigationItem` `icon` slot. Each link shows its icon above the label. Set the Dock width to fill a container or let it grow with the number of links. The default `inline` layout keeps the icon beside the label.

Vue `>=3.5 <4` is required as a peer dependency. Field and choice-control IDs use the [SSR-stable `useId` API introduced in Vue 3.5](https://blog.vuejs.org/posts/vue-3-5#useid). The shared Tailwind, Motion, Tokens, and Overlay Runtime layers are installed through the package dependency graph.

For Nuxt 4.7 with Vite 8.4, import `neoverseUi` from `@neoverse-ui/vue/vite` and add `neoverseUi()` to `vite.plugins` to migrate the host's deprecated `css.devSourcemap` setting. Explicit `dev.sourcemap` choices win. Node can load the ESM packages directly; no UI transpilation, prebundle exclusion or Autoprefixer opt-out is required.

Use `const { selected, navigate } = useDockSelection(activeRoute)` with a ref or getter. Bind `selected` to item state and call `navigate(id, () => router.push(path))` for ordinary clicks. Only the latest request can clear pending feedback. Bind `:width-motion-key="locale"` on `UiDock` for inline label changes.

For a client-only `UiScrollbar`, inline `scrollbarCriticalCss` in the server head only when native rails are always hidden. Navigation and content growth refresh the rail without a route key.

## Public components

`UiButton`, `UiIconButton`, `UiAction`, `UiBreadcrumb`, `UiNavigationItem`, `UiSegmentedControl`, `UiTableOfContents`, `UiSidebar`, `UiControlSurface`, `UiDock`, `UiSurface`, `UiCard`, `UiProse`, `UiCodeBlock`, `UiInput`, `UiSearchBox`, `UiTextarea`, `UiSelect`, `UiCheckbox`, `UiRadioGroup`, `UiSwitch`, `UiField`, `UiNumberInput`, `UiSlider`, `UiInputGroup`, `UiOTPInput`, `UiCombobox`, `UiMultiSelect`, `UiDatePicker`, `UiTimePicker`, `UiFileUpload`, `UiPopover`, `UiDialog`, `UiDrawer`, `UiToast`, `UiDropdownMenu`, `UiContextMenu`, `UiHoverCard`, `UiImagePreview`, `UiCommand`, `UiTable`, `UiDisclosure`, `UiTabs`, `UiAvatar`, `UiPagination`, `UiEmptyState`, `UiBadge`, `UiStatusIndicator`, `UiNotice`, `UiTooltipSurface`, `UiSkeleton`, `UiProgress`, `UiSpinner`, `UiTag`, `UiDivider`, `UiDataTable`, `UiTree`, `UiCarousel`, `UiScrollbar`, `UiScrollArea`, `UiPresence`, `UiReveal`, `UiStagger`, `UiCollapse`, `UiGrid`, `UiGridItem`, `UiSplitPane`, `UiStack`, `UiContainer`, `UiAppShell`, `UiTerminalSurface`, `UiTerminalLine`, `UiTerminalTranscript`, `UiTerminalPrompt`, `UiTerminalEcho`, `UiDistribution`, `UiProfileCard`, `UiDetailList`, `UiStatCard`, `UiTimeline` and `UiStepFlow` are exported from the package root.

`UiTimePicker` binds a 24-hour time string with `v-model`. See [time entry](../../docs/architecture/form-control-contract.md#time-entry).

`UiSearchBox` binds the query with `v-model` and accepts filter controls through `#filters`. See [search composition](../../docs/architecture/form-control-contract.md#search-composition).

Vue and React share the CSS-first layout primitives `UiGrid`, `UiGridItem`, `UiStack`, `UiContainer`, `UiSplitPane` and `UiAppShell`, plus the declarative motion wrappers `UiReveal`, `UiStagger` and `UiCollapse`. Both adapters also export `useScopedLayoutReflow`, `useSharedElementTransition` (with `sharedElementAttrs`) and `useLayoutWidthMotion`; see [architecture](../../docs/architecture/README.md#responsive-layout-primitives) and [Motion](../motion/README.md).

`useAnchoredTooltip()` binds `triggerProps` to the trigger and `tooltipProps` to a `UiTooltipSurface` shown while `activeTrigger` is set. See [tooltip surface](../../docs/architecture/overlay-contract.md#tooltip-surface) for placement and accessibility.

`UiBadge` sizes `sm` / `md` / `lg` share `--neoverse-badge-font-family` and `--neoverse-badge-font-weight`. Their font sizes follow the shared label scale (13 / 14 / 16px at a 16px root); size-specific line heights and padding retain the existing geometry.

Terminal composition (Aurora Glass window, titlebar presets, commandline environment icon recognition, output lines, scrollback, and native terminal input) is documented in [Terminal composition](../../docs/architecture/terminal-composition.md). `UiTerminalSurface` supports `titlebar` (`default`, `auto`, `macos`, `windows`, `linux`), `maximized`, and `@window-action`, while `TerminalPromptSegment` supports built-in OS-first, shell and runtime `icon` recognition (`auto` or explicit icon) and `iconOnly`. The live prompt and echo accept the same `preset`; the terminal composition guide also covers external icon libraries. The embedded transcript uses `scrollbar-immersive`; `UiScrollbar` is reserved for document scrolling. A server-rendered `UiScrollbar` publishes `data-hide-native`, so the native bar disappears on the first paint instead of after hydration; wrapping it in `ClientOnly` keeps the older post-mount swap.

`UiTerminalEcho` displays recorded command `text` with the live prompt's `segments`, `symbol`, `error` state and built-in or `#segment` rendering, without an input or tab stop. Capture segment values when committing history; do not bind old commands to the live directory.

## Segmented selection

`UiSegmentedControl` uses `options` with `value`, `label`, optional `disabled` and `ariaLabel`. Bind `v-model`, or use `defaultValue` for internal state. ArrowLeft/ArrowRight wrap through enabled choices; Home/End select the endpoints. `shape` is one geometry contract: `pill` keeps the well, options and slider pill; `rounded` keeps a rounded-rectangle well and derives the options and slider concentrically. Never pair a rounded well with pill options/slider, a pill well with rounded options, or override only one layer's radius. A host trailing tray that carries the segmented control adopts the same shape.

Set `variant="icon-label"` to show an option's icon beside its text when space permits. `@option-select` receives the selected value and its button for pointer, keyboard and drag selections. Use the button as a theme reveal origin; `v-model` still receives just the value.

## Metrics, milestones, and steps

```vue
<script setup lang="ts">
import { UiStatCard, UiStepFlow, UiTimeline, type StepFlowItem, type TimelineItem } from '@neoverse-ui/vue';

const milestones: readonly TimelineItem[] = [
  { id: 'design', title: 'Design', description: 'Shared contract', time: 'October 1', dateTime: '2026-10-01' },
  { id: 'release', title: 'Release', description: 'Consumer validation', time: 'October 12', dateTime: '2026-10-12' },
];
const steps: readonly StepFlowItem[] = [
  { id: 'plan', title: 'Plan', status: 'complete', statusLabel: 'Completed' },
  { id: 'build', title: 'Build', description: 'Implement the contract', status: 'current', statusLabel: 'Current' },
  { id: 'verify', title: 'Verify', status: 'pending', statusLabel: 'Pending' },
];
</script>

<template>
  <div class="ui-stat-grid">
    <UiStatCard label="Latency" :value="0" unit="ms" footnote="Includes zero-valued metrics" />
    <UiStatCard label="Coverage" :value="98.6" unit="%" trend="+2.4% this month" />
  </div>
  <UiTimeline :items="milestones" aria-label="Milestones" />
  <UiStepFlow :items="steps" aria-label="Delivery steps" />
</template>
```

- `UiStatCard` uses `UiSurface` (`surface="auto"` by default) and a native definition list. `value` is a string or number, including zero. `unit`, `trend`, and `footnote` are optional text; `label`, `value`, `trend`, and `footnote` named slots customize content. Trend meaning, formatting, and localization belong to the consumer. `.ui-stat-grid` fits two to four cards within the available width and stacks on narrow containers.
- `UiDistribution`: supply `label` and `items` with a unique `id`, a `label`, a nonnegative `value` and an optional `tone` per item. A ring shows the total, or an empty track when all values are zero. For overlapping categories, use `variant="bars"` to compare against the largest value without adding the counts.
- `UiProfileCard`: supply `name` and optional `src`, `subtitle`, `description` and `tone`. Use the `#status` and `#actions` slots for status and independent controls. Choose `row` (default), `column` or `responsive` for `layout`; the last switches to a column when the `nv-layout` container reaches `lg`. Wrap an avatar in `ui-profile-avatar` with the same `data-tone` for a standalone preview.
- `UiDetailList`: pass a `div` with a `dt` and a `dd` for each pair. Use `align="center"` for rows with controls or `variant="grid"` for automatic columns. Set `inset` for a recessed background. Add `ui-section-title` to a heading with a leading SVG, optionally with `ui-section-title--success` or `ui-section-title--neutral`.
- `UiTimeline` is a vertical ordered list; items require a stable unique `id` and `title`, with optional `description`, `time`, and machine-readable `dateTime`. The `#item="{ item, index }"` slot replaces the body without replacing the list or decorative axis. No horizontal variant is exported.
- `UiStepFlow` is a static ordered list, not a stepper controller. Items require a stable unique `id` and `title`, with optional `description`, `status` (`pending`, `current`, `complete`), and localized `statusLabel`. The consumer owns progression and should mark at most one item current. Current items expose `aria-current="step"`; status shapes are distinct and use `statusLabel` as their accessible name when supplied. `#item="{ item, index }"` and `#status="{ item, index }"` customize the body and localized state. Containers below 48rem use vertical steps; wider containers use an equal-width horizontal layout.
- String props are rendered as text, never HTML. All three components reuse existing theme/typography Tokens and introduce no motion. They are Consumer Driven components with matching Vue and React adapters and release visual coverage; see the [component matrix](../../docs/architecture/component-contract-matrix.md).
- Design Lab deep links: `#data-display-stat-card`, `#data-display-timeline`, and `#data-display-step-flow`. Import the packaged stylesheet above for the component selectors and `.ui-stat-grid`.

The responsive step threshold is resolved from the shared Tailwind `--breakpoint-md` at build time (48rem by default); metric minimum width derives from `--neoverse-layout-container-md`. The zero-config `index.css` entry is already compiled. Consumers using the `components.css` / `theme.css` source facades must compile them through Tailwind rather than load the facades as plain browser stylesheets.


## Forms and overlays

```vue
<UiField
  v-slot="{ controlAttrs }"
  control-id="email"
  label="Email"
  description="Used for release notifications."
  :message="emailError"
  :validation="emailError ? 'error' : 'none'"
  required
>
  <UiInput v-bind="controlAttrs" v-model="email" type="email" :validation="emailError ? 'error' : 'none'" />
</UiField>

<UiCheckbox v-model="notifications" name="notifications">Release notifications</UiCheckbox>
<UiPopover aria-label="Project details">
  <template #trigger>Details</template>
  <p>Project details</p>
</UiPopover>
<UiDropdownMenu :items="actions" aria-label="Project actions" @select="onAction">
  <template #trigger>Actions</template>
</UiDropdownMenu>
```

`controlAttrs` contains the supplied `controlId`, rendered description/message IDs through `aria-describedby`, and native `required`/`disabled` flags when enabled. `descriptionId` and `messageId` override the SSR-stable defaults. Bind these attributes to the actual control; ordinary children remain supported without automatic rewriting. Merge any additional consumer description IDs explicitly. Field does not validate values or reset controlled state.

Choice controls use `v-model<boolean>` or `v-model<string | number>` for RadioGroup. Native names and values remain part of form submission; a consumer resetting `v-model` also owns synchronizing its form state. `readonly` keeps controls focusable and prevents changes.

`UiInput type="number"` renders themed up/down buttons while retaining the native numeric input, keyboard arrows, and `min`/`max`/`step` constraints. `increment-label` and `decrement-label` localize their accessible names (defaults: `Increase value` / `Decrease value`). With `step="any"`, buttons change the value by 1 and retain its fractional part. Disabled and readonly inputs disable both buttons.

Popover is non-modal and has no focus trap. Popover/DropdownMenu support `v-model:open`, `default-open`, `disabled`, and placement; Select shares the same positioning runtime. See the repository's form and overlay contracts for dismissal and focus policy.

## Presence

```vue
<script setup lang="ts">
import { UiPresence, presence, staggerStyle } from '@neoverse-ui/vue';
</script>

<UiPresence :show="open" variant="pop" origin="top">Panel content</UiPresence>

<Transition name="nv">
  <span v-if="open" v-bind="presence('rise')">Content</span>
</Transition>
```

`UiPresence` retains its children through the shared exit animation, then unmounts, with a token-based timeout fallback. `presence(variant, origin?)` binds the shared preset attributes to native Vue transitions; `staggerStyle(index, options?)` sets entry delays for `TransitionGroup name="nv"` children. Presets, timing, and reduced-motion behavior belong to `@neoverse-ui/motion`.

Leaving branches become inert. Set `failsafeMs` on `UiPresence` to bound the exit wait. Use `contentReveal` or `presence('fade', undefined, { contentReveal: true })` to fade only foreground nodes marked `data-neoverse-content-reveal`. `UiEmptyState` marks its content; mark the foreground inside a card yourself.

## Layout width motion

```vue
<script setup lang="ts">
import { useLayoutWidthMotion } from '@neoverse-ui/vue';

const header = ref<HTMLElement | null>(null);
useLayoutWidthMotion({
  root: header,
  targets: '.brand, .navigation > [data-surface]',
  trigger: () => [locale.value, theme.value],
});
</script>

<template>
  <div ref="header">
    <div class="brand">…</div>
    <nav class="navigation"><div data-surface>…</div></nav>
  </div>
</template>
```

The composable samples every visible target before the update and animates the
changed widths on the shared `spatial` role afterwards, so a group of boxes that
grows or shrinks with its copy — a language switch, a theme label — moves on one
curve. Consumers provide the container, the selector, and the trigger values; the
sampling, endpoint resolution, interruption, and cleanup stay in the shared
library. An interrupted change continues from the frame it reached, and a resize,
a reduced-motion change, or unmount ends the run instead of leaving a stale
endpoint. Nothing plays on first render or hydration. Boxes that grow keep their
replacement copy on one line for the duration of the run, so longer labels are
revealed as the box opens instead of wrapping mid-animation; the shared primitive
restores the consumer's inline styles when the run ends.

The Design Lab uses the composable in two places: the Transitions specimen
(`foundation-motion-playground`), where a language switch resizes the brand,
navigation, and preference boxes, and its own toolbar, where the theme,
language, and back-to-overview controls move together on a language switch.
Both are driven by the laboratory language control.

For the complete component API and architecture guidance, see the [Neoverse-UI repository](https://github.com/SSJ-ZYJ/Neoverse-UI).
