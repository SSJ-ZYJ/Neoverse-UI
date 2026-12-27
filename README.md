<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/neoverse-white.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/images/neoverse.svg">
    <img src="docs/images/neoverse.svg" alt="Neoverse" width="320">
  </picture>
</h1>

**Aurora Glass surfaces for Vue and React.**

One component library with shared Tokens, Tailwind styles, Motion, overlays and terminal primitives.

<p align="center">
  <a href="https://vuejs.org"><img alt="Vue 3" src="https://img.shields.io/badge/Vue-3-42b883?style=flat&amp;labelColor=132134&amp;logo=vue.js&amp;logoColor=f4f8fc"></a>
  <a href="https://react.dev"><img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?style=flat&amp;labelColor=132134&amp;logo=react&amp;logoColor=f4f8fc"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-8c9bff?style=flat&amp;labelColor=132134&amp;logo=typescript&amp;logoColor=f4f8fc"></a>
  <a href="https://tailwindcss.com"><img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-4-38bdf8?style=flat&amp;labelColor=132134&amp;logo=tailwindcss&amp;logoColor=f4f8fc"></a>
  <a href="https://bun.sh"><img alt="Bun" src="https://img.shields.io/badge/Bun-runtime-f7df1e?style=flat&amp;labelColor=132134&amp;logo=bun&amp;logoColor=f4f8fc"></a>
</p>

[Vue guide](packages/vue/README.md) · [React guide](packages/react/README.md) · [Documentation](docs/architecture/README.md) · [Chinese](README.zh-CN.md)

</div>

## Design language

| Area | What it gives you |
| --- | --- |
| **Aurora Glass** | One shared glass material with Light, Standard and Immersive depth tiers. |
| **Theme** | `light`, `dark` and `system` through one `data-theme` contract. |
| **Tokens** | Color, type, spacing, radius and material values as CSS variables. |
| **Tailwind** | Semantic utilities such as `bg-surface-raised`, `text-primary` and `rounded-control`. |
| **Motion** | Shared durations, easings, presence and page transitions; reduced motion respected. |
| **Density** | Compact painted geometry with larger touch hit areas on coarse pointers. |

Aurora Glass is one material, not three separate styles:

| Surface | Tier | Use |
| --- | --- | --- |
| `glass-subtle` | Light | Buttons, compact controls, thin layers |
| `glass-elevated` | Standard | Cards, floating navigation, main containers |
| `glass-immersive` | Immersive | Stronger blur and material depth |

The CSS baseline works without JavaScript. `@neoverse-ui/glass-runtime` is an optional edge renderer; reduced transparency and reduced motion stay readable and usable.

## Install

Requires Vue **3.5+** or React **19**.

```sh
npm install @neoverse-ui/vue
npm install @neoverse-ui/react
```

Use pnpm, Yarn or Bun if you prefer. Shared styling and motion dependencies arrive with the component package.

## Quick start

Import the stylesheet once, then use the components.

```ts
import '@neoverse-ui/vue/index.css';
```

```vue
<script setup lang="ts">
import { UiButton, UiCard, UiField, UiInput } from '@neoverse-ui/vue';
</script>

<template>
  <UiCard surface="glass-elevated">
    <UiField control-id="name" label="Display name">
      <template #default="{ controlAttrs }">
        <UiInput v-bind="controlAttrs" placeholder="Your name" />
      </template>
    </UiField>
    <UiButton>Save</UiButton>
  </UiCard>
</template>
```

React follows the same composition with React props and events:

```tsx
import '@neoverse-ui/react/index.css';
import { UiButton, UiCard, UiField, UiInput } from '@neoverse-ui/react';

<UiCard surface="glass-elevated">
  <UiField controlId="name" label="Display name">
    {controlAttrs => <UiInput {...controlAttrs} placeholder="Your name" />}
  </UiField>
  <UiButton>Save</UiButton>
</UiCard>
```

## Components

The current source exposes the same **81 components** in both frameworks:

| Group | Components |
| --- | --- |
| Actions | `UiButton`, `UiIconButton`, `UiAction` |
| Surfaces | `UiSurface`, `UiCard`, `UiControlSurface` |
| Layout | `UiAppShell`, `UiContainer`, `UiGrid`, `UiGridItem`, `UiSplitPane`, `UiStack` |
| Navigation | `UiDock`, `UiNavigationItem`, `UiBreadcrumb`, `UiSegmentedControl`, `UiTableOfContents`, `UiSidebar`, `UiTabs` |
| Forms | `UiField`, `UiInput`, `UiTextarea`, `UiSelect`, `UiCheckbox`, `UiRadioGroup`, `UiSwitch`, `UiNumberInput`, `UiSlider`, `UiInputGroup`, `UiOTPInput`, `UiCombobox`, `UiMultiSelect`, `UiDatePicker`, `UiTimePicker`, `UiSearchBox`, `UiFileUpload` |
| Overlays | `UiPopover`, `UiDialog`, `UiDrawer`, `UiDropdownMenu`, `UiContextMenu`, `UiHoverCard`, `UiImagePreview`, `UiCommand`, `UiToast` |
| Feedback | `UiBadge`, `UiStatusIndicator`, `UiNotice`, `UiTooltipSurface`, `UiSkeleton`, `UiProgress`, `UiSpinner`, `UiTag` |
| Data | `UiTable`, `UiDisclosure`, `UiDistribution`, `UiProfileCard`, `UiDetailList`, `UiStatCard`, `UiTimeline`, `UiStepFlow`, `UiDivider`, `UiDataTable`, `UiTree`, `UiCarousel`, `UiEmptyState`, `UiAvatar`, `UiPagination` |
| Content | `UiProse`, `UiCodeBlock` |
| Terminal | `UiTerminalSurface`, `UiTerminalTranscript`, `UiTerminalLine`, `UiTerminalPrompt`, `UiTerminalEcho` |
| Scroll and presence | `UiScrollbar`, `UiScrollArea`, `UiPresence`, `UiReveal`, `UiStagger`, `UiCollapse` |

`UiButton`, `UiAction` and `UiIconButton` share seven variants: `primary`, `secondary`, `ghost`, `danger`, `success`, `warning` and `accent`. Use `size="sm"`, `"md"` or `"lg"` for matching heights. The theme supplies the label and icon colors; no application text-color overrides are needed. Forms support disabled, read-only and validation states. Menus and segmented controls support keyboard navigation.

## Theme

Set one attribute on the root:

```html
<html lang="en" data-theme="system">...</html>
```

Use `light`, `dark` or `system`. Changing the theme preserves component dimensions and layout.

## Tailwind

Import the shared theme when your application already builds Tailwind CSS 4:

```css
@import 'tailwindcss';
@import '@neoverse-ui/tokens/css';
@import '@neoverse-ui/tailwind/theme.css';

@source '../node_modules/@neoverse-ui/vue/dist';
```

Then omit the component package's `index.css` import. Use semantic utilities or customize through `--neoverse-*` variables.

## Integration notes

- **Immersive scrollbars in rounded containers**: Add `class="scrollbar-immersive"` on `<html>` (or individual scroll containers) so nested scrollbars share the library's immersive rail, and reserve `UiScrollbar` for document-level scrolling. Never declare bare `scrollbar-width` or `scrollbar-color` rules on scrollable elements outside `@supports not selector(::-webkit-scrollbar)`, because Chromium disables `::-webkit-scrollbar` pseudo-elements when standard scrollbar properties are present. Vertical and horizontal tracks automatically inset via `--neoverse-scrollbar-immersive-track-margin` so thumbs stay clear of rounded corners; override it to `var(--neoverse-radius-card)` on large `rounded-panel` scroll ports.
- **Reuse shared surfaces and recessed wells**: Use `UiCard`, `UiControlSurface`, and `.ui-surface-well` (for recessed tracks, plots, and embedded preview stages) instead of custom borders or backgrounds so surfaces adapt across Aurora Glass, Solid, and Frosted automatically. Do not add top white inset strokes (`inset 0 1px 0`) over controls, form fields, badges, or notices.
- **Reuse `@neoverse-ui/motion` primitives**: Drive disclosure panels, layout width/size changes, motion tracks, shape changes, and route/content swaps with `@neoverse-ui/motion` (`animateDisclosure`, `animateLayoutWidths`, `attachLayoutSizeMotion`, `animateMotionTrack`, `startViewTransition`, and `--neoverse-motion-shape-transition`) rather than hardcoded CSS animations. Note that `motionDistances` exports CSS custom-property names (`--neoverse-motion-distance-*`), so wrap them in `var(...)` in CSS or resolve pixel lengths with `resolveMotionDistance()`.
- **Preserve floating elevation around scroll and transition regions**: `UiTable` and `UiSegmentedControl` carry floating outer shadows across all three materials; avoid wrapping them in tight `overflow: hidden` boxes without shadow clearance. When using `variant: 'dissolve'`, place `data-neoverse-dissolve` directly on the dissolving surface rather than on a separate painted wrapper.
- **Keep segmented shape and inner corners paired**: `UiSegmentedControl` `shape` is one geometry contract. `pill` keeps the outer shell, options and slider pill; `rounded` keeps a rounded-rectangle outer shell and derives the option and slider radius from the same outer radius and inset. Never pair a rounded-rectangle shell with pill options/slider, never pair a pill shell with rounded options, and never override only the shell or only the inner layer. The selected slider is part of that contract, not a separate style. A host trailing tray that carries a segmented control adopts the same shape: never force a rounded tray around a pill segmented control.
- **Use a project icon library for Code Block language logos**: The built-in `TS` mark is a fallback. See [Code Block language icons](docs/architecture/README.md#code-block-language-icons) for Vue and React examples using Simple Icons.

## Packages

| Package | Provides |
| --- | --- |
| [`@neoverse-ui/vue`](packages/vue/README.md) | Vue 3 components |
| [`@neoverse-ui/react`](packages/react/README.md) | React 19 adapters |
| [`@neoverse-ui/tokens`](packages/tokens/README.md) | CSS variables and name maps |
| [`@neoverse-ui/tailwind`](packages/tailwind/README.md) | Tailwind theme and component styles |
| [`@neoverse-ui/motion`](packages/motion/README.md) | Motion roles and page transitions |
| [`@neoverse-ui/overlay-runtime`](packages/overlay-runtime/README.md) | Top-layer positioning and dismissal |
| [`@neoverse-ui/glass-runtime`](packages/glass-runtime/README.md) | Optional Aurora Glass edge rendering |
| [`@neoverse-ui/giscus-theme`](packages/giscus-theme/README.md) | Giscus light and dark themes |

## Documentation

- [Vue guide](packages/vue/README.md) and [React guide](packages/react/README.md): APIs and composition examples.
- [Forms](docs/architecture/form-control-contract.md), [overlays](docs/architecture/overlay-contract.md) and [terminal](docs/architecture/terminal-composition.md): interaction contracts.
- [Material standards](docs/architecture/material-standards.md): Aurora Glass optics and repair guardrails.
- [Migration guide](docs/releases/migration-0.6.0.md): upgrading to the 0.6.0 layout, motion and expansion baseline.
- [Component requests](docs/architecture/component-requests.md): reporting reusable gaps from consumer projects.

## Development

```sh
bun install
bun run dev
```

The Design Lab uses Vite hot updates for Vue, React and CSS. Ordinary component and style edits keep the page open and preserve unrelated state. Shared entry-point changes outside a hot-update boundary can still reload the page.

`bun run check` runs the quality gates. Architecture, testing and release rules live in [AGENTS.md](AGENTS.md) and [docs](docs/AGENTS.md).

## Deploy the Design Lab

Run `bun run build:playground:site` from the repository root to generate the site in `apps/playground/dist-site`. Import this repository into EdgeOne Makers with the repository root as the project root. The tracked [EdgeOne configuration](edgeone.json) installs dependencies, builds the site and maps `/frame` to its own HTML document. Both Makers commands load the exact Bun version from the root `package.json` via the [Linux build wrapper](scripts/dev/makers-bun.sh), so the frozen lockfile does not depend on the runner’s bundled Bun. Bun runs at build time only; no function or long-running server is required.

Check the preview deployment with `/frame?lang=zh&theme=dark&material=glass#forms-input-group`, including a reload and iframe embed, before attaching a production domain.

## License

Neoverse-UI is released under the [Star And Thank Author License 2.0](LICENSE).
