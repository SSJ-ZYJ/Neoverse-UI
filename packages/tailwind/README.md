# @neoverse-ui/tailwind

[Chinese](README.zh-CN.md)

Tailwind CSS v4 semantic theme and component styles for Neoverse UI.

```sh
bun add @neoverse-ui/tailwind
```

For a Tailwind build, import the shared theme and scan your application sources:

```css
@import 'tailwindcss';
@import '@neoverse-ui/tailwind/theme.css';

@source './src';
```

The package also exposes `@neoverse-ui/tailwind/index.css` as a compiled consumer bundle, `@neoverse-ui/tailwind/components.css` as the component selector facade, and `@neoverse-ui/tailwind/prose.css` for the shared `.neoverse-prose` reading semantics.

Native controls, links and `[tabindex]` targets share the keyboard ring with `UiButton`. Use `.ui-focus-ring` for other focusable elements. Set `--neoverse-focus-ring-width`, `--neoverse-focus-ring-offset` and `--neoverse-color-focus-ring` locally to customize it. Call `installFocusModality(document)` from `@neoverse-ui/overlay-runtime` to clear stale keyboard rings on pointer presses. Forced colors use `Highlight`.

For extra keyboard-only decoration, use `ui-focus-visible:underline` or `@variant ui-focus-visible` with the Tailwind theme. In a scoped stylesheet, add `@reference "@neoverse-ui/tailwind/theme.css";` to use the variant without emitting the theme again.

Surface recipes resolve automatically from the nearest `data-neoverse-material` scope (`solid`, `frosted`, or `glass`) across all seven `SurfaceRole`s (`control`, `panel`, `group`, `field`, `overlay`, `compactOverlay`, `table`) via symmetrical CSS `@scope` boundaries, with opaque fallbacks, nested blur suppression in Frosted, and reduced-transparency/forced-colors support. Use `.ui-surface-well` for recessed tracks or embedded preview frames that need clear contrast across all three materials.

Use `.ui-surface-rim` on a preview frame for a soft Glass edge without a second blurred surface. `.ui-shadow-panel` applies only the current material's panel shadow. `.ui-bg-solid-canvas` paints a Solid comparison background without changing the material of its children.

Set `data-neoverse-glass-edge-pass="css"` on a scrolling container to keep its nested surfaces on CSS Glass edges while other sections continue to use `@neoverse-ui/glass-runtime`; use matching Tailwind and Glass Runtime versions.

Apply `.scrollbar-immersive` on `<html>` or a scroll container for the shared immersive scrollbar rail. Tracks automatically inset along the scroll axis via `--neoverse-scrollbar-immersive-track-margin` so thumbs never protrude past rounded corners (override on large `rounded-panel` scroll containers when needed). Keep any `scrollbar-width` / `scrollbar-color` fallbacks inside `@supports not selector(::-webkit-scrollbar)` so Chromium retains the custom rail.

`.neoverse-prose` covers semantic headings, nested lists, definition lists, inline code, quotations, tables and captions, disclosures, media, keyboard hints, marks, and abbreviation states. The six heading levels share one weight and line height, then step down through `--neoverse-prose-heading-h1-size` through `--neoverse-prose-heading-h6-size`, so Markdown headings never collide with the interface title roles. Bold, italic, bold italic, inline code, strikethrough and links render from the same layer; bold or deleted text nested in a link keeps the link color. It intentionally does not own line length. Pair it with semantic layout roles such as `max-w-reading` or `max-w-reading-wide` so typography and page composition remain independent.

For architecture and contribution guidance, see the [Neoverse-UI repository](https://github.com/SSJ-ZYJ/Neoverse-UI).
