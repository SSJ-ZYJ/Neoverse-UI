# @neoverse-ui/tailwind

[Chinese](README.zh-CN.md)

## Choose a stylesheet

| Goal | Entry |
| --- | --- |
| Use Vue or React components without compiling Tailwind | Import the [Vue](../vue/README.md) or [React](../react/README.md) `index.css` once. Both load the same compiled `@neoverse-ui/tailwind/index.css`. |
| Use semantic utilities in your own Tailwind CSS 4 build | Compile `@neoverse-ui/tailwind/theme.css` as shown below **instead of** loading `index.css`. |
| Style article content only | `@neoverse-ui/tailwind/prose.css` targets `.neoverse-prose`. |

## Check consumer code and CSS

With `@neoverse-ui/tailwind` installed directly, run the local command from the application root. No checkout of Neoverse UI is required.

```sh
bun run neoverse-ui-boundary
bun run neoverse-ui-boundary --source-only
```

The command scans `app` or `src` and reports the file, line and rule for each violation. The full check also verifies that the positive Disclosure feature query survives the application's production Nuxt PostCSS plugins. Without Nuxt, install PostCSS and Autoprefixer. Use `--source` to select another directory or `--css` to check a built stylesheet instead of the package's `index.css`.

## Tailwind CSS 4

If your application already builds Tailwind CSS 4, add the theme package as a direct dependency alongside your framework adapter:

```sh
bun add @neoverse-ui/tailwind
```

In `src/app.css`, keep one Tailwind import and add the theme. The following example assumes `node_modules` is next to `src` and the application uses Vue:

```css
@import 'tailwindcss';
@import '@neoverse-ui/tailwind/theme.css';

@source '../node_modules/@neoverse-ui/vue/dist';
```

For React, **replace** the `@source` line with:

```css
@source '../node_modules/@neoverse-ui/react/dist';
```

Load `src/app.css` once from your application entry. Paths in `@source` are relative to this stylesheet. Adjust them for a different directory layout. Tailwind scans your application automatically, but skips `node_modules` unless you register the adapter directory.

The theme already imports `components.css`, Motion and Tokens. Don't import them again. Compile the theme with Tailwind rather than linking it directly in HTML. To check utility generation, try `class="bg-surface-raised text-primary rounded-control"` on a native element (`className` in React).

## Document background

The canvas color belongs to `html`. The transparent `body` supplies the
ambient gradients to a fixed, noninteractive `body::before` layer. Override
`background-image` on `body` to replace them, or use `none` to hide them.
Keep custom canvas colors on `html`; an opaque body covers the lights.
If your app owns that pseudo-element or uses a background shorthand, set
`<body data-neoverse-ambient="none">` to take over the layer and image sizing.

## Keyboard focus

Native controls, links and `[tabindex]` targets share the keyboard ring with `UiButton`. Use `.ui-focus-ring` for other focusable elements. Set `--neoverse-focus-ring-width`, `--neoverse-focus-ring-offset` and `--neoverse-color-focus-ring` locally to customize it. Call `installFocusModality(document)` from `@neoverse-ui/overlay-runtime` to clear stale keyboard rings on pointer presses. Forced colors use `Highlight`.

For extra keyboard-only decoration, use `ui-focus-visible:underline` or `@variant ui-focus-visible` with the Tailwind theme. In a scoped stylesheet, add `@reference "@neoverse-ui/tailwind/theme.css";` to use the variant without emitting the theme again.

## Material and depth

Set `data-neoverse-material="solid"`, `"frosted"` or `"glass"` on a container. Automatic surfaces use the nearest material. See [material selection](../../docs/architecture/material-standards.md#shared-material-selection) for scope and fallback rules. Use `.ui-surface-well` for recessed tracks or embedded preview frames.

Use `.ui-surface-rim` on a preview frame for a soft Glass edge without a second blurred surface. `.ui-shadow-panel` applies only the current material's panel shadow. `.ui-bg-solid-canvas` paints a Solid comparison background without changing the material of its children.

Set `data-neoverse-glass-edge-pass="css"` on a scrolling container to keep its nested surfaces on CSS Glass edges while other sections continue to use `@neoverse-ui/glass-runtime`; use matching Tailwind and Glass Runtime versions.

For a tall table in a Glass card, set `glassNesting="inherit"` on `UiTable`
(Vue: `glass-nesting="inherit"`). With Glass Runtime mounted, the card keeps
its tint and shadow during document scrolling and resumes backdrop sampling
at rest. See [dense tables](../../docs/architecture/material-standards.md#scrolling-dense-tables-and-card-lists).

Add `.ui-surface-interactive` to a button or link that acts as a surface. It lifts on hover and shrinks on press. With reduced motion, the shadows still change and the keyboard focus ring stays visible, but the surface keeps its position and size.

## Scrollbars

Use `UiScrollbar` for overlay rails. Omit `target` for the document or pass a scrollable element for a local rail. Without an overlay, the browser draws its native scrollbar.

Sidebars, menus, command results, select and combobox options, and year grids reserve space on the right only while they overflow vertically. The space remains when the thumb fades so rows do not move.

To keep a custom list’s row width stable even when filtering removes overflow, put `ui-scrollbar-gutter` on the scrolling element, not the rail. Leave it off ordinary reading surfaces.

## Prose and headings

`.neoverse-prose` covers semantic headings, nested lists, definition lists, inline code, quotations, tables and captions, disclosures, media, keyboard hints, marks, and abbreviation states. The six heading levels share one weight and line height, then step down through `--neoverse-prose-heading-h1-size` through `--neoverse-prose-heading-h6-size`, so Markdown headings never collide with the interface title roles. Bold, italic, bold italic, inline code, strikethrough and links render from the same layer; bold or deleted text nested in a link keeps the link color. It intentionally does not own line length. Pair it with semantic layout roles such as `max-w-reading` or `max-w-reading-wide` so typography and page composition remain independent.

Use `.ui-section-title` on a native heading or a metric label. Its leading SVG gets an icon plate; `.ui-section-title--success` and `.ui-section-title--neutral` change the plate without turning the heading into a control. Keep a related action in its own button or link.

## Profile previews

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
