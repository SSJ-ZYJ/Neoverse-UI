# @neoverse-ui/glass-runtime

[Chinese](README.zh-CN.md)

Shared optional directional Aurora Glass edges for Neoverse UI. Aurora Glass is the single shared glass material; its Light, Standard, and Immersive tiers share the same name. Obtain display labels from `glassMaterial` in `@neoverse-ui/tokens`; see [material standards](../../docs/architecture/material-standards.md). Package and renderer identifiers remain stable.

In both themes, the WebGL rim brightens the underlying colors proportionally
where supported. The edge does not sample or displace neighboring pixels.
CSS still owns the surface tint, blur, and shadows;
see [edge reflection](../../docs/architecture/material-standards.md#aurora-glass-edge-reflection).

Opacity, clipping and overlay occlusion still apply. Light has a moderate
upper-left and lower-right focus; dark buttons retain their focused catches.
Reduced transparency disables the renderer. The CSS fallback uses alpha-only
gradient masks and backdrop brightness. The historical `native` backend remains
an explicit API option, but full-surface SVG displacement must not be made the
default or used as the Glass repair described in the
[repair guardrails](../../docs/architecture/material-standards.md#glass-repair-guardrails).

The WebGL renderer also recognizes the shared Input, Textarea, Select, choice
and Disclosure classes, plus `UiTable`, prose tables and prose details. It draws
one perimeter per table, leaving row separators and the single backdrop filter
to CSS. Scrolling no longer measures, observes or draws individual cells.
With CSS edges, the table itself paints the rim, not the last row.
Form panels use the shared CSS edge field described in the
[Overlay Contract](../../docs/architecture/overlay-contract.md). The optional
historical `native` backend does not extend its displacement filters to these
implicit control, disclosure and table surfaces. Native text inputs, disclosures and tables inside
top-layer popovers or modals retain their existing inset styling because the
shared canvas cannot reach them.

Animation tracking redraws moving edges and occluders. Background-position-only
and paint-only effects stay in CSS; visual-only animations (transform, opacity,
filter) on non-Glass, non-occluder descendants and `::view-transition` masks
do not spin edge repaints. Ordinary fades and translations away from Glass
do not force a full redraw when their bounds rule out overlap. Motion that
can cross a rim still updates occlusion. Layout-affecting CSS/WAAPI animations (including
non-Glass siblings that shift neighboring Glass controls, `details::details-content`
unfolds, and `neoverse-motion-start` events) stay tracked across the document,
and scrolls that move surfaces, clips or occluders share one update per display
frame with active motion. Only passive viewport resizes are capped at about
60 fps. Element `ResizeObserver` callbacks
repaint synchronously before paint, and one final settle frame is always drawn
when motion ends.

Glass follows document scrolling, nested scrollports, masks, sticky elements
and fixed controls automatically. One WebGL context draws all rims.
Transparent scrolling regions retain their fades while the edges blend with
the visible page rather than darkening pale controls. Where supported, CSS
anchors keep those edges attached during native scrolling. No per-page
opt-in is required.

During a document scroll the renderer indexes normal-flow surfaces by viewport
height. It remeasures nearby surfaces, fixed and sticky chrome, and long panels.
An uncovered, stationary fixed plane can retain its edges. Nested scrolls,
layout changes and active edge animations invalidate the window. The renderer
rechecks the full scene at rest; callers need no scroll timers.

With matching Tailwind styles, a Glass `UiCard` containing an inherited
`UiTable` temporarily stops sampling its backdrop while the document scrolls
if both are taller than the viewport. The card keeps its tint and shadow;
the tier filter returns at rest. This also works after WebGL initialization
fails. It never requests the opaque capture fallback.

`data-neoverse-glass-edge-pass="css"` explicitly requests CSS edges instead
for a container and its descendants. Use a matching version of
`@neoverse-ui/tailwind` to paint those edges.
When a non-rectangular clip, a filter other than blur, or a mask outside
the projection path affects a surface, the renderer uses this local CSS
pass automatically. The browser applies the effect to the edge and body
together. Unaffected siblings can keep their WebGL edges.

Fixed-size, single-line text-only readouts may opt in to the
`data-neoverse-static-readout` attribute. Text node replacement does not wake
edge rendering; structural and attribute changes remain tracked. Only use it
where text cannot change the surrounding geometry or occlusion.

Surface geometry tracks 2D CSS transforms (`rotate`, `scale`, `zoom`, `transform`
matrices) via oriented basis vectors rather than an inflated axis-aligned bounding
box. It resolves horizontal and vertical percentages against their respective
axes and clamps circular radii proportionally per CSS §4.5.
The renderer attenuates edge opacity during `filter: blur(...)` transitions, avoids
clipping `position: fixed` surfaces by non-containing `overflow: hidden`
ancestors, and excludes native top-layer elements (`:popover-open`, `:modal`,
leaving `overlay: auto`) from the document WebGL canvas while keeping them as
occluders so they never paint a duplicate lagging edge behind local CSS rims.
Elliptical corners, custom superellipse exponents, perspective and spatial
transforms use local CSS edges rather than a flattened contour.

## On-demand optical allocation

`mount()` installs observation only. It allocates the shared canvas, WebGL
context, shader program and buffers when the first drawn, eligible Glass surface
appears, so a page whose automatic surfaces all resolve to Solid keeps no optical
resources. The renderer responds to a Glass surface that mounts later and
releases the canvas, context, native SVG filters and cached maps after the last
eligible surface disappears. Hidden or fully transparent surfaces do not keep
WebGL active. On teardown the renderer explicitly releases the context when
`WEBGL_lose_context` is available. A fully suspended renderer may allocate
a canvas but leaves it clear until `resume()`.

The document canvas stays viewport-sized even inside a positioned `body`.
The default pixel ratio cap is 3 when the resulting buffer fits within
4,194,304 pixels and 2 otherwise. `maxDevicePixelRatio` overrides this policy
within the device's drawing limits. WebGL1 adapts the number of contour masks
to its fragment uniform budget. Without sufficient fragment precision or a
working program, CSS keeps the edges until a new mount retries initialization.

Edge and accent tokens accept `hsl()`, `oklch()` and `color(display-p3 ...)`
in addition to sRGB colors. The renderer resolves `light-dark()` in the
token's color scheme and converts the result to the sRGB rendering space.

## Pausing edge repaints for page transitions

`suspend()` and `resume()` are an incremental, opt-in lightweight path for
whole-page position/opacity transitions (for example a route slide). Calling
`suspend()` clears the edge layers so sliding surfaces never leave
frozen edge residue behind, withdraws any pending frame, and skips automatic
repaints: no document-wide surface enumeration, no `elementsFromPoint` occlusion
probes, no canvas redraw. Passing `suspend({ exclude })` omits the transitioning
subtrees while keeping stationary chrome (such as a fixed dock) painted.
WebGL redraws only the retained scene on viewport or retained-surface resize.
During full suspension even `refresh(true)` leaves the canvas clear.
With exclusions, `refresh()` updates only retained surfaces. Suspension
cancels pending scroll updates. `resume()` refreshes the full settled scene.
Both calls are idempotent.

```ts
// Start of a whole-page translate/opacity transition (omitting sliding route content):
renderer.suspend({ exclude: routeContainer });
// When the transition settles (and from a failsafe timeout, in case the
// transitionend/animationend event never fires in a background tab):
renderer.resume();
```

Safety boundary: the lightweight path is only for position and opacity changes.
After a stacking-order or top-layer change, call `resume()` or, with
exclusions, `refresh()`. Do not suspend across transitions that scale surfaces or open
overlays. Reduced transparency and WebGL context loss still release the canvas
while suspended.

## Edge occlusion

By default, a moving card or Dock can skip hit tests when nearby content
cannot cover its rim. The renderer checks sibling branches, including content
that extends outside its parent, and reuses bounds outside known motion.
Scrolling, changes to the DOM and new motion can invalidate those bounds.
Scroll updates recheck possible overlap without treating every surface as
restacked. Pointer-transparent surfaces use CSS stacking order to compare
ordinary covers when the surface itself is absent from the hit-test stack.
When the geometry is ambiguous or too expensive to check, the renderer asks
the browser for paint order. No viewport observer or page-wide visibility
assumption is required.

When only tracked surfaces and explicit occluders can cover Glass edges in a
region, import `surfaceOcclusionProps` from `@neoverse-ui/glass-runtime` and
apply it to the container with `v-bind="surfaceOcclusionProps"` in Vue or
`{...surfaceOcclusionProps}` in React. Disjoint surfaces skip hit testing;
overlaps still use the normal edge probes. Omit the binding if ordinary
content can cover an edge.

Pointer-transparent overlays that are guaranteed to sit above ordinary Glass
surfaces can opt into edge occlusion with
`data-neoverse-glass-occluder="topmost"`. Do not use this marker on an overlay
that can be underneath those surfaces. Foreground occluders and overflow
clips share up to eight masks. If the full contour set does not fit, the
affected surface uses local CSS edges until the collection fits again.
The marker controls visibility and does not sample or
refract background pixels. Plain `data-neoverse-glass-occluder` elements join
rectangle tracking alongside Glass surfaces, so narrow occluders between the
five sample points are found and moving their boxes invalidates cached occlusion.

Native View Transitions launched through `@neoverse-ui/motion` (marked by
`data-neoverse-view-transitioning` on `<html>`) hide the viewport edge and chroma
canvases during snapshot capture and crossfade, keeping CSS tier blur unchanged.
For a page-only snapshot, disable root capture (`view-transition-name: none`
on the document element) and call `suspend({ exclude: page })` with the
captured subtree. The canvases keep drawing stationary surfaces outside it,
even when switching from full suspension. Full-page and theme captures keep
the canvases hidden.
The runtime observes that attribute and repaints with fresh occlusion when the
transition starts and finishes.

During a repaint, edges in the same scrolling region share ancestor clipping
measurements. Ancestor `clip-path: inset(...)` bounds also intersect the canvas
scissor. The renderer remeasures clipping on the next paint so nested scrolling
or reveal transitions neither expose edges outside a clip nor leave stale edges behind.

Browser zoom and viewport resizing share the normal edge repaint limit. The
last resize stays queued, and its paint uses the latest geometry and pixel
ratio. Palette entries remain cached when the resolved root tokens are unchanged.

Runtime unit tests cover WebGL selection, context loss and restore, shared canvas
reuse, frame scheduling and reduced-transparency transitions. Chromium integration
tests check the retained CSS blur, renderer ownership and no-WebGL fallback.
An isolated Linux Chromium + SwiftShader suite records lit/unlit pixel deltas
for edge continuity, corner response and interior leakage across three tiers,
two themes, fixed backdrops, scrolling DOM and repainted canvas content.
These diagnostics measure responses to actual backgrounds, not a 0.2.0
pixel match or spatial refraction.
Final appearance, live-backdrop behavior and performance still require
manual rendering acceptance.

```sh
bun add @neoverse-ui/glass-runtime
```

```ts
import { createGlassRenderer } from '@neoverse-ui/glass-runtime';

const renderer = createGlassRenderer();
renderer.mount();
```

For material contracts and runtime guidance, see the [Neoverse-UI repository](https://github.com/SSJ-ZYJ/Neoverse-UI).
