# @neoverse-ui/glass-runtime

## 0.4.1

### Patch Changes

- 35ef13e: Use native continuous corners on rounded surfaces, controls, rectangular skeletons, reading content and semantic radius utilities without changing sizes or capsule ends. Portaled overlays follow the invoking scope's corner choice. Match Aurora Glass edges, clipping and mixed-material occlusion to the painted contour, and avoid repeat hit tests on distant surfaces during motion. Update all four packages together. Unsupported browsers and the native displacement backend retain round corners.
- 35ef13e: Smooth continuous corners across components with a more gradual cubic curve. Update the three packages together to keep Glass edges, overlapping surfaces and drawer cutouts aligned. Radius values, circles and capsule ends are unchanged.
- 35ef13e: Smooth the highlights along continuous Aurora Glass corners, especially on lower-density displays. Round corners and capsule ends keep their previous appearance.
- 1376e94: Keep all four edges of dark Aurora Glass cards visible over near-black backgrounds without widening the rim or changing the backdrop blur.
- 1776570: Keep WebGL Glass edges aligned during page and nested scrolling, including alongside fixed controls and inside faded regions. Glass inside transparent sticky containers keeps its highlights instead of showing a dark outline. No per-page configuration is needed.
- 1776570: Fix dark outlines on light Glass controls inside transparent scroll areas and masked panels. Highlights now brighten the visible backdrop while following scrolling and edge fades.
- 4fd0006: Keep all four edges of wide, shallow Aurora Glass surfaces visible in dark mode without widening the rim or changing the background blur.

## 0.4.0

### Minor Changes

- 30a8f28: Expose `surfaceOcclusionProps` for Vue and React containers where only tracked surfaces and occluders can cover Glass edges. The renderer skips hit tests for disjoint surfaces and keeps normal edge masking on overlap.

### Patch Changes

- 7dea1b8: Keep the faint sides and corners of light Aurora Glass panels visible. Cast card and surface shadows outside the frame so they no longer dim the lower rim.
- 27e6879: Match the lower-right Aurora Glass highlight to the upper-left from the rounded corner onto both adjoining edges. Make both highlights more visible across pale and muted light-mode backdrops without exaggerating their colors. Keep the CSS fallback on the rim and use the same directional lighting on compact controls, feedback surfaces and meter tracks without adding them to the WebGL tracking list.
- da3b96a: Make the Glass Toast and its dismiss button easier to distinguish on dark backgrounds. Keep the circular edge visible where it overlaps the message, without adding a border or changing the background blur.
- 5a447b1: Prevent the edges of background controls from showing through a Glass dialog as it fades in or lingering after it closes. Remove the extra fixed outline around Glass radio buttons while preserving the optical edge, keyboard focus and validation feedback.
- d08bfe0: Fix intermittent stray divider lines and seams on Aurora Glass during hover and page transitions without changing tier body blur. Native page View Transitions now hide the viewport WebGL and chroma canvases from snapshots and repaint on completion. Explicit `data-neoverse-glass-occluder` elements join rectangle tracking between sample points and invalidate cached occlusion on movement; fixed/sticky chrome transform transitions repaint edges, ancestor `clip-path: inset(...)` bounds intersect canvas scissors, and particle-capture clones keep local CSS glass rims. Sampled Glass surfaces no longer toggle outer bloom or inset highlight stacks on hover over live backdrop filters. Pure transform animations on non-surface, non-occluding descendants inside Glass (such as track pucks) no longer keep per-frame edge repaints running; WebGL edge passes only track surface, occluder, and layout-changing motion. Sampled Aurora Glass surfaces now paint outer drop shadows on a `::after` shadow carrier (`inset: 0`, `z-index: -1`) while keeping `inset` hairlines on the frame and tier `backdrop-filter` blur unchanged, preventing Chromium partial-damage strips caused by combining outer box-shadow blur with backdrop blur in one filter pass.
- 269521b: Theme reveals accept viewport coordinates as well as elements. Root-attribute size motion tracks newly mounted targets without animating content updates.
  
  A page-only snapshot can keep stationary Glass edges visible with `suspend({ exclude: page })`. Set `data-neoverse-glass-sampling="paused"` on an individual Glass surface to temporarily use its opaque fallback during capture.
- 3679ac4: Give Table, DataTable and prose tables clearer headers, stripes and selection states across all materials. Fine horizontal dividers replace the cell grid. Glass now paints the rim once, removing the tinted lower line and the need to measure and redraw cell borders during scrolling.
- 4232242: Reduce style matching on theme and language changes. Keep Glass layers stable during appearance snapshots and prepare light edge drawing during idle time after a dark start.
- 7f8135a: Keep the long edges of tall Aurora Glass panels visible between corner highlights in both themes without changing the panel tint or blur.

## 0.3.2

### Patch Changes

- a7aa5c1: Keep Glass edges attached to scrolling content. Set `data-neoverse-glass-edge-pass="css"` on a container to keep its nested surfaces on CSS edges while other sections continue to use the renderer. Update Tailwind and Glass Runtime together for this behavior.
  
  Table rows now highlight immediately without starting a transition on each cell, and compact row actions keep their labels on one line. Narrow text segments share space, grouped selections reuse the tray blur, and sidebar avatars have room for their shadows. Dialogs leave space for focus rings inside the scroll area and pause backdrop sampling on the dimmed page in light Glass mode.

## 0.3.1

### Patch Changes

- eda9b25: Skip closed disclosure content in the optical scene while preserving Glass on the visible summary.
- eda9b25: Restore focus after Escape without adding a keyboard ring to pointer-opened controls, while retaining visible keyboard navigation. Refresh Glass edges when a scroll moves an ancestor clip without moving the surface.

## 0.3.0

### Minor Changes

- a0b0cfe: Complete M8 three-material runtime integration, unified material registry, and Glass Runtime structural governance for v0.5.0.
  
  ### Tokens (`@neoverse-ui/tokens`)
  
  - Export `materialCatalog` and `MaterialDescriptor` as the single localized material registry derived alongside `materials`, `defaultMaterial`, `materialAttribute`, and `isMaterial` (reusing `glassMaterial.name` for Aurora Glass).
  
  ### Glass Runtime (`@neoverse-ui/glass-runtime`)
  
  - Pause scheduled edge repaints and activation probes while `document.hidden` is true, and refresh cleanly on `visibilitychange` when the page becomes visible again.
  - Decompose internal renderer responsibilities into focused modules (`glass-renderer.ts`, `frame-scheduler.ts`, `surface-observer.ts`, `mutation-filter.ts`, `occlusion-cache.ts`, `scene-colors.ts`, `webgl-surface-pass.ts`) and move unit tests under `src/tests/` without altering optical shaders, compositing, or public exports.
- ad7335a: Update `UiSegmentedControl` in Vue and React with pill and rounded shapes, and text, icon, and language variants. The selection plate previews the pressed option, follows a horizontal drag, and settles on the nearest enabled option on release without committing canceled input. Preserve Aurora Glass tier blur, the shared outer edge, and the aurora selection palette. Remove the loading state and decouple segmented control geometry and selection tokens from `ControlSurface`, `Tabs`, `Pagination`, and `NavigationItem`.
- 7e1f4d1: Share material presets between the Vue and React adapters. Button, Card, and ControlSurface select their default surface from `data-neoverse-material`, with Aurora Glass as the fallback. Explicit presets remain independent of the material scope. Both optional Glass edge backends leave Solid surfaces to CSS.
- 62101f3: Adopt role-based automatic surfaces and three material scopes. Frosted is an experimental foundation preview, without Aurora Glass edge rendering. Upgrade Tokens, Tailwind and the adapters together; upgrade Glass Runtime when using optional edges and Overlay Runtime when using portaled components.
  
  Breaking changes for the pre-1.0 release: import `Material` instead of `MaterialMode` and `SurfaceRole` instead of `MaterialSurfaceRole`. Replace `surfaceClasses` and `materialSurfacePresets` with `getSurfaceClass(selection, role)`. Automatic markup no longer includes `material-auto`, Solid recipe classes, or explicit Glass tier classes. Explicit `glass-*` selections and `surface="none"` keep their meaning.
  
  Minor bumps follow the independent package versions: Vue and React advance from 0.4.x to 0.5.0; other changed packages advance from their own current versions.
- a8570da: Add the `violet` primitive color scale (`--neoverse-color-violet-50` through `950`), expand border style tokens (`dashed`, `dotted`, `double`, `none`), add shared GFM alert/callout styles (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), fix double-bordered code block figures, elevate table floating depth with unclipped shadow clearance, add reusable `.ui-surface-well` recessed surface styles with strong contrast across Glass/Solid/Frosted, add `--neoverse-scrollbar-immersive-track-margin` rounded-corner track clearance and restore `.scrollbar-immersive` across prose/code-block/terminal scroll regions, align Dark Aurora Glass diagonal catch reach and brightness with Light mode's restrained optical contract across controls and cards, add WAAPI track & motion-token resolution helpers (`animateMotionTrack`, `resolveMotionDuration`, `resolveMotionEasing`, `resolveMotionDistance`, `sampleCubicBezier`) in `@neoverse-ui/motion`, preserve region shadows across View Transitions, add reusable `--neoverse-motion-shape-transition` tokens for smooth control shape changes, add lively choice animations (`pathLength="1"` progressive checkmark draw-in), and prevent ellipsis flashing during layout width/size animations.

### Patch Changes

- deaa898: Make dark Aurora Glass fields, reading surfaces, and selection plates as translucent as their light counterparts. Dim sampled light without lifting black into gray, and preserve backdrop blur, text contrast, and opaque accessibility fallbacks. Let the diagonal catches on shallow dark panels taper onto the straight edges without widening the rims of compact controls.
- d670fe0: Balance Aurora Glass’s upper-left and lower-right highlights across all three tiers without changing the body blur or the backdrop-dependent edge color.
- 3363b9f: Clear transitioning WebGL edges during `suspend()` and add `suspend({ exclude })` so whole-page route slides keep stationary chrome painted without leaving ghosted card rims across the viewport.
- 4b5b4cd: Apply Solid material to shared controls, navigation, overlays, status displays, terminal chrome, scrollbars, and Prose. Automatic surfaces follow their nearest material scope, including when an open overlay is portaled. Explicit presets keep their existing paint. The default Glass tiers and optical parameters are unchanged.
- 5c29158: Slightly brighten the upper-left and lower-right Aurora Glass corner catches in
  dark mode without widening the edge or changing the light-mode profile.
- c85df52: Keep animation-driven edge repaints out of the frame-signature dedup.
  
  The scene signature only covers geometry, classes and inline styles, so an
  active transform, opacity or particle animation never changed it. A frame that
  the signature then deduplicated left the fixed edge canvas painting the previous
  frame: a surface that started moving kept a stationary rim, and the particle
  transition's temporary opacity layer left a small colour shift behind once it
  was released. Animations that can move or reveal an edge now repaint before the
  signature check, while resting scenes keep the dedup and the roughly 60 fps cap.
- 4d42190: Keep Aurora Glass edge repaints within the existing frame limit during browser zoom and viewport resizing. The last resize still paints at the final geometry and pixel ratio, and unchanged canvas dimensions are not reassigned.
- a4561d5: Keep Aurora Glass rims, tints, and hover or press feedback aligned with the control outline, including magnified controls. Preserve each tier's blur, keyboard focus rings, and expanded touch targets.
- 776e1c9: Keep Aurora Glass edges tightly aligned to surfaces through WAAPI size/width motion, CSS rotations/transforms, blur arrivals, fixed-position clipping, and top-layer overlays without frame lag or duplicate rims.
- ec985d3: Skip Glass edge repaints when a scrollport nested inside a Glass surface contains no Glass surface or occluder. The scrolled content cannot move the parent perimeter, so rapid sidebar and panel scrolling no longer redraw every stationary rim on the fixed canvas and no longer flashes the top chrome.
- 6069242: Keep scroll repaints that the frame cap defers instead of discarding them.
  
  The fixed rim canvas is painted in viewport coordinates, so a scroll frame that
  the ~60 fps cap skipped was never rescheduled once the gesture stopped. The rim
  stayed at the previous offset, detached from its surface on high-refresh
  displays and after a single programmatic scroll. A deferred frame now stays
  pending and paints on the next frame that clears the interval; resting scenes
  still stop reserving frames.
- 4d42190: Ignore scroll events from unrelated sub-containers that contain no Glass surfaces.
  
  Container-level scroll events inside regions without Glass surfaces or occluders
  no longer schedule frames or invalidate the frame signature, avoiding redundant
  WebGL and chroma edge repaints during rapid scrolling on non-Glass pages.
- 4d42190: Share ancestor clipping measurements across Glass surfaces in the same paint to reduce layout reads during scrolling. Moving scrollports still get fresh clipping bounds on the next paint.
- d2e476a: Align prose quotes and code blocks with the table and disclosure Light-tier Glass fill, blur, and ambient depth. Both use the shared optical edge renderer with a CSS fallback. All three materials identify outer quotes with a neutral inset rounded vertical rail inside the card and body-sized secondary text; nested quotes use a thinner, softer inset vertical rail without a second fill or blur. Keep inline code and keyboard keys visually consistent.
- ed1dc11: Add the `material-fade` appearance snapshot kind for whole-page material switches and allocate Aurora Glass optics on demand. A page whose automatic surfaces all resolve to Solid now mounts no canvas, WebGL context, shader program or buffer; the shared renderer activates when a Glass surface appears and releases the context, native SVG filters and cached maps after the last one disappears. `mount`, `refresh`, `suspend`, `resume` and `destroy` keep their existing contract.
- 8b5fb19: Fix native Node.js ESM imports for Glass Runtime, Motion, Overlay Runtime, and React, including React server rendering. The packages now emit explicit relative JavaScript paths. Vue publishes bundled declarations so consumers can resolve its component types with TypeScript's Node16 and NodeNext module resolution without skipping library checks. Public import and stylesheet paths are unchanged.
- 828387e: Animate dialogs, popovers, dropdown menus, context menus, submenus, and Select panels from their visual source and back. Vue and React Dialog accept a `motionSource` element when the focused opener is not the intended source. Reduced motion skips the shared-element transform.
  
  Apply Dialog's translucent fill above the scrim without changing the elevated glass blur or dimming the foreground panel.
  
  Slide an open context menu to the next right-click location without replaying its enter and exit animations.
  
  Keep submenu opener hover feedback consistent with other menu rows by painting one highlight while expanded.
  
  Restore a continuous, directional glass rim on native and fallback overlay panels without painting a duplicate edge in the shared canvas.
  
  Deepen the Dialog-only scrim in both themes without changing the translucent panel fill.
- a5e12fd: Brighten the live backdrop color at light Aurora Glass edges instead of
  washing it toward white. Smooth the joins from the arcs into the straight
  edges and preserve the backdrop's color at the lower-right catch, including
  over near-white blue. Preserve tier blur, the CSS fallback, and dark composition.
- d0a253b: Polish the current item in Table of Contents, Tag styling, and disabled control feedback. Progress and Slider share a lighter track palette and an Aurora Glass treatment. Slider adds drag feedback and supports continuous values, a native input ID, and accessible value text. Code Block aligns its header, presents language variants as keyboard-operable tabs, and confirms copying with a success field and animated check.
  
  Applications can supply their own Code Block language icons through the Vue `language-icon` slot or the React `renderLanguageIcon` prop.
  
  Labeled dividers keep their captions clear of the rule and retain the selected line pattern in either orientation.
  
  Table of Contents adds a refined rail outline and optional bulleted and numbered outlines through the shared `appearance` prop.
  
  Slider dragging updates the blue fill without resizing the track or waking Glass edge sampling; preview zoom applies at most one intermediate value per frame. Formative error, warning, and success rings are slightly thicker without changing field geometry. Code Block collapse follows the shared spatial motion instead of jumping between heights.
  
  Hover Card panels stay above clipped previews and transformed containers, including in browsers without native popovers.
- a8570da: Refine Disclosure collapse animation and prevent rapid-click summary selection, add GFM code block and multi-variant divider styling across Solid, Frosted, and Aurora Glass, keep the locale SegmentedControl thumb visibly gliding during Motion language switches, and refine Solid borders plus Solid/Frosted primary button colors for consistent contrast and tactile depth.
- 62101f3: Rebalance dark Aurora Glass corner focus and size-scaled edge lift so buttons stay restrained without white-cyan clipping while cards visibly show diagonal top-left and bottom-right highlights.
- deaa898: Restore part of the 0.4 dark panel rim response on quiet straight edges, including wide shallow rails, without changing the underlying blur or light theme.
- ceb60de: Keep stationary Aurora Glass edges aligned while `suspend({ exclude })` holds a
  route transition. Viewport and retained-surface resizes now repaint only the
  retained surfaces, and `resume()` schedules follow-up alignment frames while an
  ancestor edge motion is still running.
- c11f979: Use the same backdrop-dependent WebGL edge compositing in light and dark themes where color dodge is supported. Give the dark upper-left and lower-right arcs more lift without brightening the straight edges. Keep tier blur and the overlay fallback unchanged.
- d0a253b: Avoid edge refreshes for fixed-size text readouts and isolate Slider layout to reduce drag overhead. Keep the thumb opaque across materials.
- 63a4878: Soften the upper-left highlight on large light Aurora Glass surfaces, such as terminals, to preserve the backdrop color on pale pages. Keep the fine rim and tier blur unchanged.
- 62101f3: Switch from MIT to the Star And Thank Author License 2.0 (SATA). The license has no SPDX identifier, so package metadata records `SEE LICENSE IN LICENSE` and every tarball ships the repository `LICENSE` unchanged.
- 3deeaa2: Extend both dark Aurora Glass corner catches onto the adjacent edge ends without oversaturating blue. Preserve the backdrop response, the quieter straight middle, and body blur.
- 5be942c: Stop theme switches from scheduling hundreds of identical Glass repaints. Colour-only transitions now count as static, style mutations outside Glass surfaces are ignored, and edge repaints are capped at roughly 60 fps, so high-refresh displays no longer churn identical frames or garbage-collect during the switch.
  
  `@neoverse-ui/motion` excludes the fixed Glass canvases from the theme view-transition snapshot: they are viewport-sized GPU composites, and capturing them stalled the transition under inspector instrumentation. The tier-owned CSS material stays live during the crossfade, so blur, backdrop-dependent colour and the fade itself are unchanged.
- ed1dc11: Render a unified circular Aurora Glass / Solid auto-adaptive dismiss button with an SVG close icon straddling the upper-right corner of all `UiToast` presentations (`compact`, `action`, and `notification`), keeping the toast surface and dismiss badge as sibling material planes for live backdrop refraction and clean WebGL corner occlusion across Vue and React; reuse the shared `.neoverse-prose a` link style for unstyled Toast action links/buttons, trim leftover right-column clearance in `toast.css`, and reset light-only status text and label foreground tokens in dark theme so system-dark mode keeps Toast indicators and actions legible.

## 0.2.2

### Patch Changes

- 9052731: Standardize the shared material's display name as Aurora Glass across the Design Lab, current documentation, package descriptions, and style comments. Light, Standard, and Immersive remain tiers of the same material, and Tokens keep the localized Chinese display names for interfaces presented in Chinese.
  
  Export `glassMaterial` from `@neoverse-ui/tokens` so consumer projects can obtain the canonical bilingual material name and tier labels directly. Preserve existing `glass-*` surface values, CSS classes and variables, package names, rendering behavior, and optical values.
  
  Refresh the affected native Windows and Linux desktop/mobile visual baselines for the canonical name, including text wrapping and linked layout changes. Generate Linux captures with the real pinned font responses cached to exclude intermittent CDN fallback rendering; retain the existing screenshot thresholds.
- f2e1bc2: Add shared Aurora Glass edge rendering to inset form controls, disclosures and table
  outlines and visible grid lines. Preserve the table's single backdrop filter,
  native form interactions, clipping, and local Select-panel fallback.
  Avoid the competing dark lower inset shadow on form controls in both themes
  when the WebGL edge is active, while keeping interaction and fallback shadows.
  Keep the table's directional lower catch visible above its last-row cell fills.
- e8bea14: Stop scheduling repeated WebGL edge paints for background-position animations and for transformed/opacity-animated content inside an isolated, fully clipped Glass boundary. The live CSS backdrop keeps rendering that decoration while edge geometry stays unchanged. Preserve tracking for surface/ancestor motion, unclipped content, layout changes, custom properties and unknown effects; resume when clipping changes during an existing animation.
- 7adec09: Keep an Aurora Glass refresh proportional to the surfaces the fixed canvas can
  show. Offscreen surfaces are skipped before computed style and the ancestor
  opacity chain are resolved, the opacity chain is resolved once per frame, and
  repeated occlusion hit tests reuse one per-frame probe cache. Interaction latency
  on pages with many form controls and tables improves, most visibly in WebKit,
  where a document-wide refresh previously resolved style for every surface.
- ca93ad8: Preserve highlight luminance when neutralizing theme chroma in the middle of long
  light Glass surfaces, removing the extra brightness loss between corner catches.
- f32b6ad: Fix Glass runtime builds by typing the per-window CSS feature-detection API.
- a621b25: Restore the 0.2.0 light Glass directional colour, opacity response and normal canvas blending, together with its surface edge densities. Keep dark rendering and CSS-owned body blur unchanged.
  
  Cap the light edge's cool excess. The restored indigo right catch carried a blue lead of roughly three times the red and green content, which read as a blue band over pale pages. Light now trims 72% of that excess before compositing: the mint-to-indigo direction survives, the cast does not. The cap is gated to light surfaces, so dark Glass keeps its response without a change in blend mode, uniforms or canvas output.
  
  The grey-backdrop case in the visual suite bounds how far blue may lead the green and red content, so the cool edge cannot silently regress into a cast.
- ca68501: Keep a continuous, fine light-mode Glass edge while moderately emphasizing its upper-left and lower-right corners.
- fefd23a: Keep the light Aurora Glass rim translucent instead of painting a saturated
  cyan stroke on pale backdrops. The light fragment mixes 70% toward the neutral
  edge light and leaves the theme accents as a 30% tint, the former 1.35 light
  alpha gain is removed, and large light surfaces use 0.36 / 0.38 / 0.40 edge
  opacities. Dark composition, geometry, blur and the 0.34 alpha ceiling are
  unchanged.
- 8508c04: Keep immersive scrollbar thumbs painted in hover and drag states, preserve their
  native padding-box clip, and keep Vue and React document rails visible while the
  pointer rests on them or a drag is held. Restart automatic hiding after the
  interaction ends.
  
  Detect overlapping Glass surfaces that cross an edge between the renderer's
  fixed hit-test points. Pointer-transparent overlays that are guaranteed to be
  above ordinary Glass surfaces can opt into the edge mask with
  `data-neoverse-glass-occluder="topmost"`. The edge shader, backdrop sampling,
  body blur, and optical colours are unchanged.

## 0.2.1

### Patch Changes

- Restore live-backdrop directional RGB edges with theme-aware exposure, clipping and
  circular-surface coverage. Add the explicit `backend: 'native'` SVG displacement
  alternative while retaining the default WebGL path and CSS fallback. Preserve
  live DOM/canvas/video backdrops, reduced-transparency behavior and observer cleanup.

- bf1b739: Add shared Checkbox, RadioGroup, Switch, Field, Popover and DropdownMenu contracts across Vue and React, including validation and readonly states. Field exposes explicit control bindings for accessible descriptions, messages and native required/disabled state.
  
  Require Vue 3.5 or later to match the SSR-stable useId API used by Field and choice controls.
  
  Introduce the framework-independent Overlay Runtime and reuse it for Select positioning and dismiss behavior. Ship the corresponding form/overlay tokens and consumer CSS, validate public exports from packed packages, and harden Glass context recovery and observer cleanup.
  
  Keep controlled overlay state authoritative when a parent rejects a dismiss request, and capture the mounted React panel for listener cleanup.
  
  Use native checkbox checked state for React Switch accessibility so uncontrolled form resets cannot leave stale aria-checked state.

## 0.2.0

### Minor Changes

- 5674b0f: Establish the 0.2.0 canonical design-system contracts.

  This release line intentionally removes compatibility APIs from 0.1.x: Motion uses semantic roles, Tokens use canonical component and typography namespaces, Glass is reduced to subtle/elevated/immersive, Vue removes UiGlassSurface and the glass-card preset, the Glass runtime drops historical aliases, and theme selection uses data-theme only.

  It also promotes the React adapter and Giscus theme packages to public package boundaries, adds first-class tokenized `UiTable` and `UiDisclosure` contracts across Vue and React, and includes the refined component, material, accessibility, and Design Lab contracts validated for the 0.2.0 migration.

  Motion now owns the shared enter/exit Presence engine and interruptible page View Transitions, including optional WebGL2 Particle Dissolve with capture/synthetic pipelines, crossfade fallback, and reduced-motion handling. Vue exposes `UiPresence`, `presence`, and `staggerStyle`; React exposes `UiPresence` and `useUiPresence`. Framework adapters share Motion presets and lifecycle cleanup rather than defining separate animation recipes.
