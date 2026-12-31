# @neoverse-ui/motion

[Chinese](README.zh-CN.md)

The single motion contract for Neoverse UI: tokens, the presence engine, and the
page-change choreography. Everything animated in the library resolves to what is
shipped here — components never hardcode durations, easings, or keyframes.

```sh
bun add @neoverse-ui/motion
```

Import the shared motion layer with:

```css
@import '@neoverse-ui/motion/css';
```

`@neoverse-ui/tokens` is installed as an internal runtime dependency.

## Layers

1. **Token scale** (`@neoverse-ui/tokens`): durations (`fast` / `standard` /
   `expressive`), easings (`linear` / `standard` / `emphasized` / `accelerate` /
   `spring`), travel distances, presence geometry, and the particle-dissolve
   timing. Under `prefers-reduced-motion` the whole scale collapses to instant.
2. **Semantic roles**: `feedback`, `state`, `spatial`, `enter`, and `exit`.
   Components reference a role, never a raw value, so one token edit retunes
   the system.
3. **Presence engine** (`.nv-*` classes): one enter/exit contract for every
   framework, driven by the `data-neoverse-motion` preset attribute.
4. **Layout motion**: `captureLayoutWidths` / `animateLayoutWidths` keep a group
   of boxes in step when their content changes size, `attachLayoutSizeMotion` /
   `attachLayoutReflow` track live DOM mutations, `attachScopedLayoutReflow`
   moves only opted-in retained layout items, and `captureLayoutHandoff` /
   `reconcileLayoutHandoff` reconcile keyed landmarks across DOM replacement
   (such as a pre-paint startup shell or skeleton swapping to live content).
5. **Page-change choreography**: nine standard View Transition presets
   (`fade`, `glide`, `slide`, `push`, `depth`, `veil`, `curtain`, `iris`, `morph`)
   with scoped `nv-page` / `nv-morph-*` snapshots and WAAPI fallbacks, plus the
   optional WebGL particle `dissolve` pipeline, all orchestrated by
   `startViewTransition()`.

## Anchor scrolling

Apply `.nv-scroll-smooth` to the element that scrolls, or to `html` for the
document viewport. With nested scrolling regions, apply it to each region that
needs to move. The browser animates native fragment navigation without changing
anchor alignment, keyboard behavior, or history. Reduced motion keeps the jump
immediate.

## Horizontal edge scrolling

`attachEdgeSpringScroll(scroller, content, options?)` returns a cleanup function. Put `content` inside a stationary `width: max-content; min-width: 100%; overflow: clip` wrapper inside the native scroller. Set `scroll-behavior: auto; user-select: none` on the scroller. Only the inner content translates; stretching does not extend the scroll range. Reduced motion retains direct dragging without coasting or spring travel.

Tune `dragThreshold` (6 px), `edgeResistance` (0.28), `edgeMax` (52 px), `inertiaFriction` (0.92 per 16 ms) and `springFrequency` (0.012 per ms). Use `onPress` to stop automatic alignment and `onDragStart` to dismiss hover feedback.

## Presence engine

Pick a preset, and elements arrive and leave along the same path — an exit is
literally the enter reversed, which is what keeps motion feeling continuous.

```vue
<script setup>
import { presence } from '@neoverse-ui/vue';
</script>

<Transition name="nv">
  <span v-if="open" v-bind="presence('pop', 'top')">…</span>
</Transition>
```

Presets: `fade`, `rise`, `sink`, `pop`, `veil`, `bloom`, `haze`, `sway`,
`spring`, `slide-start`, `slide-end`.
`pop` grows from the origin edge — point the origin at the launching edge with
`presence('pop', 'top')` so a popover grows out of its trigger (edge to edge).
`veil`, `bloom`, and `haze` carry the blur pass; `bloom` also grows from the far
scale, `haze` settles over the expressive duration without travel, `sway` lands
slightly tilted, and `spring` travels a short distance on a curve that passes
its endpoint once.

- `<TransitionGroup name="nv">` adds FLIP continuity: repositioned siblings
  glide (`nv-move`) instead of teleporting. Stagger entries with
  `staggerStyle(index)` from `@neoverse-ui/vue` (exits stay immediate).
- `.nv-appear` (or `presenceAppearClassName`) plays the preset on first
  render with zero JavaScript — mount-time entrances for spinners, check
  marks, tooltips.
- `.nv-vanish` drives the shared `UiPresence` exit in Vue and React, and React's
  `useUiPresence()` hook. The element stays mounted until its applied exit
  finishes or is canceled. If no exit animation applies, it unmounts immediately.
- `.nv-presence`: zero-JS enter/exit for top-layer `[popover]` surfaces via
  `@starting-style` + `allow-discrete`. Enter and exit are both interruptible:
  CSS transitions re-target from the current frame, and entering/exiting
  elements of the same list animate in parallel.

### Fallback profiles

Blur is a depth cue, not a requirement. Set `data-neoverse-motion-fallback`
(`presenceFallbackAttribute`) on any ancestor to force the declared fallback:

| Profile | Result |
| --- | --- |
| `no-filter` | Skips the blur passes; `veil` and `haze` arrive through near scale, `bloom` keeps its far scale. Also applied automatically by `@supports not (filter: blur(1px))` and usable as a low-power opt-out. |
| `fade-only` | Reproduces an engine without individual `translate` / `scale` / `rotate` properties: every preset collapses to its opacity change. |

`presenceFallbacks` lists both values. The Design Lab's Presence specimen renders
the same presets under each profile so the result is visible, not described.

## Layout width motion

A language, theme, or label swap changes how much room a group of boxes needs.
Animating that size change keeps the group on one curve instead of letting each
box — or the grid around it — jump.

```ts
import { animateLayoutWidths, captureLayoutWidths } from '@neoverse-ui/motion';

const samples = captureLayoutWidths(document.querySelectorAll('[data-resizing]'));
// …swap the content…
animateLayoutWidths(samples);
```

The two phases are required: the natural width only exists after the update.

- Only boxes with client rects are sampled, so a hidden breakpoint or a detached
  node never becomes an animation target.
- Every natural endpoint is resolved before the first animation starts. Animating
  one box changes the surrounding grid, which would otherwise skew the endpoint
  read for the boxes that follow.
- The animation is written as a `width` keyframe pair on the `spatial` role and
  releases its fill when it ends, so each box returns to automatic sizing.
- In either direction, compact labels marked `data-neoverse-size-motion-label`
  reveal only the text that fits. They stay on one line with no ellipsis or
  independent fade. The label clips, not the control's focus ring or material.
  For plain boxes without marked labels, expanding copy gets a temporary
  no-wrap and clip lock on the box itself. Finishing or canceling releases it.
- A box whose width did not change (within `tolerance`, 0.5px by default) is left
  alone. Calling `animateLayoutWidths` again during a run continues from the frame
  it reached, because the captured width is read from the animated style.
- Reduced motion, a missing duration token, or no Web Animations API resolves to
  no animation and the natural width.
- Endpoints are measured from the rendered layout, so consumers must let their
  fonts finish loading (`document.fonts.ready`) before measuring — a font swap
  during the update changes the natural width after the animation has started.

`captureLayoutWidths` and `animateLayoutWidths` are framework-agnostic; the Vue
adapter is `useLayoutWidthMotion` from `@neoverse-ui/vue`. For language changes,
use the [locale group](#appearance-and-control-size-transitions) instead of
installing a separate width watcher.

## Scoped layout reflow

`attachScopedLayoutReflow(owner, options)` provides placement-only motion for a
local, explicitly owned layout change. No measurement runs until the caller
calls `capture()` immediately before the state update, then `reconcile()` after
the DOM commit but before paint, and `dispose()` on unmount.

- Only direct children marked with `data-neoverse-layout-item`
  (`scopedLayoutItemAttribute`) move; mark an element or subtree with
  `data-neoverse-layout-static` (`scopedLayoutStaticAttribute`) to keep it in
  ordinary layout.
- The helper does not interpolate size, keep removed nodes alive, or observe
  viewport changes. Use normal CSS for responsive sizing and the layout handoff
  primitives for route or skeleton replacements.
- Glass paint owners, overlays, scaled or zoomed owners, and reduced-motion
  users are excluded; they receive the CSS layout immediately. Keep the owner
  small and do not wrap a shared overlay or application shell in it.

Vue and React expose `useScopedLayoutReflow` around the same primitive.

## Layout handoff motion

When a pre-paint startup shell or skeleton subtree is replaced by mounted live
content, persistent-element observers cannot follow the swap because the DOM
nodes themselves are replaced. Mark corresponding landmarks with
`data-neoverse-layout-handoff="<key>"` (`layoutHandoffAttribute`) and opt
variable-height containers (such as a page heading with a long description)
into height interpolation with `data-neoverse-layout-handoff-resize`
(`layoutHandoffResizeAttribute`):

```ts
import { captureLayoutHandoff, reconcileLayoutHandoff } from '@neoverse-ui/motion';

const snapshot = captureLayoutHandoff(root);
mountLiveApp(root);
const handle = reconcileLayoutHandoff(root, snapshot);
// handle.cancel() stops the run immediately and releases fills.
```

- Variable-height landmarks animate their `height` first on the `spatial` role
  so flow siblings ride along naturally instead of double-translating.
- Any remaining position offset FLIP-glides with an additive `translate3d`
  transform and releases its fill on settle without adding an opacity layer
  around Aurora Glass surfaces.
- Unchanged boxes (within `tolerance`, 1px by default), reduced motion, or
  viewport resize skip or cancel the run cleanly.

`attachLayoutHandoff(root, snapshot, options?)` cancels the previous managed run on that root and releases the handle when it settles. Call `cancelLayoutHandoff(root)` to interrupt it. `cssTimeToMilliseconds(value)` parses nonnegative CSS durations in `ms` or `s`, including `.68s`, and returns `NaN` for invalid input.

## Selection and navigation indicators

Motion owns the framework-neutral geometry for moving selection plates and
navigation markers:

- `attachSelectionIndicator(track, indicator, selectedSelector, options)` moves
  a control's selection plate between selected elements. `draggable` and
  `optionSelector` let Tabs and similar controls follow a horizontal drag and
  activate the nearest enabled option on release.
- `attachSelectionPlate(track, indicator, selectedSelector, options)` handles
  plates that move across layout wrappers and nested scrollports, clips the
  plate to the selected row's visible box, and accepts `groupSelector`,
  `layoutOwner` and `draggable` for Sidebar and Table of Contents.
  Sidebar sets `revealSelected` to keep the active row in view at the nearest
  edge of the track on selection, collapse or layout changes. This does not
  move focus or scroll ancestors. Pass `null` for the indicator to reveal rows
  without a moving plate.
- `attachControlSurfaceIndicator(track, indicator, { selection, onReady })`
  moves the ControlSurface or Dock marker and its selection plate in one
  transform. It divides out CSS `zoom` and ancestor `scale` to keep geometry
  in layout pixels. Dock enables `selection` for drag and width tracking.
- `attachSegmentedControlSlider(track, options)` moves the segmented thumb,
  previews the pressed option, and commits the nearest enabled choice on
  release.

`selectionReboundEasing(travel, clearance = 1.5, initialSlope = 0)` returns
a CSS easing for a single glide and return. Pass the signed distance to the
destination and available edge clearance in pixels. For a moving release,
pass `velocity * duration / travel` using matching time units. The curve
starts from rest after a pause or reversal and caps the incoming speed of a
flick. The `linear()` curve limits the rebound to 2% of the distance,
1.2 pixels and the supplied clearance. Moves shorter than four pixels settle
without overshoot. Subpixel moves use the standard glide.

Dock, SegmentedControl, Tabs and Sidebar pair this position curve with a
stretch along the direction of travel. Longer moves pull the leading edge
farther ahead, then the trailing edge catches up. During a drag the center
follows the pointer directly and the stretch relaxes when the pointer stops.
Only the selection background stretches, not the control, label or Dock line.
The selection glide lasts 10% longer than a spatial transition. Compact Dock
items stop at the first and last link, including after a mid-flight reversal.

`attachSelectionPlate` and `attachControlSurfaceIndicator` measure viewport
rectangles and divide out cumulative ancestor CSS `zoom` and `scale`;
`attachSelectionIndicator` and `attachSegmentedControlSlider` use layout offsets.
The draggable helpers accept `focusOnRelease` to apply the adapter's pointer
focus policy, and reduced motion keeps direct dragging while skipping the
settling glide.

## Disclosure motion

`animateDisclosure(element, expanded)` animates one mounted disclosure region
between zero and its natural height on the `state` role. Closing applies
`inert` and `aria-hidden` immediately and `hidden` when the height reaches zero;
opening removes those guards before measuring. An interrupted run continues
from the height currently on screen, inline `height` and `overflow` are restored
when the run settles, and reduced motion or a missing Web Animations API applies
the target state immediately.

```ts
import { animateDisclosure } from '@neoverse-ui/motion';

const animation = animateDisclosure(list, expanded);
await animation.finished;
// animation.cancel() stops at the current height.
```

The Design Lab uses it for Explorer specimen leaves and demonstrates it in the
Motion module's Disclosure motion specimen. Vue and React expose `UiCollapse`
as a declarative wrapper around `animateDisclosure`.

## Scroll reveal and stagger

`attachScrollReveal(element, options)` and `applyMotionStagger(container, options)`
reuse the shared presence presets (`data-neoverse-motion`) and enter timing tokens
for scroll-triggered entrances and sequential list/card waves.

```ts
import { applyMotionStagger, attachScrollReveal } from '@neoverse-ui/motion';

const reveal = attachScrollReveal(section, { variant: 'rise', threshold: 0.2, once: true });
const stagger = applyMotionStagger(grid, { variant: 'rise', step: 40, trigger: 'visible' });
// Dispose on unmount to disconnect observers and restore element attributes.
reveal.dispose();
stagger.dispose();
```

- **SSR and no-JS accessibility**: content renders visible in static HTML without
  `opacity: 0`; pending state is applied only after client mount when motion is
  enabled and `IntersectionObserver` is available.
- **Focus and reduced motion**: keyboard focus (`focusin`) on a pending subtree
  or `prefers-reduced-motion: reduce` reveals the region immediately.
- **Scroll containers**: mark custom scrolling containers with
  `data-neoverse-scroll-root` (`scrollRootAttribute`) or pass `root` explicitly.
- **Glass compatibility**: set `fade: false` when opacity transitions should not
  wrap Aurora Glass; settled reveals return to `data-neoverse-reveal="visible"`
  with no lingering transform, filter, or opacity layer.
- Vue and React expose declarative `UiReveal` and `UiStagger` components along
  with `useScopedLayoutReflow`, `useSharedElementTransition`, and
  `useLayoutWidthMotion`. Continuous JS scroll-linked parallax is intentionally
  excluded to preserve Glass optical stability and frame budgets.

## Appearance and control size transitions

`animateAppearanceChange` takes the update rather than owning the application's
theme or language state. Keep the control and surrounding UI mounted, and
update the live DOM inside the callback:

```ts
import { animateAppearanceChange, attachLayoutSizeMotion } from '@neoverse-ui/motion';

await animateAppearanceChange(
  () => { document.documentElement.dataset.theme = 'dark'; },
  {
    kind: 'theme-reveal',
    origin: themeControl,
    theme: { current: readAppliedPalette, next: 'dark' },
  },
);

// Mark a compact row once, or put data-neoverse-locale-group in its markup.
toolbar.setAttribute('data-neoverse-locale-group', '');
await animateAppearanceChange(
  () => {
    document.documentElement.lang = 'en';
    return renderLocale('en');
  },
  { kind: 'locale' },
);

// Mark the descendants that should resize with `data-neoverse-size-motion`.
const detach = attachLayoutSizeMotion(controlGroup);
// Call detach() when the group unmounts.
```

- `theme-reveal` expands a feathered circle from `origin`. Pass the trigger
  element for its center, including on keyboard activation. If a menu closes
  before the change, save `origin: { x: event.clientX, y: event.clientY }` when
  it opens. These are viewport CSS pixels: do not add scroll offsets or mount
  a temporary element. Pass `document` for a point in another document.
  `theme-fade` preserves a uniform crossfade; it also runs
  when a usable origin or animated mask is unavailable. The reveal duration and
  feather width are `--neoverse-motion-theme-reveal-duration` and
  `--neoverse-motion-theme-reveal-feather`.
  Add `data-neoverse-system-theme-motion` to `<html>` to transition registered
  colors when the OS palette changes. CSS handles this before the media query
  notifies JavaScript. An explicit `data-theme` or an active appearance snapshot
  takes precedence. Both theme presets also use these colors without View Transitions.
- Appearance motion animates only an outgoing snapshot; the live incoming DOM
  stays clickable beneath it. A new appearance request interrupts the current
  effect rather than queuing, without dropping the earlier DOM update.
  Leave `hasNamedElements` unset to keep named regions in the outgoing
  snapshot. For `locale`, browsers with `view-transition-scope` isolate the
  root's children without restyling all their descendants. Other browsers
  suppress descendant names for the capture. Set `true` to force suppression,
  or `false` to skip isolation only if neither state has named descendants.
  Pass `theme.current` and `theme.next` as resolved palette keys on each theme
  request. A request for the currently covered palette reverses the visible
  effect in place, without discarding the snapshot or repainting the viewport
  from a fresh start. Read the applied palette in `current`; the control can
  show the latest requested selection immediately. On reversal the update
  callback commits the requested palette once the old snapshot covers the
  live page again. Keep that callback scoped to applying the palette.
  The snapshot owns the palette interpolation. Color and shadow transitions
  started by the callback commit to their end values before the live page is
  revealed; existing effects and layout motion keep running.
  Mark a stationary segmented theme switch with `data-neoverse-appearance-chrome`
  and pass the selected button as `origin`. Start the theme change immediately:
  the snapshot leaves the switch visible and its thumb glides during the reveal
  or fade. On reversal the thumb moves immediately and the switch blends back
  as the reveal approaches the switch. Without View Transitions,
  this switch applies the palette once instead of fading inherited colors on
  every frame of the glide.
- `locale` crossfades the outgoing snapshot over the updated UI on the `state`
  role. Set the content and `document.documentElement.lang` in the same render
  batch. In Vue return `nextTick()`; in React commit with `flushSync`.
  The outgoing image waits for an asynchronous update without freezing the
  live language switch. Bind the control to the requested language right away
  and `UiDock`'s `widthMotionKey` to the language of the rendered labels.
  `data-neoverse-locale-group` (`localeGroupAttribute`) opts a row's direct
  children into synchronized width and placement motion on the `spatial` role.
  Keep these boxes mounted and use `data-neoverse-layout-static` to opt one out.
  Widths move flow siblings naturally; only residual offsets use
  [scoped layout reflow](#scoped-layout-reflow), with its Glass and overlay exclusions.
  Avoid marking wrapping paragraphs or applying a second width watcher to the row.
  A second language change continues from the displayed geometry. The returned
  promise waits for the snapshot and grouped layout. Without View Transitions
  the layout still moves; reduced motion applies the whole change immediately.
- `attachLayoutSizeMotion` animates the actual `width` and `height` of the same
  elements. By default it skips Sidebar navigation items and wrapping navigation
  rows: their container or text owns the size. Use `targets` to replace the
  default selection and `exclude` to omit matching subtrees. The default
  watches content, `class`, `style`, `hidden`, `data-size`,
  `data-scale`, `data-density`, `data-compact`, `data-variant`, `data-surface`,
  `data-empty-state-variant` and `data-orientation`. The default skips
  paint-only inline updates, scrollbar movement and width changes already
  animated by a Dock. `attributes` replaces the attribute list; include `style`
  explicitly if attribute selectors turn paint changes into layout changes.
  With `rootAttributesOnly: true`, only matching attribute
  changes on the root start motion. Newly inserted subtrees register their
  targets before the next root change; removed targets release their fills.
  Adding or removing content and streaming text do not restart other targets.
  For example, attach once with `{ attributes: ['lang'], rootAttributesOnly: true }`
  before loading cards, then update the root's `lang` and card copy together.
  Keep the group small, use stable DOM nodes,
  and detach on unmount. New elements, viewport resizes, and native resize
  gestures do not animate. Explicit CSS `zoom` changes can use a `zoom`
  transition on the spatial role.
  Mark a compact label inside a target with `data-neoverse-size-motion-label`,
  or pass its selector as `singleLineLabels`. During a size change, including
  a language change, the label stays on one line and clips only the text that
  does not yet fit. Label locking is scoped to the nearest owning target
  (`label.closest(targets) === element`), so an outer card or surface resize
  never locks labels inside nested child controls that did not resize. The label
  uses its normal typography and full text at rest without reserving space for
  other translations.
  For descriptions and other wrapping text, use
  `data-neoverse-size-motion-label="flow"` on a shrinkable block or flex/grid
  item. Put one text run inside it, or wrap rich inline content in a single
  child. The viewport clips a column measured at its destination width, so
  line breaks stay natural even while the parent is narrower.
  For a scrollport, put `data-neoverse-size-motion-label="content"` on the
  inner box (for example a table). The scrollport already clips it.
  Both modes work with `animateLayoutWidths` and `attachLayoutSizeMotion`.
  They apply only to width changes and release on finish or cancellation.
  Set `singleLineLabels: false` to skip label discovery. Size
  observation pauses during the animation and resumes after the fill is released.
  Disclosure calls that repeat the active target reuse the current run; direct
  state updates skip layout measurements.

### Keep translated actions on one line

For compact actions with a trailing icon, let the current label set the natural
width and keep it on one line. Keep the icon in a non-shrinking slot, use the
component's gap, and let the text alone truncate in a very narrow container.
Do not set the label track to the longest translation unless the surrounding
layout needs a fixed-width control; otherwise short labels leave a large gap
before the icon. For fixed-width controls, reserve space outside the label
and icon pair, and render only the current translation as the accessible label.
For intentional width animation, use the temporary no-wrap behavior in
`attachLayoutSizeMotion` or the dedicated layout width primitive.

The Transitions specimen (`foundation-motion-playground`) demonstrates all
three effects. The Inspector's isolated preview link follows its visible label.

## Page-change choreography

```ts
import { startViewTransition } from '@neoverse-ui/motion';

await startViewTransition(
  () => {
    route.content = next; // swap the DOM
  },
  {
    variant: 'push',
    direction: 'forward',
    target: outletElement,
  },
);
```

### Presets

Nine standard presets run on baseline View Transitions (with non-sticky WAAPI entrance and FLIP morph fallbacks when `document.startViewTransition` is unavailable) and require no experimental browser flags.

Following the shared-background continuity principle, **content-only presets** (`fade`, `glide`, `depth`, `veil`, `morph`) keep a shared page or card background stationary by targeting `contentTarget` / `[data-neoverse-page-content]` unless `background: 'surface'` is passed for genuinely distinct backdrops. **Whole-page presets** (`slide`, `push`, `curtain`, `iris`) transition the complete canvas-backed surface:

| Preset | Group | Motion | Best for |
| --- | --- | --- | --- |
| `fade` | Shared backdrop | Asymmetric content fade-through (`exit` before `enter`) | Unrelated lateral destinations |
| `glide` | Shared backdrop | Shared-axis content exit-then-enter (`--neoverse-motion-page-glide-distance`) | Documentation pages and workspace tabs |
| `depth` | Shared backdrop | Subtle Z-axis content zoom (`1.02` / `0.985`, exit before enter) | Overview-to-detail navigation |
| `veil` | Shared backdrop | Sequential foreground focus pull via `--neoverse-motion-page-blur` | Glass-rich surfaces with a static plate |
| `morph` | Shared backdrop | Smooth PPT-style shared-element geometry morph (`[data-neoverse-page-morph]`) over fade-through unmatched copy | Slide decks, hero element handoffs, and evolving layouts |
| `slide` | Whole page | Edge-to-edge side-by-side slide (`100%`) with canvas backing | Sequential steps and slide decks |
| `push` | Whole page | Opaque layered sheet glides over a dimmed recessed backdrop (`24%` parallax) | Hierarchical drill-down and pop back |
| `curtain` | Whole page | Opaque directional linear wipe with `--neoverse-motion-page-feather` | Editorial reveals and storytelling slides |
| `iris` | Whole page | Opaque feathered radial reveal anchored to `origin` (`Element` or `{ x, y }`) | Card or button launches into a detail page |

Set `variant: 'none'` (or `particle: false`) to run the update immediately, or call `stopViewTransition()` to cancel an active choreography. Check baseline View Transition availability with `supportsViewTransition()`.

### Shared-element preview and return

Give each work's cover a stable `data-neoverse-page-morph` key, and reuse that
key on its cover in the detail view. Pass the selected key as `morphKey` so
other covers fade with the grid instead of moving as separate snapshots:

```ts
function showWork(key: string, direction: 'forward' | 'backward') {
  return startViewTransition(
    () => renderWork(direction === 'forward' ? key : null),
    { variant: 'morph', morphKey: key, direction, target: galleryOutlet, resizeTarget: null },
  );
}
```

Use the same key on return, including when the router handles browser Back.
Keep the outlet mounted across the update, and render one visible cover for
that key per view. The update callback must commit the DOM and any scroll
restoration before it resolves (for example, return `nextTick()` in Vue or
commit with `flushSync` in React). The transition measures both endpoints;
the direction flag does not choose the card. Restore focus to the originating
card on return. When the two covers have different proportions, the image
fills the moving frame without stretching: excess content is cropped around
the center. Without View Transitions, WAAPI moves the incoming cover between
the same bounds. Reduced motion updates the view without animation.

The Design Lab's Page transitions specimen demonstrates this with a work grid.

### Direction, background mode, scope, and fallbacks

- **Direction (`direction`)**: `'forward' | 'backward' | 'up' | 'down'` (defaults to `'forward'`). Inline travel and `curtain` angles mirror automatically in `:dir(rtl)`.
- **Shared backdrop preservation (`contentTarget`, `background`, `[data-neoverse-page-content]`)**: Under default `background: 'auto'`, `fade`, `glide`, `depth`, `veil`, and `morph` resolve `contentTarget` or `[data-neoverse-page-content]` and apply `nv-page` to that transparent slot while leaving its outer card, shell, or document canvas stationary. Pass `background: 'surface'` when the next page introduces a different background, or use a whole-page preset (`slide`, `push`, `curtain`, `iris`).
- **Morph element matching (`[data-neoverse-page-morph]`)**: Mark persistent or corresponding elements across outgoing and incoming views with matching `data-neoverse-page-morph="<key>"` attributes. `variant: 'morph'` temporarily assigns deterministic `nv-morph-<key>` snapshot names (with duplicate-key protection and full cleanup on settle or cancel), and falls back to non-sticky WAAPI FLIP transforms when `document.startViewTransition` is unavailable.
- **Scoped region (`target`, `scope`, `resizeTarget`)**: Pass `target` (with default `scope: 'auto'` or `'region'`) to assign `view-transition-name: nv-page` solely within that outlet while disabling the `root` snapshot. Surrounding docks, toolbars, and sidebars remain live and unclipped, and `::view-transition-group(nv-page)` inherits the outlet corner radius (`--neoverse-page-transition-radius`). `resizeTarget` defaults to the region target and animates its height when the snapshots are ready.
- **Viewport capture**: Use `scope: 'document'` for long pages. It overrides explicit and discovered content slots and only resizes a container if you pass `resizeTarget`. When the root is the shared backdrop, the outgoing viewport stays in place beneath the incoming page so the browser canvas never shows through.
- **Mask and blur fallbacks**: Without `CSS.registerProperty`, `curtain` falls back to `glide` and `iris` falls back to `depth` in View Transitions. Under `no-filter` or `@supports not (filter: blur(1px))`, `veil` and `depth` omit the blur pass cleanly.
- **Live region (`nativeSnapshot: false`)**: Force the standard preset's WAAPI path on `target`, even when the browser supports native View Transitions. Use this for local edits that must remain inside the region's own clipping and stacking order.
- **WAAPI outlet fallback**: Without `document.startViewTransition`, passing `target` animates the incoming view via the Web Animations API (`fill: 'none'`) so Glass backdrop sampling is never locked after settle.

### Particle dissolve (`variant: 'dissolve'`)

1. **WebGL particle dissolve** — selected by `variant: 'dissolve'` (or by default when `dissolveSource` or `[data-neoverse-dissolve]` is present without another `variant`). When the browser has WebGL2, the leaving element is rasterized (experimental HTML-in-Canvas capture where available, synthetic theme-colored dust otherwise) and erodes into fine dust on a pointer-transparent fullscreen canvas; the incoming region fades in late (`--neoverse-motion-particle-enter-delay/-duration`). Tune sampling with `particleDissolvePresets` (`high` / `medium`).
2. **Crossfade** — without WebGL2 or with `particle: 'crossfade'`, the transition falls back to `fade`.
3. **Plain update** — reduced motion, or no View Transition support: the DOM update runs directly.

Force a dissolve pipeline with `particle: 'capture' | 'synthetic' | 'crossfade' | false`.

Guarantees:

- **Interruptible** — a new call skips the running choreography at its current frame; rapid navigation never queues.
- **Parallel** — every layer is `pointer-events: none` while animating; the new page is interactive while the old one is still settling.
- **Stable chrome** — use `target` for region scoping, or give persistent elements `view-transition-name` so they never flash between states.

## Token reference

| Group | Values |
| --- | --- |
| Durations | `fast` 140ms · `standard` 240ms · `expressive` 420ms |
| Easings | `linear` · `standard` · `emphasized` · `accelerate` · `spring` |
| Distances | `near` · `mid` · `far` (space-2 / space-4 / space-8) |
| Page | `duration` 360ms · `expressive` 520ms · `exit` 140ms · `enter` 240ms · `delay` 120ms · `blur` 8px |
| Particle | `duration` 910ms · `enter-delay` 455ms · `enter-duration` 234ms |

For architecture and contribution guidance, see the
[Neoverse-UI repository](https://github.com/SSJ-ZYJ/Neoverse-UI).

### Local depth transitions

`captureDepthTransition(view, snapshotLayer, options)` captures the outgoing
view before a synchronous update. Call the returned callback after the view
commits. Keep the live view and an empty, absolute, pointer-transparent
snapshot layer inside a clipped viewport. Set `origin` to a selected element
to pull the zoom toward it, or `direction: 'backward'` to reverse the depth.
Use `stopDepthTransition(snapshotLayer)` on teardown. Reduced motion skips
the animation, and no document-level transition is started.
