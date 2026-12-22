# @neoverse-ui/motion

## 0.4.1

### Patch Changes

- 2de63de: Reveal dialogs, menus, hover cards and form panels from their trigger and back without stretching their text or icons. Keep preview images and shared covers proportional when the source and destination have different shapes. Clip Image Preview flights against sticky and fixed chrome, fall back to a modal fade when the origin thumbnail is fully occluded, and keep closed disclosure content out of the optical scene.
- e3929a1: Restore animated disclosure expansion and collapse in Firefox. Dialogs, popovers, dropdowns and context menus now finish their exit motion in browsers that cannot keep a closing panel in the top layer. Reopening interrupts the exit, and reduced motion still skips the movement. Reveal panels from their trigger and back without stretching text or icons, and keep preview images and shared covers proportional when source and destination shapes differ.
- 962c23f: Add `shape="pill"` to `UiDock` for a capsule-shaped shell, navigation items, and moving selection. The default `shape="rounded"` keeps all three rounded rectangles. Use Sidebar for vertical navigation.
  A single ghost icon button with `surface="none"` in the trailing slot shares the Dock surface without a separate tray.
  
  Drag the selection with a mouse or touch in Dock, Sidebar, Tabs, and SegmentedControl. The selection follows the pointer and glides once to the nearest enabled destination or choice on release, without bounce. Dock and Sidebar activate their existing links without owning route state; Sidebar limits dragging to the current group and preserves scrolling from inactive rows. Reduced motion keeps direct dragging and skips the settling glide.
  `@neoverse-ui/motion` exports `attachControlSurfaceIndicator` and `ControlSurfaceIndicatorOptions` for the shared Dock/ControlSurface marker and selection geometry; `SelectionIndicatorOptions` and `SelectionPlateOptions` accept `draggable` (and `SelectionIndicatorOptions.optionSelector`). Tabs render dedicated tabpanels and Dock/Sidebar use native links for destinations.
- 3135fa6: Keep touch targets from overlapping adjacent options in Tabs, SegmentedControl, Dock, and Sidebar. Dragging now moves focus without showing a keyboard ring, and keyboard navigation restores visible focus.
  
  Keep pressed feedback visible during touch gestures, including underline Tabs and reduced-motion SegmentedControl. Tabs show only the moving highlight during a drag. SegmentedControl accepts releases inside the expanded touch target instead of snapping back at the button edge.
- 2de63de: Keep segmented thumbs proportional and switch thumbs round during interaction. Navigation markers follow the edges without thickening; navigation items used as buttons reserve their border for forced colors so indicator percentages resolve against the full edge. Command text, choice marks and copy confirmations stay at their natural size, and carousel targets stay in place as the selected page changes.
- Updated dependencies [962c23f]
- Updated dependencies [7992078]
- Updated dependencies [c1167e4]
- Updated dependencies [907b034]
- Updated dependencies [5c0922d]
- Updated dependencies [907b034]
- Updated dependencies [2de63de]
  - @neoverse-ui/tokens@0.5.1

## 0.4.0

### Minor Changes

- eda9b25: Complete the CSS-first layout system and declarative motion layer for 0.6.0:
  
  - Extend `UiGrid`, `UiStack`, and `UiAppShell` with responsive alignment, distribution, wrapping, split gaps, auto-flow, container-query shell responsiveness, and opt-in sticky headers.
  - Add `UiGridItem`, resizable keyboard-accessible `UiSplitPane`, and CSS-first aspect-ratio, sticky, and viewport/container responsive visibility utilities.
  - Add SSR-safe `attachScrollReveal` and `applyMotionStagger` primitives in `@neoverse-ui/motion` along with Vue and React `UiReveal`, `UiStagger`, `UiCollapse`, `useScopedLayoutReflow`, `useSharedElementTransition`, and React `useLayoutWidthMotion`.
- eda9b25: Add opt-in scoped reflow for retained layout items and responsive side-region placement for Vue and React AppShell. Existing breakpoints remain CSS-first without default motion.

### Patch Changes

- eda9b25: Choose a year, then a month and day inside one DatePicker dialog. The grids use a local depth transition that follows the selected cell without moving the panel. Selected dates now use a soft accent, and the text fades before the panel collapses. Dates commit as soon as they are chosen. The default range spans 1970 through next year.
- eda9b25: Preserve cumulative ancestor zoom and scale when rendering the appearance-transition cutout mirror so controls inside scaled surfaces stay aligned during rapid theme reversals.
- eda9b25: Follow a held horizontal drag across Tabs and activate the nearest enabled tab on release, with the selection marker tracking the pointer and reduced motion keeping direct dragging. SegmentedControl now cancels the native click that follows a drag even when the engine retargets it to the origin option, so the released selection stays snapped instead of springing back.
- eda9b25: Keep the sidebar selection plate aligned during the sidebar's existing width transition instead of starting a second geometry transition.
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
  - @neoverse-ui/tokens@0.5.0

## 0.3.0

### Minor Changes

- 8622497: Add `.nv-scroll-smooth` for scroll containers that use native fragment navigation. The utility leaves anchor alignment and browser history intact and skips smooth scrolling when reduced motion is requested.
- 776e1c9: Add `animateDisclosure()` for mounted disclosure regions.
  
  The helper animates one region between zero and its natural height on the `state` role, applies `hidden`, `inert`, and `aria-hidden` while closed, continues from the height currently on screen when reversed, and restores inline `height`/`overflow` when the run settles. Reduced motion, a missing duration token, or no Web Animations API applies the target state immediately.
  
  The Design Lab uses it for the Explorer's specimen leaf lists, so expanding and collapsing a module no longer snaps, and the Motion module's Disclosure motion specimen demonstrates the primitive.
- 8622497: Animate labeled Divider alignment by resizing its rules on the shared spatial motion role. Avatar shape changes now use the shared shape transition. Both respect reduced motion.
  
  Add `nativeSnapshot: false` to play a standard Motion preset in its live region without lifting pixels into the document snapshot layer.
- 0ac431a: Add the shared layout width motion for boxes whose content changes size.
  
  `@neoverse-ui/motion` now exports `captureLayoutWidths` and `animateLayoutWidths`. The pair samples every rendered box before a layout-changing update, resolves all natural endpoints before the first animation starts, and animates the changed widths on the `spatial` role with a `width` keyframe pair, so an interrupted run continues from the frame it reached and releases its fill when it ends. Hidden boxes, unchanged widths, reduced motion, and missing duration tokens resolve to no animation.
  
  `@neoverse-ui/vue` now exports `useLayoutWidthMotion`. It wires the two update phases (sample and cancel in the pre-flush, animate in the post-flush) and ends a running motion on viewport resize, a reduced-motion change, or unmount. Nothing plays on first render or hydration.
  
  Growing boxes now keep their replacement copy on one line while the width catches up: `white-space: nowrap` and `overflow: clip` are applied inline for the run and restored on finish or cancellation. Without it, longer labels wrapped inside the still-narrow box, changing its height and shifting the surrounding layout mid-animation — the visible hitch on a narrow-to-wide language switch. Shrinking boxes are unaffected.
  
  This moves the language-switch width reconciliation out of consumer code: the navigation shell no longer measures brand, navigation, and preference widths itself. The Design Lab exercises the same composable in its Transitions specimen and binds it to its own toolbar controls; browser checks cover both switch directions, unchanged line counts and container heights, restored inline styles, and one shared duration per resized group.
- b562b3c: Use the panel's own document for anchored positioning and tracking, and resolve calculated CSS gaps. Presence follows the applied exit animation instead of a fixed timeout.
  
  DatePicker uses the locale's first weekday by default; `firstDayOfWeek` accepts Sunday (`0`) through Saturday (`6`). Pagination and DataTable support complete page labels, and DataTable supports custom row selection labels. Combobox and Command accept optional matching predicates while preserving their default search behavior.
- ed1dc11: Add the `material-fade` appearance snapshot kind for whole-page material switches and allocate Aurora Glass optics on demand. A page whose automatic surfaces all resolve to Solid now mounts no canvas, WebGL context, shader program or buffer; the shared renderer activates when a Glass surface appears and releases the context, native SVG filters and cached maps after the last one disappears. `mount`, `refresh`, `suspend`, `resume` and `destroy` keep their existing contract.
- 18674f0: Add four presence presets and give every preset a declared fallback.
  
  `bloom` grows out of a blurred field, `haze` pulls focus out of a heavier fog
  over the expressive duration, `sway` lands slightly tilted, and `spring` travels
  a short distance on a curve that passes its endpoint once. The engine now
  transitions the individual `rotate` property alongside `opacity`, `translate`,
  `scale` and `filter`, so exits return along the same tilted path; the enter frame
  pins `rotate` to `0deg`, which leaves elements without their own rotation
  unchanged. Tokens add `--neoverse-motion-easing-spring`, the bloom and haze blur
  radii, the sway angle, and the fallback scales the blur presets use when the
  filter pass is unavailable.
  
  `data-neoverse-motion-fallback` (`presenceFallbackAttribute`) selects a declared
  profile on any ancestor: `no-filter` drops the blur passes and keeps the arrival
  through scale, `fade-only` reproduces an engine without individual transform
  properties. `@supports not (filter: blur(1px))` applies the same `no-filter`
  values automatically, and the Design Lab's Presence specimen switches between
  profiles so the fallback is visible rather than described.
- d0a253b: Add `attachSelectionPlate` to Motion and apply it to `UiSidebar` and `UiTableOfContents` in Vue and React. One selected background now moves between active entries with the shared spatial motion instead of repainting each item. Selections marked with `data-neoverse-selection-group` reset at the destination when they cross a group boundary instead of travelling over group headers. `UiSidebar` exposes `navigationIndicator` (default true). Reduced motion and forced colors keep the static selected state.
- 828387e: Animate dialogs, popovers, dropdown menus, context menus, submenus, and Select panels from their visual source and back. Vue and React Dialog accept a `motionSource` element when the focused opener is not the intended source. Reduced motion skips the shared-element transform.
  
  Apply Dialog's translucent fill above the scrim without changing the elevated glass blur or dimming the foreground panel.
  
  Slide an open context menu to the next right-click location without replaying its enter and exit animations.
  
  Keep submenu opener hover feedback consistent with other menu rows by painting one highlight while expanded.
  
  Restore a continuous, directional glass rim on native and fallback overlay panels without painting a duplicate edge in the shared canvas.
  
  Deepen the Dialog-only scrim in both themes without changing the translucent panel fill.
- 776e1c9: Enrich `@neoverse-ui/motion` page transitions beyond the experimental HTML-in-Canvas particle dissolve with nine standard, zero-experimental presets (`fade`, `glide`, `slide`, `push`, `depth`, `veil`, `curtain`, `iris`, `morph`), shared-background preservation via `contentTarget` / `[data-neoverse-page-content]` and `background: 'auto' | 'shared' | 'surface'`, PPT-style `[data-neoverse-page-morph]` element morphing, directional choreography (`forward`, `backward`, `up`, `down`), scoped region snapshots (`nv-page` via `target`), `iris` trigger origins, non-sticky WAAPI outlet and FLIP morph fallbacks when View Transitions are unavailable, and `stopViewTransition()` / `supportsViewTransition()`.
  
  Add shared `--neoverse-motion-page-*` tokens to `@neoverse-ui/tokens` and bundle the page-transition stylesheet rules through `@neoverse-ui/motion/css` and `@neoverse-ui/tailwind`.
- ad7335a: Update `UiSegmentedControl` in Vue and React with pill and rounded shapes, and text, icon, and language variants. The selection plate previews the pressed option, follows a horizontal drag, and settles on the nearest enabled option on release without committing canceled input. Preserve Aurora Glass tier blur, the shared outer edge, and the aurora selection palette. Remove the loading state and decouple segmented control geometry and selection tokens from `ControlSurface`, `Tabs`, `Pagination`, and `NavigationItem`.
- fb4bd9a: Add shared spatial selection motion for Tabs and Pagination. Respect reduced-motion preferences and retain accessible active semantics.
- 996163e: Add `morphKey` to the `morph` page transition. A selected work's cover can expand from its card into the detail view and return to the same card without giving other covers their own snapshots. The same key works with View Transitions and the Web Animations fallback.
- deaa898: Add keyed layout-handoff reconciliation (`captureLayoutHandoff` / `reconcileLayoutHandoff`, `data-neoverse-layout-handoff`) to `@neoverse-ui/motion` for smooth skeleton-to-content transitions, and add typography-matched `1lh` line-box skeleton styles (`.ui-skeleton-line`, `.ui-skeleton-lines`) plus the `lines` prop on Vue and React `UiSkeleton`.
- 9f708a1: Add framework-neutral appearance transitions for a soft, control-centered theme reveal, theme and language crossfades, and an opt-in observer for animating control width and height changes.
  
  Keep the live page clickable during appearance transitions. Let controls resize during locale changes while their compact labels stay on one line.
  
  Reverse an in-flight theme reveal or fade from its current frame when a request returns to the previous palette.
  
  Settle theme-triggered paint transitions under the appearance snapshot to prevent Glass controls from briefly repainting an old tint.
- d0a253b: Animate terminal expansion and restoration with shared spatial layout motion and root-attribute-only observation.
- 828387e: Unify overlay panel surface optics, typography, menu hover feedback, modal scrim/layering, focus modality, and expanded placements and scenarios across Popover, DropdownMenu, ContextMenu (including submenus), Select popovers, and Dialog.
  
  - Standardize all floating panels (`.ui-overlay-panel`) and submenus on `material-glass-elevated` with unified `14px` body-sm typography, compact menu padding, and unobstructed `1.25px` directional Aurora Glass rim highlights while removing outer/inset legacy shadows and dark borders that covered the glass edge.
  - Route all clickable menu/option rows through the shared `control-feedback` `--neoverse-quiet-control-feedback` wash with consistent foreground contrast, and align interactive overlay buttons onto `<UiButton>`.
  - Upgrade `UiDialog` to share `.ui-overlay-panel`, `material-glass-elevated`, and `.nv-presence` enter/exit discrete transitions at `--neoverse-layout-layer-modal` (`show()` + `.ui-dialog__backdrop` dimmed scrim + scoped Tab trapping) so higher-layer browser extensions stay unobstructed above the modal, and expose `size` (`sm | md | lg`) and `role` (`dialog | alertdialog`).
  - Add shared pointer/keyboard focus modality tracking (`focusElement`) and single-Tab exit (`tabindex="-1"` on menu/listbox items) across `overlay-runtime`, `UiDropdownMenu`, `UiContextMenu`, `UiSelect`, `UiPopover`, and `UiDialog`, suppressing pointer-initiated visual focus rings until keyboard navigation begins.
  - Expand `OverlayPlacement` (`auto`, `bottom-start`, `bottom`, `bottom-end`, `top-start`, `top`, `top-end`, `left-start`, `left-end`, `right-start`, and `right-end`) and add `triggerSize`, `checked`, and `shortcut` support on `UiPopover` / `UiDropdownMenu`.
- a8570da: Add the `violet` primitive color scale (`--neoverse-color-violet-50` through `950`), expand border style tokens (`dashed`, `dotted`, `double`, `none`), add shared GFM alert/callout styles (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), fix double-bordered code block figures, elevate table floating depth with unclipped shadow clearance, add reusable `.ui-surface-well` recessed surface styles with strong contrast across Glass/Solid/Frosted, add `--neoverse-scrollbar-immersive-track-margin` rounded-corner track clearance and restore `.scrollbar-immersive` across prose/code-block/terminal scroll regions, align Dark Aurora Glass diagonal catch reach and brightness with Light mode's restrained optical contract across controls and cards, add WAAPI track & motion-token resolution helpers (`animateMotionTrack`, `resolveMotionDuration`, `resolveMotionEasing`, `resolveMotionDistance`, `sampleCubicBezier`) in `@neoverse-ui/motion`, preserve region shadows across View Transitions, add reusable `--neoverse-motion-shape-transition` tokens for smooth control shape changes, add lively choice animations (`pathLength="1"` progressive checkmark draw-in), and prevent ellipsis flashing during layout width/size animations.

### Patch Changes

- 4ce83d2: Keep the mirrored form caret ribbon in layout pixels so preview zoom and ancestor scale no longer stretch its flight beyond the text.
- fd23ed7: Clip the moving navigation selection plate to the selected row's visible box inside collapsing disclosures and nested scrollports, so its background shrinks with the row instead of lingering beneath a closed list.
- d0a253b: Add a `stacked` appearance to `UiCodeBlock` in Vue and React. With multiple language variants, the tabs move into their own underline strip above a second row carrying the title and copy control; `inline` remains the default single-row header. The active marker (the underline in `stacked`, the background plate in `inline`) moves between tabs with the shared spatial motion instead of switching instantly. Reduced motion keeps a static marker. The appearance is inert for a single language, and tab semantics, keyboard navigation, and copying are unchanged.
- 2795395: Respect the current reduced-motion preference when list items reflow, including before WebKit notifies existing media query listeners.
- 828387e: Make the Input and Textarea caret stretch toward its next position horizontally or across rows, then settle back to its original shape. Rapid movement resumes from the painted caret, while text changes, scrolling, and reduced motion keep placement immediate.
- 9c4ded9: Extend layout size motion (`data-neoverse-size-motion` and `data-neoverse-size-motion-label`) beyond compact controls to `UiCard`, visible `UiSurface` containers (`surface !== 'none'`), `UiStatCard`, `UiEmptyState`, `UiNotice`, `UiTag`, `UiTable`, `UiDataTable`, `UiTimeline`, `UiProgress`, `UiSpinner`, `UiDivider`, `UiInputGroup`, `UiSearchBox`, `UiBreadcrumb`, `UiStepFlow`, `UiTableOfContents`, `UiTooltipSurface`, and inline trigger buttons (`UiPopover`, `UiDropdownMenu`, `UiHoverCard`), while keeping layout-only `surface="none"` surfaces and scoped owners like `UiTerminalSurface` opted out. Scope `attachLayoutSizeMotion` single-line label locks to each label's nearest owning target (`label.closest(targets) === element`) so resizing an outer card or surface never clips descendant control labels.
- c68ccfc: Keep pointer editing free of keyboard focus rings across inputs, InputGroup, OTP, MultiSelect, and choice controls. Paint InputGroup as one field surface and smooth the rounded edges of choice controls. Mount Select, Combobox, MultiSelect, and DatePicker panels in the document overlay layer with the invocation material, modal-aware stacking, and in-place fades that never scale their contents. Animate new MultiSelect tags.
- 776e1c9: Keep Aurora Glass edges tightly aligned to surfaces through WAAPI size/width motion, CSS rotations/transforms, blur arrivals, fixed-position clipping, and top-layer overlays without frame lag or duplicate rims.
- 38a13ed: Keep the particle dissolve's HTML-in-Canvas capture alive in Chrome 157+. The
  157 stable `drawElementImage()` refuses to draw unless the canvas carries
  `content="drawable"` and the element it draws carries `drawable`, so the old
  `layoutsubtree`-only capture threw `InvalidStateError`, uploaded an empty
  texture, and every page transition silently degraded to the crossfade. The
  capture canvas now opts in with both spellings (Chromium 147-156 ignores
  `content`, 157+ ignores `layoutsubtree`), and the sanitized clone is marked
  drawable before it is laid out inside that canvas.
- d2e476a: Let the locale selector's thumb slide during a language crossfade without changing how theme and material transitions settle selection.
- d0a253b: Reduce layout motion observer callbacks and disclosure measurements while preserving interruption and natural sizing.
- 8b5fb19: Fix native Node.js ESM imports for Glass Runtime, Motion, Overlay Runtime, and React, including React server rendering. The packages now emit explicit relative JavaScript paths. Vue publishes bundled declarations so consumers can resolve its component types with TypeScript's Node16 and NodeNext module resolution without skipping library checks. Public import and stylesheet paths are unchanged.
- 828387e: Smooth pagination layout changes in Vue and React: retained controls slide to their new positions, new page numbers and ellipses fade in, and wrapped rows expand or collapse without a height jump. Reduced-motion preferences keep layout updates immediate.
- a8570da: Refine Disclosure collapse animation and prevent rapid-click summary selection, add GFM code block and multi-variant divider styling across Solid, Frosted, and Aurora Glass, keep the locale SegmentedControl thumb visibly gliding during Motion language switches, and refine Solid borders plus Solid/Frosted primary button colors for consistent contrast and tactile depth.
- b562b3c: Add `UiSearchBox` to Vue and React: a controlled search field with an accessible clear button and optional filters in a labeled dropdown. Activate the query field or use the filter button to open it. Clearing the query preserves filter values, and Enter in the query retains native form submission. Search logic and filter state stay with the consumer.
  
  SearchBox, Select, Combobox, MultiSelect, and DatePicker now expand from their anchors and retract to them without leaving the document overlay layer. Reduced motion skips the animated movement.
- 776e1c9: Restrict vertical press squishing on `UiSegmentedControl` thumbs to elongated `pill` capsules. Circular (`icon` or equal-aspect) and `rounded` thumbs now scale uniformly around their center when pressed or dragged, with dedicated `--neoverse-control-segmented-circular-press-scale` and `--neoverse-control-segmented-pill-press-scale-y` tokens.
- 828387e: Land the SegmentedControl thumb on its committed option while a theme or locale view transition owns the page. The incoming snapshot now carries the new selection, so rapidly switching the theme icons no longer uncovers the previous position and slides the thumb back.
- 770e75a: Keep the shared selection plate on its item while a reflow animation runs inside the track. An expanding disclosure above the active entry used to move the item without a size or attribute change, so the plate kept the geometry it measured at the start of the run and settled away from the selection. The plate now follows every frame of a running size animation, keeps its spatial transition for selection changes and paint-only transitions, and restores the transition when the animation ends.
- d49beed: Move the shared caret blink keyframes to the Motion stylesheet. Form and terminal carets retain the same blink curve and timing through both the Tailwind theme and the component stylesheet entry.
- 62101f3: Switch from MIT to the Star And Thank Author License 2.0 (SATA). The license has no SPDX identifier, so package metadata records `SEE LICENSE IN LICENSE` and every tarball ships the repository `LICENSE` unchanged.
- 5be942c: Stop theme switches from scheduling hundreds of identical Glass repaints. Colour-only transitions now count as static, style mutations outside Glass surfaces are ignored, and edge repaints are capped at roughly 60 fps, so high-refresh displays no longer churn identical frames or garbage-collect during the switch.
  
  `@neoverse-ui/motion` excludes the fixed Glass canvases from the theme view-transition snapshot: they are viewport-sized GPU composites, and capturing them stalled the transition under inspector instrumentation. The tier-owned CSS material stays live during the crossfade, so blur, backdrop-dependent colour and the fade itself are unchanged.
- Updated dependencies [d2e476a]
- Updated dependencies [deaa898]
- Updated dependencies [fb4bd9a]
- Updated dependencies [776e1c9]
- Updated dependencies [ad7335a]
- Updated dependencies [ad7335a]
- Updated dependencies [18674f0]
- Updated dependencies [ad7335a]
- Updated dependencies [deaa898]
- Updated dependencies [d2e476a]
- Updated dependencies [776e1c9]
- Updated dependencies [d0a253b]
- Updated dependencies [828387e]
- Updated dependencies [f7aeeef]
- Updated dependencies [9f708a1]
- Updated dependencies [d0a253b]
- Updated dependencies [4b5b4cd]
- Updated dependencies [62efaaa]
- Updated dependencies [a4561d5]
- Updated dependencies [d0a253b]
- Updated dependencies [2795395]
- Updated dependencies [e7e0f64]
- Updated dependencies [ad7335a]
- Updated dependencies [d0a253b]
- Updated dependencies [d0a253b]
- Updated dependencies [a8570da]
- Updated dependencies [770e75a]
- Updated dependencies [828387e]
- Updated dependencies [fb4bd9a]
- Updated dependencies [d49beed]
- Updated dependencies [d0a253b]
- Updated dependencies [7968997]
- Updated dependencies [d0a253b]
- Updated dependencies [776e1c9]
- Updated dependencies [af7396b]
- Updated dependencies [d0a253b]
- Updated dependencies [828387e]
- Updated dependencies [43adda6]
- Updated dependencies [43adda6]
- Updated dependencies [a4a361f]
- Updated dependencies [d2e476a]
- Updated dependencies [ceb60de]
- Updated dependencies [abaeb15]
- Updated dependencies [f3701f8]
- Updated dependencies [a0b0cfe]
- Updated dependencies [a4a361f]
- Updated dependencies [a4a361f]
- Updated dependencies [2e8a6a1]
- Updated dependencies [d0a253b]
- Updated dependencies [18674f0]
- Updated dependencies [828387e]
- Updated dependencies [828387e]
- Updated dependencies [18674f0]
- Updated dependencies [ad7335a]
- Updated dependencies [9f5dbc3]
- Updated dependencies [ad7335a]
- Updated dependencies [828387e]
- Updated dependencies [a8570da]
- Updated dependencies [d0a253b]
- Updated dependencies [7968997]
- Updated dependencies [fb4bd9a]
- Updated dependencies [a8570da]
- Updated dependencies [43adda6]
- Updated dependencies [776e1c9]
- Updated dependencies [ad7335a]
- Updated dependencies [8228c47]
- Updated dependencies [9ee9672]
- Updated dependencies [776e1c9]
- Updated dependencies [4ce83d2]
- Updated dependencies [b562b3c]
- Updated dependencies [776e1c9]
- Updated dependencies [ad7335a]
- Updated dependencies [af7396b]
- Updated dependencies [776e1c9]
- Updated dependencies [fb4bd9a]
- Updated dependencies [deaa898]
- Updated dependencies [7ce11cd]
- Updated dependencies [828387e]
- Updated dependencies [7e1f4d1]
- Updated dependencies [d0a253b]
- Updated dependencies [184279a]
- Updated dependencies [996163e]
- Updated dependencies [7ff8fb8]
- Updated dependencies [996163e]
- Updated dependencies [ed1dc11]
- Updated dependencies [62101f3]
- Updated dependencies [deaa898]
- Updated dependencies [828387e]
- Updated dependencies [ec985d3]
- Updated dependencies [7e1f4d1]
- Updated dependencies [776e1c9]
- Updated dependencies [2602b65]
- Updated dependencies [62101f3]
- Updated dependencies [4ce83d2]
- Updated dependencies [ed1dc11]
- Updated dependencies [d0a253b]
- Updated dependencies [828387e]
- Updated dependencies [a8570da]
  - @neoverse-ui/tokens@0.4.0

## 0.2.2

### Patch Changes

- 7ca8673: Keep open fallback overlay and select panels at their visible resting state in browsers without the Popover API. Include the existing fallback-open classes in the presence selectors, using forgiving `:is()` so an unsupported `:popover-open` does not invalidate them, and retain reduced-motion timing for these panels.
- Updated dependencies [9052731]
- Updated dependencies [fefd23a]
- Updated dependencies [243c24a]
- Updated dependencies [b949ca0]
- Updated dependencies [ca93ad8]
- Updated dependencies [f2e1bc2]
- Updated dependencies [b10d0aa]
- Updated dependencies [2e2da45]
- Updated dependencies [a621b25]
- Updated dependencies [fefd23a]
- Updated dependencies [ca93ad8]
- Updated dependencies [f2e1bc2]
- Updated dependencies [8508c04]
- Updated dependencies [ca93ad8]
  - @neoverse-ui/tokens@0.3.1

## 0.2.1

### Patch Changes

- c95d08e: Animate Vue TransitionGroup FLIP transforms so reordered list items move continuously instead of jumping to their new positions.
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [a2439f4]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [bf1b739]
- Updated dependencies [bf1b739]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [c1af554]
- Updated dependencies [c95d08e]
- Updated dependencies [bf1b739]
- Updated dependencies [a2439f4]
- Updated dependencies [f2500fe]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
  - @neoverse-ui/tokens@0.3.0

## Unreleased

### Patch Changes

- Reduced page-transition particle count using wider shared grid spacing.

## 0.2.0

### Minor Changes

- 5674b0f: Establish the 0.2.0 canonical design-system contracts.

  This release line intentionally removes compatibility APIs from 0.1.x: Motion uses semantic roles, Tokens use canonical component and typography namespaces, Glass is reduced to subtle/elevated/immersive, Vue removes UiGlassSurface and the glass-card preset, the Glass runtime drops historical aliases, and theme selection uses data-theme only.

  It also promotes the React adapter and Giscus theme packages to public package boundaries, adds first-class tokenized `UiTable` and `UiDisclosure` contracts across Vue and React, and includes the refined component, material, accessibility, and Design Lab contracts validated for the 0.2.0 migration.

  Motion now owns the shared enter/exit Presence engine and interruptible page View Transitions, including optional WebGL2 Particle Dissolve with capture/synthetic pipelines, crossfade fallback, and reduced-motion handling. Vue exposes `UiPresence`, `presence`, and `staggerStyle`; React exposes `UiPresence` and `useUiPresence`. Framework adapters share Motion presets and lifecycle cleanup rather than defining separate animation recipes.

### Patch Changes

- Updated dependencies [5674b0f]
  - @neoverse-ui/tokens@0.2.0
