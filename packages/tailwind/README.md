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

Use `.ui-section-title` on a native heading or a metric label. Its leading SVG gets an icon plate; `.ui-section-title--success` and `.ui-section-title--neutral` change the plate without turning the heading into a control. Keep a related action in its own button or link.

For a profile preview, wrap `UiAvatar` in `.ui-profile-avatar` with the same `data-tone` as the card. Loading states can reuse `.ui-profile-card[data-layout]`, `.ui-profile-card__body`, `.ui-profile-card__name`, `.ui-profile-card__description` and `.ui-profile-card__actions` with skeletons instead of account data.

## Hover feedback

Neoverse UI controls already provide feedback. Do not add a second wash to a built-in control. For a custom link or row, use one class on the interactive element itself. The theme, compiled bundle and Vue and React CSS entries already include these styles. Keep the destination, event handlers and accessible name on the original element.

```html
<footer>
  <a class="ui-hover-link" href="/privacy">Privacy</a>
</footer>
<p>Read the <a class="ui-hover-underline" href="/guide">guide</a>.</p>
<button class="ui-hover-wash" type="submit">Save</button>
```

- `.ui-hover-link` inherits the surrounding text color at rest. A rounded plate appears behind the primary text on hover or keyboard focus and deepens on press. The padded hit area preserves word spacing and long labels wrap. Use it on footer links, including `<NuxtLink>`, instead of borrowing `.ui-breadcrumb__link`.
- `.ui-hover-underline` gives a link the prose color and a rounded underline on each line without applying prose typography to its container.
- `.ui-hover-wash` adds the quiet control background to an existing row or button without setting its size, radius or text color.

Use `className` in React. The link plate and wash reserve `::after`; keep their surrounding space clear. Hover requires a hover-capable pointer. Keyboard focus keeps the shared ring, touch uses press, and reduced motion removes transitions. `disabled` and `aria-disabled="true"` suppress feedback; consumers still own activation for ARIA-disabled elements.

For architecture and contribution guidance, see the [Neoverse-UI repository](https://github.com/SSJ-ZYJ/Neoverse-UI).
