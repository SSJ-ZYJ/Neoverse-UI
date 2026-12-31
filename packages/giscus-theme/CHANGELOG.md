# @neoverse-ui/giscus-theme

## 0.2.3

### Patch Changes

- 6b421ff: Use `UiScrollbar` on documents and local containers, with vertical, horizontal or both rails. Pass a scrollable element as `target`, `null` while it mounts, or omit `target` for the document. Scrollable components now use the same overlay rails without reserving layout space.
  
  Preformatted terminal lines, prompts and recorded commands now use independent horizontal overlay scrollbars. The standalone Giscus themes leave comment field scrollbars to the browser.
  
  Breaking change: remove `.scrollbar-immersive` from your markup. Use `UiScrollbar` for a styled overlay or keep the browser default. Remove native-only overrides for `railInset`, `trackMargin`, `thumbMinLength`, `thumbBorderWidth` and `thumbHoverBorderWidth` from `cssVariables.components.scrollbar.immersive` and their corresponding CSS variables.

## 0.2.2

### Patch Changes

- 4163f60: Giscus buttons and reactions now highlight in place instead of shifting upward. Both themes use the widget palette and omit hover effects on touch-only devices and disabled controls.

## 0.2.1

### Patch Changes

- 62101f3: Switch from MIT to the Star And Thank Author License 2.0 (SATA). The license has no SPDX identifier, so package metadata records `SEE LICENSE IN LICENSE` and every tarball ships the repository `LICENSE` unchanged.
- 2602b65: Raise the light `text-muted` contrast to body-text AA.
  
  `--neoverse-color-text-muted` was aliased to `neutral-500` (`#6c7f90`), which measures 3.90:1 on the light canvas. That is AA only for large text, while the same token colors placeholders, field descriptions and read-only hints. The light theme now resolves the role to `#5d6f80` (4.89:1 on the canvas, same hue), leaving `neutral-500` and the dark theme's `#7f93a8` untouched.
  
  The token change also darkens the muted-colored non-text roles (breadcrumb separators, disclosure indicators, neutral status dots, textarea resize handles, timeline connectors). They require 3:1 and keep passing.
  
  `@neoverse-ui/giscus-theme` follows the same values: the light `fg-subtle` and syntax comment colors move to `#5d6f80`, and the dark ones to `#7f93a8`. Its contract script now asserts `fg-subtle` against the widget canvas at 4.5:1, because the cross-origin iframe cannot be covered by the Design Lab browser checks. The darker decorative gutter mark stays dimmer than the comment text in both themes.

## 0.2.0

### Minor Changes

- 5674b0f: Establish the 0.2.0 canonical design-system contracts.

  This release line intentionally removes compatibility APIs from 0.1.x: Motion uses semantic roles, Tokens use canonical component and typography namespaces, Glass is reduced to subtle/elevated/immersive, Vue removes UiGlassSurface and the glass-card preset, the Glass runtime drops historical aliases, and theme selection uses data-theme only.

  It also promotes the React adapter and Giscus theme packages to public package boundaries, adds first-class tokenized `UiTable` and `UiDisclosure` contracts across Vue and React, and includes the refined component, material, accessibility, and Design Lab contracts validated for the 0.2.0 migration.

  Motion now owns the shared enter/exit Presence engine and interruptible page View Transitions, including optional WebGL2 Particle Dissolve with capture/synthetic pipelines, crossfade fallback, and reduced-motion handling. Vue exposes `UiPresence`, `presence`, and `staggerStyle`; React exposes `UiPresence` and `useUiPresence`. Framework adapters share Motion presets and lifecycle cleanup rather than defining separate animation recipes.
