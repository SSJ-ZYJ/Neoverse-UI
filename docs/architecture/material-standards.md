# Shared material and interaction standards

Status: adopted

[Chinese summary](../zh-CN/architecture/material-standards.md)

Components use shared material and effect roles. Concrete optical values belong to
`packages/tokens/src/materials/glass.css`, `packages/tokens/src/semantic/effects.css`, and `packages/tokens/src/semantic/control-effects.css`; component tokens are compatibility
aliases and consumers never need a second material implementation.

## Shared material selection

**Material** identifies a paint family: `solid`, `frosted` or `glass`. A
**Surface Role** identifies a component responsibility, such as control, group,
panel or overlay. A **Surface Recipe** supplies paint for a role. A **Material
Scope** is a DOM region established with `data-neoverse-material`. A **Glass
Tier** controls Aurora Glass optics only. **Theme** selects colors separately.

Import `Material`, `materials`, `materialCatalog`, and `isMaterial` from `@neoverse-ui/tokens`.
`materialCatalog` is the single localized registry of material display names and short labels; UI pickers derive options from it instead of hardcoding material lists.
Set `data-neoverse-material` on the document, a subtree or the surface itself.
The closest recognized value wins; unknown values are transparent to resolution.
If none is present, the document uses Glass. This resolves in CSS before hydration.

An explicit `surface` selection wins over the scope and does not change the
scope for descendants. `none` adds no plate. `frosted` selects the Frosted
recipe for the element's surface role. Existing explicit `solid`, `subtle`,
`elevated`, `inset` and `glass-*` continue to name their treatments. `inset`
remains a Light-tier sample rather than the Solid Inset role.

Vue and React emit the same class for an unresolved role. Tailwind matches
recipes through symmetrical `@scope` boundaries (`solid`, `frosted`, `glass`);
only optical Glass recipes advertise a tier to the optional renderer. Native
top-layer promotion preserves DOM ancestry. Dialog, modal Drawer, Toast and
ContextMenu mirror the resolved invocation scope to their portal hosts,
including while the exit remains mounted.

Migrate from `MaterialMode` to `Material`, and from `MaterialSurfaceRole` to
`SurfaceRole`. Do not inspect `surfaceClasses` or `materialSurfacePresets`;
use `getSurfaceClass(selection, role)` for custom surface markup. Replace
selectors depending on automatic `material-auto`, `material-solid-*` or
`material-glass-*` classes with the role marker and the material scope.

## Continuous corner geometry

Round uses circular arcs. Continuous uses a native
[CSS superellipse](https://www.w3.org/TR/css-borders-4/#corner-shaping)
(`superellipse(1.58496)`, approximately `x³ + y³ = 1` in each quadrant).
The cubic profile spreads the turn across more pixels on compact controls
while still joining the straight sides with zero curvature. Capsule pairs the
pill radius with Round ends. At the same radius Continuous cuts less off the corner than
a circular arc. Continuous defaults therefore use the next larger size on the
radius scale without changing box dimensions. Inner plates subtract the
boundary and inset from the owner's radius, stopping at zero.

| Default radius | Round fallback | Continuous |
| --- | --- | --- |
| Compact control and rounded avatar | 8px | 12px |
| Field, rounded group and menu | 12px | 16px |
| Card and rounded Dock | 16px | 24px |
| Panel | 24px | 32px |

Small standalone targets use Round by default. Checkboxes and tree toggles
use `xs`; icon buttons, pagination keys and their indicator, table page buttons,
calendar keys, combobox toggles and code copy buttons use `sm`. A grouped
icon button still follows its control surface. These defaults do not override
an explicit `radius`.

In both Vue and React, pass `radius="sm"` for an 8px radius regardless of
renderer. `ControlRadius` accepts `none`, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`
and `pill`. `none` squares the corners; `pill` uses circular ends. Omit
`radius` to keep the component's default or its `shape` choice. An explicit
radius takes precedence over `shape`. It applies to the painted plate and its
inset selection, not unrelated children or the popup opened by a field.
Card tabs keep their bottom seam and underline tabs keep their line.

The option is available on buttons, actions, navigation items, grouped controls,
tabs, pagination, text and selection fields, pickers, checkboxes, file uploads,
surfaces, cards, scroll areas, tables, carousels, disclosures, badges, tags,
avatars and notices. `UiSkeleton` still accepts a CSS length for rectangles.
To compare a subtree against Round at the same radius, set
`--neoverse-corner-shape: var(--neoverse-corner-round)` on its owner.
For custom pill geometry pair `--neoverse-radius-pill` with
`corner-shape: var(--neoverse-corner-capsule)` rather than changing only the length.

- With `@supports (corner-shape: superellipse(1.58496))`, Solid, Frosted and Aurora Glass
  share Continuous on cards, painted surfaces, scroll areas, overlay panels,
  rounded groups, docks, tabs, segmented controls and their selection plates.
  Text buttons, fields, rounded avatars, carousels, tables, title and
  rectangle skeletons, section icon plates and highlighted text follow the same
  choice. Skeleton line bars keep their capsule ends. Use `rounded-card`, `rounded-panel`,
  `rounded-control`, `rounded-control-inner` or `rounded-control-compact` for
  custom rectangular plates. `rounded-pill` and `rounded-full` keep circular
  ends. Circular controls, Tooltip pointers and special markers retain their contours.
  Modal drawers require CSS curve cutouts and style queries as well: the
  shadow, panel and scrim hole switch together.
- Without native shape support the Round defaults apply. The optional
  native displacement backend also selects Round across the document,
  including non-Glass occluders. CSS-only edges and top-layer overlays
  follow their own surface; no script or renderer is required for CSS corners.
- Portaled dialogs, drawers, menus, notifications and form panels follow the
  invoking scope's `--neoverse-corner-shape`, not the trigger's own silhouette.
  A circular trigger can open a Continuous panel. A local Round scope also
  applies to nested panels while open, without changing adjacent scopes.
- Use matching Tokens, Tailwind, Overlay Runtime and Glass Runtime releases. WebGL reads the
  computed shape and scaled radii of each surface and mask independently.
  Near Continuous corners it projects the cubic radial residual onto the
  analytic normal. Partially covered pixels attenuate the final highlight
  so a bright catch cannot turn the outer curve into a staircase.
  The saturation path and drawer cutout approximate each
  quarter with two cubic curves. These are not pixel-exact distance or
  rasterization guarantees. Foreground occluders and overflow clips share up
  to eight masks, subject to the device's fragment uniform budget. A contour
  set that does not fit, an elliptical corner, a custom superellipse exponent,
  a spatial transform or an unsupported clip uses local CSS edges instead of
  dropping a mask or flattening the shape.

Compare the rendered rim against the browser's painted contour, including
mixed-material occlusion, scale changes and both themes. Inspect the four
arcs, adjoining edges, body blur and stationary frames together; the
[Glass repair guardrails](#glass-repair-guardrails) still apply.

## Three-material design system

Solid, Frosted, and Aurora Glass are equal first-class materials sharing brand
colors, typography, corner radii, spacing, component density, interaction
semantics, and motion roles while expressing three independent surface languages:

| Material | Core character | Rendering mechanism | Glass Runtime |
| --- | --- | --- | --- |
| Solid | Opaque, crisp, low backdrop dependency, tonal elevation | Native CSS | Never |
| Frosted | Translucent, strongly diffused, matte depth without an optical rim | Native CSS `backdrop-filter` | Never |
| Aurora Glass | Optical transparency, specular edge catches, multi-tier depth | CSS + optional Glass Runtime | Eligible Glass surfaces only |

Concrete foundation values live in `packages/tokens/src/materials/glass.css` (Aurora Glass),
`packages/tokens/src/materials/solid.css` (Solid status plate compositions),
`packages/tokens/src/materials/frosted.css` (Frosted scales and per-role recipes),
and `packages/tokens/src/themes/{light,dark}.css` (theme palettes). Glass optical
parameters never leak into Solid or Frosted token contracts.

Solid and Frosted share a restrained blue-gray palette: near-white and mist
blue in Light, slate and navy in Dark. Resting surfaces separate through tone
and soft shadows rather than decorative hairline borders or zero-blur shadow
strokes. Component dividers, explicit outlined variants, functional control boundaries, focus
rings, validation, and forced-colors affordances are independent of surface paint.
Brand and status colors remain available for semantic roles.

In Light, text fields, control groups and tab strips use a pale ice blue
rather than a gray fill. Glass docks and disclosure controls share the field
tint. The page, surrounding panels and reading surfaces retain their own colors.
With reduced transparency, fields, groups and switch tracks still have a fill
distinct from the panel.

In Dark, neutral controls separate from the canvas and from the panel or group
behind them. Check the composited fill, not just the text or the shadow.
Glass panels and floating chrome stay dark. Give control groups, docks, and
table cells their own lighter tint rather than lifting every Glass surface.
Docks and group tracks use less slate tint than table cells and lift the
sampled backdrop instead, so changes in dark content remain visible.
Ghost actions and surfaces set to `none` still borrow their background.

## Material runtime and switching

The Playground, the frame route and the React fixture resolve material through
one framework-neutral module (`runtime/material-runtime.ts`). The server-rendered
HTML document emits the initial `data-neoverse-material` attribute and the pre-paint
startup script reconciles any persisted `material` preference before the first paint.
A `?material=` value is a temporary preview resolved by the same policy and never
writes a preference; a reload keeps the last interactive choice. Material stays
independent of Theme, Locale, Stage background and Showcase surface, and the
attribute remains the only live contract.

The toolbar exposes Glass, Solid, and Frosted through the shared
SegmentedControl or a touch cycle control, derived from `materialCatalog`. Shell
chrome follows the global scope. Editable specimens in the Inspector also support
a session-local Material Scope override (`Inherit global`, `Solid`, `Frosted`,
`Aurora Glass`) plus explicit surface presets where applicable. Switching does not
reset the specimen session, form values, selection, focus, scroll or zoom.

Switching uses the appearance snapshot (`material-fade`) instead of
interpolating blur, refraction or shadows. Reduced motion and engines without
the View Transition API swap immediately. Rapid requests and simultaneous Theme
and Material switches settle on the latest selections: a canceled snapshot commits
its pending update before the newer transition starts, returning to the current
DOM material cancels any in-flight transition cleanly, and no optical edge,
overlay flash or layout jump survives the swap.

## Frosted material

Frosted uses a translucent theme tint to reveal broad backdrop color and a
strong blur to obscure texture and detail. Modest saturation and soft ambient
shadows separate it from the backdrop without a decorative outline. It uses no
Glass Tier, directional optical rim, chromatic dispersion, JavaScript runtime,
or backdrop capture.

`cssVariables.material.frosted` exposes theme-owned fills, shadows, interaction
washes, selection and primary fills, scrim, and per-role blur, saturation, and
fill opacity. Opacity applies to the fill only, not to text or controls:

| Surface Role | Standalone Blur | Saturation | Fill Opacity | Nested Behavior |
| --- | --- | --- | --- | --- |
| `panel` | 30px | 110% | 60% | Skips blur (`none`), steps to `panel-nested-fill` and softer shadow |
| `overlay` | 36px | 114% | 70% (`dialog`: 74%) | Always samples independently (floating spatial plane) |
| `compactOverlay` | 24px | 110% | 72% | Always samples independently |
| `group` | 22px | 106% | 54% | Skips blur (`none`), steps to `group-nested-fill` |
| `control` | 18px | 106% | 60% | Skips blur (`none`), steps to `control-nested-fill`; ghost controls stay transparent |
| `table` | 26px | 110% | 64% | Samples once on `<table>`; cells never own individual backdrop filters |
| `field` | 16px | 106% | 68% | Skips blur (`none`), steps to `field-nested-fill` |

In Solid and Frosted, Tabs and SegmentedControl show selection as a lighter
opaque blue-gray fill with the same label color and weight. They add no
decorative border, shadow, or marker. With `prefers-contrast: more`, the
selection fill and its paired ink switch to a higher-contrast palette in the same hue family.
Frosted tracks use more tint than generic groups to stabilize label contrast
over colored backdrops.

Compact non-sampling components in Frosted (`UiBadge`, `UiChoice` controls,
`UiSkeleton`, segmented/tab/pagination active indicators, inline `code`/`kbd`)
always keep `backdrop-filter: none` so dense UI never allocates excessive
compositing layers. `UiNotice` samples only when standalone.

### Frosted capability detection and degradation

Frosted paints a 100% opaque theme-owned fallback fill
(`--neoverse-material-frosted-base*`) first, and upgrades to translucent fills
and `backdrop-filter` only behind
`@supports ((backdrop-filter: brightness(1)) or (-webkit-backdrop-filter: brightness(1))) and (color: color-mix(in srgb, Canvas, CanvasText))`.
Under `prefers-reduced-transparency: reduce`, Frosted reverts cleanly to those
opaque base fills with `backdrop-filter: none` while preserving the user's
stored `material` preference and interactive state. Under `forced-colors: active`,
system `Canvas`, `CanvasText`, `ButtonText`, and `Highlight` colors take over
with zero blur or shadows. Capability checks never sniff User-Agent strings.

## Solid material

Solid is an independent opaque material, not the reduced-transparency version
of Aurora Glass. `cssVariables.material.solid` exposes the theme-owned palette,
nested panel stepping (`raised-nested`, `nested-shadow`), grouped control
elevation (`control-in-group`), disabled plate, filled semantic button tones
(`primary`, `danger`, `success`, `warning`, `accent`), and status plates.
Controls lift off panels with opaque fills and short contact shadows;
controls inside a `group` lift onto a dedicated fill. Nested panels step by
tone with a softer shadow, recessed surfaces use a distinct fill, and floating
overlays use broader shadows. Set the Canvas role on an application-owned
background; choosing a material scope does not repaint a consumer's page.

The [component matrix](../../contracts/component-matrix.json) records which
roles each public component owns. Control and Inset keep functional focus and
validation feedback; selected checkboxes, radios and switches use the paired
Primary fill and foreground. Selection distinguishes transient feedback from
the persistent active item. Quiet selection surfaces use muted blue-gray fills.
Tabs and SegmentedControl share the tonal track and selection treatment
described above. Solid and Frosted navigation selections (both active items and
sliding track plates) use clean matte plates without decorative gradients,
inset bevel strokes, shadows, or `backdrop-filter`: Solid uses an opaque
mist-azure or deep slate-azure fill, while Frosted uses a translucent wash in
the same palette with an opaque reduced-transparency fallback. Unselected dark
navigation labels lift onto the clearer shared resting foreground, and
`prefers-contrast: more` steps the active plate, label, and indicator onto the
stronger paired contrast tokens.
Selection indicators keep the accent. Status badges keep their semantic hue in
Solid: bright status ink on the dark tint, deep status ink on the light tint.
Neutral badge and Notice text stays secondary in both materials. No separate
accent hue is introduced; status and placeholder fills use opaque theme colors,
without sampled blur or a glow.

Tabs follow the nearest material scope for Group and Selection paint. The
[visual variant](README.md#tabs-appearance) does not select a material.
An Overlay adds a separate scrim only for modal presentation. Tooltip pointers
use their body's fill. A scope on a multi-element form component belongs to
the shell that owns the native input and its painted siblings.
Combobox and MultiSelect apply the same scope to the field and its open
options panel. Removing the override restores the parent material on both.
The shared selection in Dock and Sidebar follows the active NavigationItem's
nearest valid material, even when the item has its own scope.

TerminalSurface owns the outer plate; its internal header and body use Group
and Inset in automatic Solid. Prompt, Echo, Line and Transcript retain their
terminal colors and do not add another plate. Prose reuses the same table and
disclosure recipes as their component counterparts. Top-level quotes and code
blocks use Inset; inline code and keyboard tokens use Group.

Use `?material=glass`, `?material=frosted`, and `?material=solid` on an existing
Design Lab or React fixture route, together with `?theme=light` or `?theme=dark`,
to inspect a specimen. The query scopes the preview only; it does not set a
preference or replace explicit surface presets.

## Surface nesting and backdrop ownership

Material scope inheritance (`data-neoverse-material`) and backdrop-sampling
ownership are separate mechanisms:

- Any of `solid`, `frosted`, and `glass` can nest arbitrarily inside any other
  material scope. Symmetrical `@scope` boundaries prevent token, filter, shadow,
  and pseudo-element leakage across material transitions.
- Inside **Solid**, nested `panel` surfaces step to `raised-nested` with a
  softer `nested-shadow`, and `control` surfaces inside `group` lift to
  `control-in-group`.
- Inside **Frosted**, descendants of a Frosted backdrop-owning plane (`panel`,
  `group`, `overlay`, `compactOverlay`) inherit `--neoverse-frosted-nested-filter: none`
  and stepped nested fills so same-material nesting never double-blurs or
  multiplies compositing layers. Floating `overlay` and `compactOverlay` planes,
  nested material scope roots (`[data-neoverse-material]`), and explicit Glass
  surfaces reset those nested tokens so they keep independent sampling.
- Inside **Aurora Glass**, independent surfaces default to `glassNesting="local"`
  and keep their own optical tier; layouts that deliberately borrow a parent
  plane opt in with `glassNesting="inherit"` (which also works in Solid and
  Frosted scopes).
- In Glass and Frosted scroll areas, nested fields sample the same backdrop
  whether the content fits or scrolls. Across all three materials, `UiScrollArea`,
  the Playground side panels and the library directory fade only edges with
  more content to scroll into view. Text and icons stay sharp. Fixed headings
  and scrollbar rails stay visible. Time wheels and dialog bodies use the same
  fade, limited to leave the selected row and the content inside the dialog
  gutters fully visible. Forced colors and reduced transparency disable the fades.
- Component-specific WebGL edge/shadow overrides (inputs, choices, tables) stay
  scoped strictly inside Glass boundaries so activating the optional Glass
  renderer for one explicit Glass surface never alters Solid or Frosted siblings.

### Scrolling dense tables and card lists

Keep one backdrop per visual group. In Chromium, a long list with separate
`backdrop-filter` effects on every avatar, badge, button and progress track
can flicker during scrolling. Text or parts of the page header can disappear
even when the elements remain in the DOM. Repeated backdrop sampling increases
compositing work. There is no fixed safe row count.

- **Table:** `UiTable` bodies start a Solid scope automatically. The table keeps
  its own material. Inside a card, use `glassNesting="inherit"` (Vue:
  `glass-nesting="inherit"`) on the table to let the card own the backdrop.
  With Glass Runtime mounted, if the table and card are both taller than the
  viewport, document scrolling temporarily stops the outer card's sample
  without switching its tint or shadow. The blur returns at rest. This does
  not use the opaque route-capture fallback or affect fixed and sticky chrome.
- **Card grid:** put `ui-solid-content` on each `UiCard`, not on the grid.
  Each card keeps its current material. Its direct children start Solid scopes,
  so automatic controls at any depth need no additional blur.
- **One panel with many rows:** put `ui-solid-content` on the panel, or
  `data-neoverse-material="solid"` on the inner list. Setting that attribute
  on the panel itself also removes the panel's automatic blur.

```vue
<UiCard class="ui-solid-content">
  <UiAvatar name="Alex" />
  <UiButton variant="secondary">Edit</UiButton>
</UiCard>
```

In React use `className="ui-solid-content"`. A valid `data-neoverse-material`
on a child or `tbody` overrides the implicit scope. Explicit surface presets
still apply. Use a local override for a genuinely independent surface, not
for each row.

To check a suspected regression, scroll a full list to the end and back with
GPU acceleration enabled. Check the header and text visually, then inspect
computed `backdrop-filter` values. In Aurora Glass, the owning card should
blur the background at rest and its automatic controls should report `none`.
DOM visibility alone cannot detect missing paint.

## Aurora Glass tiers

**Aurora Glass** is the only display name for the shared glass material. Light, Standard, and Immersive are tiers of that same material, not separate glass styles. The `glass-*` surface values, CSS
classes/variables, package names, and existing TypeScript APIs are stable
technical identifiers and do not designate other glass styles.

Consumers obtain the shared name and short tier names from Tokens:

```ts
import { glassMaterial } from '@neoverse-ui/tokens';

glassMaterial.name.zh; // localized Chinese display name
glassMaterial.name.en; // Aurora Glass
glassMaterial.tiers.subtle; // { zh: localized tier name, en: 'Light' }
glassMaterial.tiers.elevated; // { zh: localized tier name, en: 'Standard' }
glassMaterial.tiers.immersive; // { zh: localized tier name, en: 'Immersive' }
```

The tier keys map to the stable surface values below. Blur, frost, refraction,
and transparency describe optical properties, not additional material names.

| Tier | Surface | Blur | Background opacity | Default use |
| --- | --- | --- | --- | --- |
| Light | `glass-subtle` | 12px | 15% | Inset and reading surfaces, chrome |
| Standard | `glass-elevated` | 18px | 20% | Cards, popovers, select panels, terminal |
| Immersive | `glass-immersive` | 24px | 30% | Explicit immersive surfaces |

Opacity means the alpha of the background fill, not CSS `opacity` on the whole
element. Both themes apply one fill to each surface. Standard Dock uses 14%
fill and the Light tier's 12px blur while retaining Standard saturation and
edges. Light-tier buttons, control groups, segmented controls, tab strips and
slider tracks use 10% fill. These adjustments belong to the control itself;
cards, overlays and nested surfaces keep their own recipes.

Dark filled buttons scale the selected tier's blur by
`--neoverse-control-button-blur-scale` (0.5), giving
6/9/12px sampling so compact controls retain softened background detail. Light
buttons use scale 1; saturation, contrast and brightness remain tier-owned.
Two independent
surfaces layered together still composite; grouping owners explicitly use
`surface="none"` or `glassNesting="inherit"` for borrowed material. Ghost controls
have no independent plate. Navigation's persistent selection plate is a
component-owned plate rather than transient Ghost feedback, so it samples the
backdrop even when the item's interaction surface is `none`; hover and press
still paint only a local wash. Reduced transparency uses an opaque tint and no
blur.

## Aurora Glass edge reflection

Glass edges follow document scrolling, nested scrollports, sticky elements
and fixed controls without page configuration. A shared WebGL context draws
the rims. Independently scrolling regions keep their own clips and fades.
On a transparent scrollport or masked group the two passes blend against
the composited page, so light fields and switches brighten instead of showing
a dark outline. CSS anchors track native scrolling where supported; other
engines use the scheduled scroll update. An opaque bounded group can host
both planes directly. The renderer never copies the page background.

During continuous document scrolling, the renderer remeasures nearby surfaces
and independently positioned chrome. Static fixed planes can reuse their
edges when neither geometry nor occlusion can have changed. Layout changes
and nested scrolls invalidate the cached window. The full scene is measured at
rest unless suspension, capture or teardown has taken ownership.

To explicitly request CSS edges, set `data-neoverse-glass-edge-pass="css"`
on a container. The container and its DOM descendants keep local CSS edges and
their own tier blur. Siblings keep their existing renderer. Removing the
attribute returns eligible surfaces to the renderer unless another ancestor
still requests CSS edges. Use matching Tailwind and Glass Runtime releases.

A SegmentedControl with `surface="none"` directly in a painted ControlSurface
group reuses the tray blur for its moving selection. This does not change
the blur of a standalone control.

The light shader retains its directional edge profile and 0.34 edge-response
ceiling. Large light surfaces use edge opacities 0.36 / 0.38 / 0.40 without an
extra light alpha gain.

In both themes, the shared WebGL canvas encodes a neutral, partially covered
color-dodge signal. The compositor lifts the existing backdrop channels
proportionally rather than lifting the weaker channels toward white. Dark
surfaces use a higher exposure scale to keep the fine rim visible on dark
backdrops. The upper-left and lower-right catches share one lighting profile.
The light follows each arc onto the adjoining straight edges without widening
the rim. With matching radii and a uniform backdrop, the two catches have
the same brightness and color response after a half turn. Different backdrops
can still produce different colors.

On light panels, coverage follows edge opacity, with a softer limit on large
panels. Each channel gets the same proportional lift until it reaches its
available headroom. A softer inner band preserves the backdrop color on pale
surfaces. Only the light theme adds a saturation pass. Both corners use the
same falloff, preserving the backdrop hue and limiting the change in RGB
channel spread to six levels per stroke before lighting. Dark uses the
proportional lift alone so it does not exaggerate blue on cool backdrops.

Tall panels keep a fine highlight along both vertical sides between the
diagonal catches. It peaks just inside the silhouette and fades into the
quieter arcs without widening the rim or changing the body tint and blur.

Browsers without color dodge keep the overlay transfer in either theme, using
equal channel gain in dark. CSS still owns the body tint, blur, and shadows.

The edge reacts to the pixels immediately underneath it, but does not sample
neighboring pixels or bend their position. This is backdrop-dependent
compositing, not spatial refraction.

Opacity, clipping, and overlay occlusion still apply. On large light surfaces,
the upper-left and lower-right catches use the same inward falloff. The
lighting eases from each straight edge into its arc, so the join does not
create a second highlight. Dark surfaces share one moderate diagonal corner
focus (`0.5`) across both wide panels and controls so straight button rims do
not vanish and card corners remain legible. The catches use the same nominal
diagonal reach (`shortSide * 0.36`, capped) and tangential normal easing as
Light. On dark compact controls the radius extends the taper onto the straight
edge instead of ending the highlight at the tangent. Round buttons follow the
normal alone. Covered-area lift stays
restrained and scaled by surface size (`64..144px`). To recover the quiet
straight-edge response of the 0.4 release on dark backdrops, large panels and
wide, shallow rails apply a partial overlay-equivalent lift through the current
compositor. The diagonal lighting profile still shapes the catches. Body blur and light
transfer are unchanged, and both catches remain part of the continuous fine rim.
Reduced transparency disables the renderer. The CSS fallback confines backdrop
brightness to a thin, rounded rim. Its diagonal alpha mask eases into a nonzero
minimum on the other two corners, including on wide surfaces. The historical `backend: 'native'`
option remains available for compatibility, but must not be used as the repair
approach prohibited below.

The renderer activates only when a drawn surface advertises optical eligibility
or explicitly selects a Glass tier. Pure Solid and Frosted pages own no optical
canvas, WebGL context, shader program or buffer. Adding an eligible surface can
activate the renderer; removing the last one releases the context, native SVG
filters and cached maps unless a whole-page transition suspends it first. While
`document.hidden` is true, scheduled frames and activation probes pause cleanly
and resume with a fresh pass on `visibilitychange`. `mount()`, `refresh()`,
`suspend()`, `resume()` and `destroy()` retain their contract.

The compositor moves existing edges with their surfaces. WebGL updates newly
exposed edges, clips and occlusion as the viewport moves. A scrollport nested
inside a Glass surface whose own content holds no Glass surface or occluder
cannot move that surface's perimeter, so it does not repaint it; sidebar content scrolling
inside a Glass panel therefore leaves stationary rims above it untouched.
Relevant scrolls share one update per display frame, including on high-refresh
displays. The viewport resize rate limit never defers a pending scroll update.

The body tint keeps the DOM border box in both the canvas and CSS edge paths.
For axis-aligned magnification, the runtime derives corner scale from the
resolved CSS transform rather than rounded layout dimensions. As the saturation
stroke grows with magnification, its path moves inward to keep the stroke from
extending past the rounded contour.

Whole-page position/opacity transitions can opt into the renderer's
`suspend()` / `resume()` lightweight path, which clears transitioning edges
(or keeps stationary chrome painted via `suspend({ exclude })`) and defers
enumeration and occlusion probes until one full refresh on resume.
A fully suspended canvas stays clear even on `refresh(true)`. Partial
suspension permits refreshes of the retained surfaces. See the
[glass-runtime README](../../packages/glass-runtime/README.md#pausing-edge-repaints-for-page-transitions)
for the safety boundary.

Native View Transitions marked with `data-neoverse-view-transitioning` on
`<html>` hide both viewport canvases by default. For a page-only snapshot, keep
`view-transition-name: none` on `<html>` and `<body>`, name only the outlet,
and call `renderer.suspend({ exclude: outlet })` before capture. The WebGL and
chroma passes then show only the uncaptured surfaces. If the header moves,
start with `suspend()` and switch to `suspend({ exclude: outlet })` when it
settles, even during the fade. Clear the transition marker and call `resume()`
on completion or cancellation. Full-document, appearance and item snapshots
still exclude both canvases. Use matching Glass Runtime and Motion versions.

Edge suspension does not change body blur. To pause a single Glass surface
during capture, set `data-neoverse-glass-sampling="paused"` directly on that
surface. Tailwind applies the tier's opaque fallback without pausing its edges
or its children's samples. Remove the attribute on completion or cancellation;
the current theme, material and transparency preference apply immediately.

WAAPI fallback transitions without a native snapshot keep tracking geometry per
frame, including `transform`/`translate` motion on fixed or sticky chrome and
explicit `data-neoverse-glass-occluder` elements over stationary surfaces.
Elements carrying `data-neoverse-glass-occluder` (any value) also join
rectangle-based overlap tracking between the five hit-test sample points and
invalidate cached occlusion when they move, appear or disappear, even if a
fade leaves the box stationary. A transform-only change on a bounded surface
rechecks both its previous and current footprint, not distant stationary
surfaces. A region using `surfaceOcclusionProps` must declare every possible
cover: the renderer skips hit tests outside their bounds. Leave this optimization
off for regions with untracked overlays. Ancestor `clip-path: inset(...)` intersects
the canvas scissor, and `[data-neoverse-particle-capture]` clones paint
local CSS glass rims because the shared canvas cannot enter a capture texture.

### Elevation without decorative outlines

Do not use borders, outlines or uniform inset shadow rings to separate surfaces
in either theme. This includes Card, Surface, Dock, Drawer, reading plates and
their loading states. Preserve the backdrop-dependent Glass rim and directional
lighting. Keyboard focus, validation, state indicators and forced-color
boundaries are functional cues, not decoration.

Use `ui-surface-floating` on window-anchored Glass toolbars and side panels.
The tint and soft outer shadow separate them from a flat canvas. Allow visible
overflow on the surface and clip scrolling content inside it. The shadow paints
on `::after` before and after renderer startup. Reduced transparency moves the
same shadow onto the opaque surface without adding a stroke. Solid and Frosted
keep their own recipes.

Token and runtime tests guard tier optics, shader composition, frame scheduling,
canvas ownership and reduced-transparency transitions. Chromium integration tests
also verify the CSS blur and fallback when WebGL is unavailable. The isolated
Linux Chromium + SwiftShader optical suite records actual lit/unlit edge
pixels across both themes, three tiers, the shared backdrops, scrolling DOM
and repainted canvas content. The short CI suite checks measurable edge
regressions. Do not use 0.2.0 output RGB values as a pass criterion: its
source-alpha blend does not represent the current backdrop-dependent lighting.
Keep the token inputs and the directional, continuity and blur checks.
Appearance and hardware performance still require manual rendering acceptance.

### Compact Glass edges

On a dark canvas, fields, secondary actions, group wells, avatars, markers,
anchored panels and the image preview toolbar need more edge contrast than a
reading surface. Small filled icons and local details such as badges, carousel
controls and meter tracks use a gentler lift. Keep primary text buttons and
Toast on their own curves. Do not brighten the fill, widen the rim or add an
edge to a quiet action. Light mode keeps its existing tier and control strengths.

The tooltip outline follows the pointer on either side without a line across
its base. A top-layer tooltip needs its own local edge because the document
canvas cannot reach it. Tabs and scrolling menus keep one stationary perimeter
while their contents move. Scrolling the menu itself must not reposition it.

### Dark wide-surface baseline

The `dark-canvas` probe in [Glass optics fixtures](../../tests/support/glass-optics.ts)
is the reference scene for dark wide surfaces. Across all three tiers, both
diagonal catches stay visible on a flat, dark backdrop. They continue beyond
the rounded arcs onto the nearby top-left and bottom-right edge ends, then
fade into the quieter straight middle. Wide, shallow reading surfaces retain
the four-sided brightness of a card even when the text fits on one line.
On the near-black `night-sky` backdrop,
broad cards lift the brightness of all four edges, not just the strongest
color channel. On brighter backgrounds, limited coverage keeps the straight
edges quieter than the two diagonal catches. Compact controls and tall rails
keep their own light response. All four sides and the other two
corners remain visible, the outer contour stays fixed, and the glass body
retains its tier-owned blur. The dark catches lift the live backdrop without
a separate saturation pass or a painted accent. Their direction matches
light mode; their absolute color and brightness need not match it.

[The optical smoke cases](../../tests/optics/glass.spec.ts) own the fixture
tolerances for both catches, the adjacent edge ends, edge continuity, and
interior leakage. Dark fields and secondary buttons must keep visible sides
and both catches, while compact primary buttons restrain corner brightness
without losing the straight top edge. The dark neutral
scene separately checks that both catches retain rather than oversaturate the
backdrop's blue component. This baseline defines the rendering contract, not a
golden screenshot; pixel appearance and interaction performance require remote
rendering acceptance.

On neutral and dark canvas probes, optical diagnostics also follow the perimeter
from side to side through each rounded corner. They check for gaps and abrupt
brightness steps at the joins using the same lit and unlit frames.

### Glass repair guardrails

Glass repairs must preserve all of the following at once: the actual tier-owned
background blur, a continuous narrow edge on all four sides and corners, color
that responds to the underlying content, and interactive performance. The upper-left
and lower-right catches may be stronger, but the other edges must remain visible;
an uninterrupted bright strip across the top is not the desired profile.

The following repair approaches are prohibited. These are observed regressions,
not alternative styles to retry when a different test fails:

- Do not switch the default renderer to full-surface SVG displacement in
  `backdrop-filter`, or replace the existing blur with a generated filter. The
  historical opt-in `native` backend is not a solution for this repair and must
  not be promoted into the default path.
- Do not add a page screenshot, cloned DOM, reconstructed backdrop or continuous
  capture layer to simulate refraction; prior capture layers caused stutter and
  dark or grey edges. Do not paint a fixed white, mint or blue outline or a
  theme-colored highlight and call it a sample of the backdrop.
- Do not strengthen the entire top edge to make the corners brighter: this makes
  that edge look thicker than the others. Do not apply full corner-only focus or
  let the top, bottom, sides or the other two corners disappear. The two stronger
  corners must remain part of one continuous, fine silhouette.
- Do not replace the established compositing with another blend mode or change
  its gain in isolation. An unverified overlay experiment made the light edge
  disappear; a colored source-over layer can also mask the true backdrop. A
  change must preserve visible edges and their response to the actual background.
- Do not compensate for a failed edge by removing, overriding, or replacing the
  tier-owned body blur, changing opacity to an opaque fill, or adding a bright
  border. Keep blur, color, edges and performance together as one contract.
- Do not fix a visual mismatch by only changing an assertion or relaxing a
  check. Unit mocks, computed styles, a single grey background, and passing
  color thresholds do not establish a correct rendered appearance or performance.

Before changing the effect, compare the relevant historical implementation and
the changes made after it; retain independently accepted corrections rather than
blindly reverting an entire commit. The light edge in `7f43d37` uses a
theme-colored source-over highlight. The preceding `eda31c3` uses a
backdrop-dependent overlay transfer. Neither description proves spatial
displacement, so do not describe either as sampled backdrop refraction. A later
full-focus experiment caused the other edges to disappear; partial focus then
restored part of the original contour. Preserve useful corner adjustments when
comparing earlier commits rather than restoring an old appearance wholesale.

Keep the current CSS body blur and the renderer's scheduling optimizations while
evaluating a change. Verify all three surface tiers and representative controls
over changing, colored and patterned backgrounds, including live DOM and canvas
content. Inspect rendered blur and edge continuity rather than computed styles
alone; check the light and dark themes and interactive responsiveness. Run
browser, WebGL, build and performance checks remotely under the project safety
constraint. Record the manual optical acceptance only after the actual candidate
has passed the relevant checks; report any missing verification or visual review
explicitly.
Do not push successive diagnostic commits or trigger repeated failing CI runs while
the repair is still being developed.

## Selection and customization

Vue and React SegmentedControl accept all three explicit Aurora Glass tiers.
Button, SegmentedControl and ControlSurface use `glass-subtle` in automatic
Glass mode; Card and Dock use `glass-elevated`. The `chrome` preset and
`ui-surface-chrome` class have been removed; replace explicit uses with
`glass-subtle` / `material-glass-subtle`. There is no compatibility alias.
The `--neoverse-control-chrome-*` and `--neoverse-effect-floating-chrome-*` tokens
and their TypeScript exports are removed. Customize the selected Aurora Glass tier for
material and `--neoverse-control-surface-*` for grouping geometry instead.
The `inset` preset on Surface and Card keeps the Light-tier filter and soft
inset shadow. A translucent, theme-aware fill separates it from the canvas
without a border. In Dark Glass, top-level prose quotes and code blocks use a
blue-gray reading tint. Interactive disclosures use the field tint instead,
retaining the same Light-tier fill opacity and blur. Glass quotes and code blocks keep the Light-tier blur, optional
optical edge renderer, and CSS fallback. All three materials identify the outer quote with an
inset rounded vertical rail inside the card and body-sized secondary prose text,
avoiding curved leading borders on rounded corners. Nested quotes share their
parent's plane in all three materials; indentation and a thinner, softer vertical
rail distinguish them without a
second fill, shadow, or backdrop filter. Status colors use shared semantic
effect roles. Typography, geometry, and native control semantics
remain independent.

```vue
<UiButton surface="glass-elevated">Save</UiButton>
<UiButton surface="glass-subtle" class="my-tool">Open</UiButton>
```

```css
/* Global tier customization. The existing public token names remain supported. */
:root {
  --neoverse-material-glass-elevated-blur: 22px;
  --neoverse-material-glass-elevated-transparency: 25%;
}

/* Subtree or single-instance customization; composition happens at the owner. */
.my-tool {
  --neoverse-material-glass-subtle-blur: 16px;
  --neoverse-material-glass-subtle-transparency: 18%;
}
```

Changing a tier's blur or alpha updates all its material owners without independently
overriding `backdrop-filter`. `cssVariables.material.glass` exposes the public names;
`cssVariables.effects` exposes the interaction vocabulary.

## Interaction policy

- Reserve text underlines for links embedded in prose. Do not underline navigation,
  breadcrumbs, directory entries, card titles, or standalone actions, including
  on hover, focus, or selection. Use a persistent selection treatment for the
  current item and keep keyboard focus visible.
- Use hover sparingly. Apply one subtle cue to the actionable target only.
  Do not animate a parent card when only its children are interactive, stack
  effects on top of shared control feedback, or rely on hover to reveal an action.

- Hover is available only on hover-capable devices. Hover and press do not
  change the Aurora Glass base alpha or filter.
  Filled Button, Action, IconButton, and overlay triggers paint feedback on the
  same border box as the tier tint. The CSS-only rim clips its own blur without
  clipping the control's focus ring or expanded touch target. Under WebGL, sampled
  Glass surfaces keep their resting shadow geometry on hover and `--neoverse-material-hover-shadow`
  remains honored. On shared Aurora Glass surface recipes (excluding Button and Tooltip),
  outer drop shadows
  (`--neoverse-material-tier-shadow`, `--neoverse-material-bloom`, and outer hover
  shadows) paint on an `inset: 0` `::after` (`z-index: -1`, same `border-radius`),
  outside the element's `backdrop-filter` pass; painting outer blur shadows in the
  same pass caused shifted horizontal or vertical partial-damage strips in Chromium.
  A scroll panel with a fixed header reserves `::after` for its bottom fade. This
  masked blur stays at the end of the list and must never carry a frame shadow.
  In Chromium, the shared styles group Glass and Frosted surfaces at the
  document root so selecting text in one card or repainting browser controls
  cannot leave a band across another surface. The zero-radius foreground filter
  leaves tier blur and fixed positioning intact. It also covers local material overrides on Solid pages.
  Pure Solid pages, forced colors and reduced transparency skip this boundary.
  Reduced transparency paints its fallback shadow directly on the frame.
- Press takes precedence over hover and restores hover or rest on release.
  It does not select an option until native activation.
- Selected, checked, and expanded states persist independently of transient press.
  Native click, Enter, Space, cancellation, and disabled semantics are retained.
- Disabled/loading controls cannot activate or show hover/press feedback. Their
  child content shares 0.6 opacity; native editable fields use an equivalent shared
  foreground-alpha role. The material owner remains at opacity 1. Readonly
  controls retain focus and text selection where their native semantics permit it.
- Focus rings are independent. Reduced motion removes animation but retains state
  feedback. Reduced transparency retains feedback over the opaque fallback.

Status tint, scrollbar affordances, Skeleton/StatusIndicator pulses, and Terminal ANSI
opacity are semantic effects, not alternative Aurora Glass tiers. Their optical weights use
the shared effect scale. Gradient positions, clipping masks, animation endpoints
(`opacity: 0/1`), and layout dimensions are structural values, not material alpha.

## Preserve component identity

Tier standardization changes only the Aurora Glass base blur and alpha. Established primary/
secondary hierarchy, selected accent fields, directional edge light and floating
Dock shadows live in shared `control-effects.css` roles. Compatibility component
tokens reference those roles; they do not define optical recipes themselves.
`cssVariables.effects.controls` exposes these roles for customization.

DataTable page buttons, Carousel arrows, uploaded file rows and centered
EmptyState icon tiles borrow an enclosing Aurora Glass blur or use the Light
tier on their own. Their rims stay local to the control. Slider and linear
Progress tracks keep the rim behind the fill. The enabled Slider thumb is
translucent and keeps its keyboard focus ring. Drag targets, outlined empty
states and validation feedback retain their functional boundaries.

In Aurora Glass, Badge reserves a transparent border and uses a shared 14%
semantic field in both themes. Badge and Notice share a directional rim and
soft inner glow. Badge has no outer bloom:
combining that shadow with backdrop blur can leave a dark strip at the rounded
end when Chromium repaints the pill.
Its background filter aliases the shared Light tier of Aurora Glass (12px blur); labels
stay sharp. It adds no surface gradient or outline. Every variant uses
the same border geometry; the existing `sm` / `md` / `lg` size classes and optical
label alignment remain intact. Neutral uses secondary text as its tint source,
with the same fill and rim strengths as the four status variants, so its
visible silhouette does not shrink into the backdrop. Both themes mix the semantic status color with
transparency; no fixed white backing is added in light mode. Light labels use
vivid midtone blue, mint, amber and red ink through the shared label effect roles,
while dark labels use luminous status ink. Both are exposed
through the per-variant `--neoverse-badge-*-foreground` tokens. The shared
`--neoverse-badge-backdrop-filter` controls background blur for all five variants.
Reduced transparency, forced colors, and browsers without backdrop-filter use
an opaque semantic field with no background filter.

Tag uses a single rounded fill and medium-weight text. The `--neoverse-tag-*-border`
colors tint both the fill and the text rather than drawing a frame. Each
variant mixes its hue with the theme's primary text color for legibility.
Selection strengthens the fill and moves the text closer to the theme's
primary text color. Neutral tags use
`--neoverse-tag-selected-ring` as their selection accent. Interactive tags
slide the label aside as the dot grows into view, without changing width.
Reduced motion switches states immediately. Keyboard focus and forced-color
boundaries remain independent of the fill.

Standalone tags keep their layout slot while lifting, shrinking and fading
before `remove` / `onRemove` fires. A staggered entrance does not skip this exit.
A list that handles its own exit, such as MultiSelect, sets `data-neoverse-managed-exit`
on the tag to receive the removal request immediately and animate only once.
SearchBox and MultiSelect clear values and return focus immediately while
the clear control fades out. Reduced motion skips the exit wait.

Light semantic status colors are pale blue, mint, yellow and pink across the
library, not Badge-only overrides. Their `*-foreground` roles provide contrasting
ink on these fields. Text-only validation, terminal feedback and destructive menu
items use shared `status-*-text` effect roles so pale fields do not turn into
illegible text. Dark status colors and text-only feedback retain their palette.

TooltipSurface uses a pale blue tint for Neutral and a stronger theme accent
tint for Accent. The body and pointer stay distinct on a flat canvas without
changing the Light-tier fill alpha, backdrop filter, or shared refractive
contour. Reduced transparency keeps the tint on an opaque Light-tier base.

Neutral Notice uses a quiet, theme-aware tint so its rounded silhouette stays
visible on a flat backdrop. It retains the Light-tier fill alpha, backdrop
blur, and inset shadows without adding a border. Status variants retain their
semantic tints.

Toast uses the Standard tier. Message presentations anchor a
sibling Standard-tier circular dismiss badge (`--neoverse-toast-dismiss-*`)
across the upper-right corner (`-size / 3` block-start and inline-end offset)
with right-side content clearance. Keeping the body surface and dismiss badge as
sibling material planes lets both run live backdrop blur and lets the shared
edge renderer mask the toast corner rim cleanly beneath the circular button.
On dark backgrounds, both the Toast and its dismiss button use stronger
directional highlights without adding a border or increasing the Standard
tier's edge width or body blur. The button's own rim stays continuous across
the overlap. Light mode retains the standard edge response.
`compact` shows a semantic icon and a brief message in a single-line pill,
`action` uses a rounded card bar with an inline action beside the message, and
`notification` wraps longer copy and moves any action below the message. Compact
and action toasts auto-dismiss after four seconds by default unless dismissed
earlier. The `action-only` pill centers a single button without reserving room
for a badge or icon. See [Toast](overlay-contract.md#toast) for dismissal.

Disclosure hover and open state change only the summary chevron color.
Pressing adds no separate color or shadow. Hover requires a hover-capable
pointer; hovering expanded content does not affect the chevron. Keyboard focus
remains visible. Dark Glass disclosures preserve dark backdrop changes and
limit bright backgrounds like input fields, so the panel stays distinct on a
plain canvas. WebGL paints the rim and CSS paints the ambient shadow.
Without WebGL, including in browser top layers and on explicit CSS edge
passes, the panel retains its directional inset catches. Vue, React and
prose `details` share this treatment.

Inline code and keyboard keys in prose share a monospace treatment and a
theme-aware chip, including inside bold text. Code blocks retain their own
material. In Glass, the code block keeps its backdrop blur and uses a single
directional inset edge. A Glass table has one perimeter, even inside a local
material scope. Row separators never carry an optical edge.

Timeline and StepFlow use `UiSurface` with the Light tier of Aurora Glass for their markers and content.
Timeline dates precede each title; thin rails remain continuous between markers.
StepFlow uses circular numbered markers, replacing completed numbers with a check.
Current steps use a softly painted accent contour and the shared info Badge for their status
label, with no full-height side accent inside the content card; other status labels
remain text and future steps retain neutral markers. Container-based horizontal/vertical layout, native
list/date semantics and consumer-owned state remain unchanged.

In Aurora Glass, SegmentedControl, Tabs, Pagination, and NavigationItem use a
22% resting selection tint in both themes. Light uses the ice-azure plate and
Primary-matched feedback. In Dark, Tabs, Pagination, and SegmentedControl
share the Dock selection's deep blue tint, directional gradient, pale blue
text, and backdrop tone so the selection stays visible even on a near-black
canvas. Dark selection plates preserve more shadow detail while limiting
bright backdrops for label contrast. Dark navigation items retain their azure indicator and soft shadow
without a border. Selection tint and gradient share the item's outer contour
so the curved edge is clipped only once.
Hover visibly brightens the selected tint without replacing the Dark
gradient; press or drag deepens it. Reduced transparency preserves the state
distinction with opaque fills. Solid and Frosted share a neutral wash for
selected controls without adding an optical layer. Dock trailing groups retain
a local grouping wash and match the embedded SegmentedControl shape.
Unselected segmented options, navigation items, tabs, pagination buttons, menu
items, toast dismiss buttons, and number steppers share the quiet button wash
(`--neoverse-quiet-control-feedback`). Hover adds the wash; press uses a deeper
shade without moving the control or changing its shadow.
Breadcrumb links answer like plain links instead: the link grows its own box by
the plate inset and gives the same space back with a negative margin, and the
container carries the same inset so every padded pixel stays hit-testable while
the trail keeps its geometry. The plate fills that box in the shared hover field,
rises from slightly smaller as it fades in, deepens on press, and the label rises
to the primary text role — accent-on-accent text would drop below 3:1 in Light.
The container clips with `overflow-clip-margin` rather than hard
`overflow: hidden`, which would cut the plate and the focus ring.
A navigation surface owns one accent: a surface that retunes its indicator
retunes the start rail and the bottom bar together, and the placement alias
resolves on the item rather than at the document root. Light pairs the ice-azure
selection plate with `--neoverse-color-accent-primary`, while Dark pairs the
deep blue selection plate with `--neoverse-color-blue-300` on
`--neoverse-navigation-item-indicator-color`. The indicator must remain distinct
from both the plate and the dark canvas.
The bottom bar spans 33% of item width (30% for compact items). The start rail
spans 56% of item height, including in the Explorer. Both placements keep the
same default thickness.
Current-page, checked, open and selected indicators remain visible, and
activation rather than press commits selection.

Checkbox, RadioGroup and Switch paint an azure selected field in both themes.
Light keeps 46% transparency with a deep azure mark; Dark keeps 36% with a white
mark. The field carries its own colour over any backdrop while the plate still
shows through, and every mark keeps at least 3:1 non-text contrast on the fill.
Dark uses a deeper azure and keeps the fine illuminated edge. Reduced
transparency restores the fully opaque field. A quiet top catch adds depth.
The Switch keeps the same outer footprint, with a smaller thumb and even inset.
Dark input and select plates use a shared blue-gray tint at the Light-tier fill
opacity to separate them from passive inset surfaces. Inputs and reading plates
retain their tier blur and limit bright backdrops without adding a gray veil.
Dark Glass code blocks and quotes preserve changes in dark backgrounds at the
same strength as Light. Syntax, comments and language labels stay readable
over the brightest permitted background.
File drop targets and unchecked checkboxes and radios use the same tint and
backdrop filter as text fields. Checkboxes keep their functional outline.
In both themes, Glass radios use the optical rim and a soft shadow without a
second fixed ring. Focus and validation remain visible. Increased contrast,
forced colors and reduced transparency preserve the fallback boundary. With
reduced transparency, these controls and uploaded file rows use the opaque
field fill.
The unchecked Switch thumb keeps its porcelain white fill in Light Aurora Glass
and light neutral fill in Dark Aurora Glass, while Solid and Frosted use muted
ink so the thumb stays distinct on opaque and frosted tracks;
checked Switch thumbs share white ink with the control shadow across all three
materials. Filled semantic button variants (`danger`, `success`, `warning`,
`accent`) share the same theme semantic status and accent tokens across all
three materials, and Solid/Frosted shadows use clean outer elevation without
top white inset bevel strokes. The selection
field and keyboard focus are component tokens, independent of Button labels
and secondary accent colors. Native state semantics remain unchanged.

Light error and success text feedback uses coral and mint midtones rather than
the deep foreground colors intended for pastel status fields. Field messages,
required markers and terminal text feedback share those theme-owned text roles.
The flat Playground sidebar uses the shared `--neoverse-color-accent-soft` selected
fill without the raised navigation gradient or shadow. The quiet feedback
wash sits over this fill without changing the current destination.

Button, Action, and IconButton share one compact Aurora Glass plate and one
translucent command tint. Primary uses a clear blue tint in both themes, with
deep blue ink in Light and near-black ink in Dark. Secondary uses a pale blue
wash in Light and a slate tint in Dark.
Press uses a deeper shade of the hover tint without changing the shadow,
silhouette, text, or blur. Neither state uses the selected field or a
pointer-positioned light.
The tint sits over the sampled plate without adding another filter, layout geometry,
or hit testing. Disabled and loading controls keep the resting tint and dim only
their content. Ghost and `surface="none"` do not own a material plate; they
paint only a local neutral wash on hover or press.
Button and IconButton switch between the icon and the loading indicator
without fading the plate. The disabled state takes effect immediately.

Button, Action, IconButton and overlay triggers share one foreground per variant
and theme across materials. Hover, press and loading keep the resting label and
icon color. Unplated actions use neutral text; disabled Solid and Frosted plates
use their neutral foreground. Application resets for native buttons and links
do not replace these colors. Forced colors retain the system palette.
In Dark Glass, segmented options and tabs use the same selected text color;
hover changes the plate, not the label.

The sampled plate, tint, and glass rim use the button's outer radius, including
circular icon buttons. The rim replaces the painted stroke; reduced transparency,
forced colors, and browsers without backdrop filters retain a fallback boundary.
Keyboard focus keeps its own outline. Controls resolve that outline from the
primary azure accent (`--neoverse-color-focus-ring`) in both themes, including
SegmentedControl and active navigation items. The border policy for cards, glass
planes, segmented wells, and other compact controls is unchanged.

Dock's original desktop `lg` scale is 1.3, with a 0.9 optical type factor for
navigation and embedded segmented labels. Compact Dock remains `md` at 1. These
are geometry contracts, not material parameters. The original language option
height, inline/block padding and gap remain unchanged; the previous specimen
override to `md` and removal of the large type factor were reverted.

The shared Dock/ControlSurface selection indicator adopts the destination
length before translating on the compositor and commits its final position
on settle. Only the Dock background stretches along the path; the thin
marker keeps its destination length. A selection adds no per-frame layout
inside the glass plate.
The runtime treats selection indicators as edge-neutral content and does not
reserve edge frames for their motion.
Reduced motion commits the target geometry directly without a flight.

SegmentedControl renders a translucent Aurora Glass outer shell with its tier-owned
backdrop blur and shared WebGL/CSS outer glass edge, framing an embedded
selection slider with its own Light-tier `12px` backdrop blur. Neither theme
adds a second inset highlight across the top of the well. Elevation stays
outside the sampled layer. The control defaults to the `pill`
shape and also supports `rounded` via `shape`, with its
geometry and selection tokens decoupled from `ControlSurface`, `Tabs`,
`Pagination`, and `NavigationItem`. `shape` is one geometry contract: the well,
options and slider switch together. A rounded well must not contain pill
options or a pill slider, and a pill well must not contain rounded options.
A host trailing tray that carries the segmented control adopts the same shape;
a rounded tray must never wrap a pill segmented control. The plate shares the
well's shape and clips inside the inner track, independently of the options'
expanded touch hit areas, without casting an outer shadow.
In dark mode, a low-opacity directional tint gives the Aurora Glass well tonal
separation from plain dark backgrounds without adding an outline or replacing
the sampled edge.

On pointer down, the selection plate glides toward the pressed option.
A stationary press shrinks all shapes uniformly around their center. During a
horizontal drag, the plate follows the pointer and lengthens with speed.
Releasing it selects the nearest enabled option. During the
[selection rebound](README.md#selection-and-navigation-responsibilities)
the leading edge settles first and the plate returns to the option's width.
Neither the well nor its labels stretch.
A canceled drag or rejected activation returns the plate to the committed
selection. Touch input still permits vertical scrolling. Keyboard and
programmatic changes glide directly to the new selection. Reduced motion
preserves direct dragging but skips animated previews and settling. Hover on
the selected option and feedback during a press or drag transition the plate
directly through the shared Primary-aligned choice hover/press roles (while
keeping the slider glaze active on press or drag), so feedback moves and scales
with the plate without muddying the azure tint. Idle, unselected options and
toast dismiss/stepper controls retain the shared quiet hover feedback.

Both adapters support `variant="text"` (the default content-sized labels),
`variant="icon"` (equal-width segments with decorative `options[].icon`), and
`variant="language"` (equal-width segments with compact text for short names or
language codes). For icons, pass a Vue component or a React node; `label` names
the option for assistive technology and is also the visible fallback without
an icon. Set `ariaLabel` to give a short label a fuller accessible name.
Presentation does not change selection or keyboard behavior.

Regression contracts check that transient button feedback keeps the sampled
plate unchanged, and that command states do not replace persistent selection
or alter shared Aurora Glass Dock depth.

| Component | Preserved visual role | Shared role / source |
| --- | --- | --- |
| Button, Action, IconButton, Toast dismiss | Translucent primary and secondary tints, unified quiet Ghost feedback across ghost buttons, icon dismiss, steppers, and menus | `command-*`, `primary-*`, `quiet-command-*` in `control-effects.css` |
| SegmentedControl | Translucent Aurora Glass outer shell and an embedded selection plate with backdrop blur, in `pill` or `rounded` shapes | `choice-rest-shadow`, `choice-selected-*` |
| Dock, ControlSurface | Selected Aurora Glass tier depth/boundary and local trailing group contrast | Aurora Glass material tokens, `control-surface-*`, `grouped-inset-*` |
| NavigationItem, Tabs, Pagination | Persistent selection follows the theme's selection palette; unselected items keep the quiet button wash | `choice-selected-*`, `quiet-command-*` |
| Skeleton, Badge, Tooltip, Scrollbar | Skeleton highlight and pulse without an edge, plus badge/tooltip accent depth and scrollbar thumb state | `placeholder-*`, `label-edge`, `accent-*`, `rail-*` |
| StatusIndicator | Established 42% glow, 88% pulse and separate glow/pulse spread | Status roles in `material-effects.css` |

## Audit and verification

The family rows cover all 32 matrix entries. `components/*.css` refers to both
`packages/tokens/src/components/` aliases and `packages/tailwind/src/components/`
rendering rules; Vue/React adapter sources are scanned separately.

| Component family / source | Previous divergence | Shared destination | Verification |
| --- | --- | --- | --- |
| Button, Action, IconButton, NavigationItem / `components/button.css`, both adapters | Light 18px, Dark 36px, separate layered fills | Selected Aurora Glass tier; shared hover/press roles | Tier/state/disabled tests |
| SegmentedControl / `components/segmented-control.css` | 6px filter and theme-specific shell | Selected Aurora Glass tier; independent selection indicator | Tier/selection/press tests |
| ControlSurface, Dock | Separate chrome fill removed | Automatic Glass resolves to Light and Standard, respectively; both retain grouped ownership | Composition and tier tests |
| Skeleton | Hardcoded 12px and independent pulse alpha | Light tier blur, shared neutral foreground tint for visible placeholders, shared loading/pulse roles | Fallback and inherited blur tests |
| Input, Textarea, Select, Checkbox, RadioGroup, Switch, Disclosure, Table, Prose | Inset fill became denser on hover/focus/open | Light inset base; shared interaction shadow | Form/disclosure/inset tests |
| Popover, Select panel, menus, Tooltip | Panel fill/filter tier mismatch; tooltip arrow denser than body | Standard panel; Light tooltip and matching arrow | Overlay/focus/fallback tests |
| Badge | Borderless flat tint / added outline / fixed white backing / flashing outer bloom | Directional rim, Light-tier Aurora Glass blur and quiet semantic tint in both themes | Browser theme parity, geometry, backdrop pixels and semantic ink checks |
| Notice | Per-status full-surface gradients | Shared semantic status tint at Light alpha | Status material checks |
| Scrollbar | Per-component blend weights | Shared effect alpha vocabulary; semantic thumb states | Token and interaction checks |
| StatusIndicator | Independent pulse/glow opacity | Shared pulse/glow vocabulary | Loading/reduced-motion checks |
| TerminalSurface, TerminalPrompt, TerminalLine, TerminalTranscript | CSS 0.25/0.5/0.75 literals; extra header plane | Shared ANSI effect roles; transparent header | ANSI and surface checks |
| Breadcrumb, Field, Presence | No independent material plate | Shared foreground, focus/press and presence roles; 0/1 visibility endpoints | Adapter/unit/native behavior tests |
| Playground | Local material overrides and unlabeled samples | Shared tiers; live per-sample computed annotations | Annotation/customization tests |

`UiTable`, `UiDataTable` and prose tables separate rows with fine horizontal
rules, not a grid of outlined cells. A stronger header band, quieter optional
stripes and immediate hover feedback keep rows readable without animation.
Solid uses opaque tonal steps and a soft shadow. Frosted keeps its matte fill
under hover and skips redundant backdrop sampling inside a Frosted panel.
Selection stays distinct from hover. Captions sit outside the filter and shadow
box, above the grid. A sticky DataTable header uses the table's header tint.
When pinned, it covers scrolling text without blurring each cell. Browsers
without sticky scroll-state queries keep that backing at rest as well.

A standalone Glass table samples the Light inset backdrop once. For a `UiTable`
inside a card, set `glassNesting="inherit"` (Vue: `glass-nesting="inherit"`)
to leave backdrop sampling and elevation to the card. This keeps the caption,
horizontal scrollport, header, dividers and row feedback intact. The default
`local` keeps independent tables unchanged.

The optional WebGL renderer draws only the perimeter; CSS owns row dividers, including
around spanning cells. Without WebGL, on a local CSS edge pass, or in the
browser top layer, the table paints a neutral directional rim. Cells never
repeat the rim or add their own blur or glow, including the final row and footer.

Fields and choice controls use a Light edge. Without WebGL, in a local CSS
pass or in the browser top layer, the field uses a masked CSS rim instead of
a fixed bevel. Text editors draw it on the shell, once per code cell or once
for the entire InputGroup, SearchBox or TimePicker. Inline queries never add
another rim. Unsupported browsers keep the inset fallback. Disclosure retains
its inset shadow without the renderer. Reduced transparency and forced colors
disable the CSS rims.

Glass menus, dialogs, form panels and the ImagePreview toolbar keep their
outer elevation without a second fixed highlight over the optical edge.

With the WebGL edge active in either theme, text inputs, Textarea, Select,
Checkbox, RadioGroup and Switch leave perimeter shading to the canvas. CSS
keeps shared floating elevation for text fields and compact elevation for
choice plates. Unchecked Glass Switch tracks use a neutral tint for visibility.
Switch tracks and radios add no static outer ring over the canvas at normal
contrast. Checkboxes retain their functional boundary. Text fields and Select
carry outer elevation on their unfiltered shells, not on the sampled controls.
An InputGroup has one continuous plate without separate shadows around its
children. Glass text fields and Select use the same subtle tint for hover and
focus. Moving the pointer away while focused leaves the fill unchanged. The
fill transitions back to rest only when the control is neither hovered nor focused.
Pressing adds no tint. The editing caret or open options list provides
pointer feedback; keyboard focus and validation remain visible.
Explicit CSS edge passes, native top-layer controls and
reduced-transparency modes retain their CSS fallback. The `formControl.webgl*`
tokens still allow state-specific shadow customization.

Run `bun run check:materials`, package tests, build, typecheck, style and semantic
utility lint. The browser gate asserts that each tier wires its own blur,
saturation and tint (`tests/e2e/materials/materials.spec.ts`) and that text keeps
its contrast floors (`tests/e2e/accessibility/contrast.spec.ts`); it does not
sample pixels. Optical acceptance of the rendered light is manual, against the
[Aurora Glass edge reflection](#aurora-glass-edge-reflection) contract and the
[retired edge measurements](../../.agents/notes/archives/material-edge-contract-2026-11-02.md)
that calibrate it. Screenshot acceptance belongs to the user. Earlier per-correction
runs are in the [material validation record](../../.agents/notes/archives/material-validation-2026-10-11.md).

## Remaining literals and ownership

| Location | Remaining literals | Purpose / policy |
| --- | --- | --- |
| `tokens/src/materials/glass.css`, `semantic/effects.css`, `semantic/control-effects.css`, theme sources | Tier optics, semantic alpha scale, edge kernels, palette colors | Canonical shared standards; component tokens only alias these roles |
| Component tokens | Sizes, radii, typography, durations, endpoint 0/1 and transparent/none | Existing geometry and visibility; not independently tuned optical intensity |
| `tailwind/src/components/skeleton.css` | Shimmer angle and stop positions | Spatial distribution of a shared highlight, not alpha; pulse opacity is shared |
| `motion/src/motion.css` | `opacity: 0/1`, `blur(0)` | Presence visibility/filter endpoints; veil blur is a shared motion role |
| `glass-runtime/src/rendering/style-resolution.ts` `getDefaultEdgeValues` | Edge width/softness/opacity defaults | Existing compatibility fallback when the CSS contract is absent; ordinary rendering reads the resolved shared edge tokens first. This fallback does not set any component's base blur/alpha |
| Playground decorative canvas, layout thumbnails, clipping masks | Gradient coordinates, mask shape and decorative background | Examples of geometry/environment; ordinary component Aurora Glass plates have no local material override; the explicitly labeled Custom specimen is an intentional user-controlled override |

ControlSurface and Dock trailing groups borrow the container plate and retain
their local grouping contrast without an independent backdrop filter.
A single ghost icon button with `surface="none"` in the Dock's trailing group
sits directly on the shared surface without a separate tray.
Options inside SegmentedControl own no independent Aurora Glass. Table cells own the Light
inset planes; its Playground wrapper is `surface="none"`. Disclosure previews use the
component's actual inset standard rather than adding a second Standard-tier Aurora Glass class.
Terminal body/header and prompt/line/transcript borrow the TerminalSurface plate.
A caller can still explicitly request an independent nested Aurora Glass surface.

`check:materials` scans component token recipes, Tailwind component values and both
adapter sources. It rejects literal blur/alpha/intensity and independent component
color recipes; themes cannot replace the tier filters/alpha. The matrix links this
standard without changing component maturity or claiming consumer delivery.
