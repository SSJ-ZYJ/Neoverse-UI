<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/neoverse-white.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/images/neoverse.svg">
    <img src="docs/images/neoverse.svg" alt="Neoverse" width="320">
  </picture>
</h1>

**Neoverse-UI for Vue 3 and React 19**

Build forms, navigation, overlays and layouts with the same components in either framework. Choose Solid, Frosted or Aurora Glass without changing your markup.

<p align="center">
  <a href="https://vuejs.org"><img alt="Vue 3" src="https://img.shields.io/badge/Vue-3-42b883?style=flat&amp;labelColor=132134&amp;logo=vue.js&amp;logoColor=f4f8fc"></a>
  <a href="https://react.dev"><img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?style=flat&amp;labelColor=132134&amp;logo=react&amp;logoColor=f4f8fc"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-8c9bff?style=flat&amp;labelColor=132134&amp;logo=typescript&amp;logoColor=f4f8fc"></a>
  <a href="https://tailwindcss.com"><img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-4-38bdf8?style=flat&amp;labelColor=132134&amp;logo=tailwindcss&amp;logoColor=f4f8fc"></a>
  <a href="https://bun.sh"><img alt="Bun" src="https://img.shields.io/badge/Bun-runtime-f7df1e?style=flat&amp;labelColor=132134&amp;logo=bun&amp;logoColor=f4f8fc"></a>
</p>

[Vue quick start](#vue) · [React quick start](#react) · [Tailwind CSS 4](packages/tailwind/README.md#tailwind-css-4) · [Chinese](README.zh-CN.md)

</div>

> [!WARNING]
> **The current development version is untested.** It may introduce breaking changes to component APIs and behavior. Some component styles may also change.

## Quick start

Start in an existing application. **Follow only the section for your framework.** Both examples build a card with a labeled input and a Clear button.

The `index.css` import includes the compiled styles. You don't need to install Tailwind or configure source scanning. If you already compile Tailwind CSS 4 and want semantic utilities in your own markup, use the [Tailwind setup](packages/tailwind/README.md#tailwind-css-4) **instead of** importing `index.css`.

### Vue

For Vue 3.5 or later in the 3.x series:

```sh
bun add @neoverse-ui/vue
```

Add this import once in `src/main.ts`:

```ts
import '@neoverse-ui/vue/index.css';
```

Use this component in `src/App.vue`:

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { UiButton, UiCard, UiField, UiInput, UiStack } from '@neoverse-ui/vue';

const name = ref('');
</script>

<template>
  <UiCard>
    <UiStack>
      <UiField v-slot="{ controlAttrs }" control-id="display-name" label="Display name">
        <UiInput v-bind="controlAttrs" v-model="name" />
      </UiField>
      <UiButton :disabled="!name" @click="name = ''">Clear</UiButton>
    </UiStack>
  </UiCard>
</template>
```

[Check the result](#check-the-result) · [Vue guide and Nuxt setup](packages/vue/README.md)

### React

For React 19 and React DOM 19:

```sh
bun add @neoverse-ui/react
```

Add this import once in `src/main.tsx` or your framework's global CSS entry module:

```ts
import '@neoverse-ui/react/index.css';
```

Use this component in `src/App.tsx`. If your framework uses React Server Components, put this example in a client component.

```tsx
import { useState } from 'react';
import { UiButton, UiCard, UiField, UiInput, UiStack } from '@neoverse-ui/react';

export default function App() {
  const [name, setName] = useState('');

  return (
    <UiCard>
      <UiStack>
        <UiField controlId="display-name" label="Display name">
          {(controlAttrs) => (
            <UiInput
              {...controlAttrs}
              value={name}
              onChange={(event) => setName(event.currentTarget.value)}
            />
          )}
        </UiField>
        <UiButton disabled={!name} onClick={() => setName('')}>Clear</UiButton>
      </UiStack>
    </UiCard>
  );
}
```

[React guide](packages/react/README.md)

### Check the result

Run your application's dev server. Click **Display name** to focus the input. Type a name to enable **Clear**, then click it. The input empties and the button becomes disabled again.

| Symptom | What to check |
| --- | --- |
| The controls look unstyled | Load the adapter's `index.css` once at the application entry, or compile the Tailwind theme. Don't load both. |
| Clicking the label does nothing | Give each field a unique `controlId` and pass `controlAttrs` to `UiInput`, not its container. |
| Typing doesn't enable Clear | Bind the input to the same state the button reads: `v-model` in Vue, `value` and `onChange` in React. |

## Theme and material

Set the color scheme and material independently on the existing `<html>` element. This example follows the system palette and uses Frosted surfaces:

```html
<html lang="en" data-theme="system" data-neoverse-material="frosted">
```

| Setting | Where it applies | Values |
| --- | --- | --- |
| `data-theme` | Document root | `light`, `dark`, `system` |
| `data-neoverse-material` | Document or nearest enclosing region | `solid` for opaque surfaces, `frosted` for diffuse blur, `glass` for Aurora Glass (default) |
| `surface` | One component, not its children | `auto` follows the region. `glass-subtle`, `glass-elevated` and `glass-immersive` select a specific Glass tier. |

To switch the whole card **and** its controls to Solid, wrap the example in `<section data-neoverse-material="solid">`. To change only the card, use `<UiCard surface="solid">`. If a card ignores a regional change, check for an explicit `surface` first.

All three materials work with CSS alone. The optional [Glass Runtime](packages/glass-runtime/README.md) enhances eligible Glass edges. See [material selection](docs/architecture/material-standards.md#shared-material-selection) for nested regions and overlays.

## Components

| Task | Start with | Guide |
| --- | --- | --- |
| Arrange a page | `UiContainer`, `UiStack`, `UiGrid`, `UiSplitPane` | [Responsive layout](docs/architecture/README.md#responsive-layout-primitives) |
| Build a form | `UiField`, `UiInput`, `UiSelect`, `UiCheckbox` | [Labels, validation and state](docs/architecture/form-control-contract.md) |
| Open a menu or dialog | `UiDropdownMenu`, `UiPopover`, `UiDialog` | [Positioning, focus and dismissal](docs/architecture/overlay-contract.md) |
| Add navigation | `UiDock`, `UiNavigationItem`, `UiSegmentedControl` | [Vue navigation](packages/vue/README.md#dock) · [React navigation](packages/react/README.md#dock) |
| Display data | `UiStatCard`, `UiTimeline`, `UiStepFlow` | [Vue examples](packages/vue/README.md#metrics-milestones-and-steps) · [React props](packages/react/README.md#feedback-and-presentation) |
| Render technical content | `UiCodeBlock`, `UiTerminalSurface`, `UiTerminalPrompt` | [Language icons](docs/architecture/README.md#code-block-language-icons) · [Terminal composition](docs/architecture/terminal-composition.md) |

Browse the [full component list](docs/architecture/README.md#vue-components) shared by both frameworks, or check the [component matrix](docs/architecture/component-contract-matrix.md) for maturity and validation.

### Integration notes

- **Scrolling:** Use `UiScrollbar` for documents and nested scroll areas. See [scrollbars](packages/tailwind/README.md#scrollbars) for native fallback behavior.
- **Surfaces:** Use `UiCard` or `UiControlSurface` for containers and `.ui-surface-well` for recessed areas. Avoid extra white inset borders. Leave room for shadows around `UiTable` and `UiSegmentedControl` inside clipped containers.
- **Segmented controls:** Set `shape` once for the shell, options and slider. Match the surrounding tray to `pill` or `rounded` rather than overriding individual corners.
- **Motion:** Use the [Motion helpers](packages/motion/README.md) for disclosure, resizing and page transitions. `motionDistances` contains CSS variable names; use `var(...)` or `resolveMotionDistance()` for lengths. Put `data-neoverse-dissolve` on the surface that disappears.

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

## Upgrading and requesting components

Update the packages you import directly together, using each package's own version.
[0.7.1](docs/releases/releasing.md#071-release-record) removes `.scrollbar-immersive` and its native scrollbar overrides. Review this breaking change before updating from `^0.7.0`.
If upgrading from 0.6.x, start with the [0.7.0 migration guide](docs/releases/migration-0.7.0.md).

If an existing component lacks a reusable behavior, [submit a component request](docs/architecture/component-requests.md) with the consumer use case.

## Design Lab

These commands are for working on **this repository**, not for installing components in your application. Run them from the repository root with Bun 1.5:

```sh
bun install
bun run dev
```

Open the URL printed by Vite. Vue, React and CSS edits update in place; shared entry changes can reload the page. Run `bun run check` for the [repository checks](docs/testing/README.md#check-runner). See [architecture](docs/architecture/README.md) and [contribution rules](AGENTS.md) before changing the library.

### Deploy the Design Lab

1. Run `bun run build:playground:site` for a local static build in `apps/playground/dist-site`.
2. In EdgeOne Makers, import the repository and keep its root as the project root. [edgeone.json](edgeone.json) uses the [build script](scripts/dev/makers-bun.sh) to select the pinned Bun version, install dependencies and build the site. The `/frame` rewrite serves a separate HTML document. No server process is required.
3. Before connecting a production domain, open `/frame?lang=zh&theme=dark&material=glass#forms-input-group` on the preview site. Check direct navigation, reload and iframe embedding.

## License

Neoverse-UI is released under the [Star And Thank Author License 2.0](LICENSE).
