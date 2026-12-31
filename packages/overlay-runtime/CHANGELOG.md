# @neoverse-ui/overlay-runtime

## 0.7.0

### Minor Changes

- 6b421ff: Use `UiScrollbar` on documents and local containers, with vertical, horizontal or both rails. Pass a scrollable element as `target`, `null` while it mounts, or omit `target` for the document. Scrollable components now use the same overlay rails without reserving layout space.
  
  Preformatted terminal lines, prompts and recorded commands now use independent horizontal overlay scrollbars. The standalone Giscus themes leave comment field scrollbars to the browser.
  
  Breaking change: remove `.scrollbar-immersive` from your markup. Use `UiScrollbar` for a styled overlay or keep the browser default. Remove native-only overrides for `railInset`, `trackMargin`, `thumbMinLength`, `thumbBorderWidth` and `thumbHoverBorderWidth` from `cssVariables.components.scrollbar.immersive` and their corresponding CSS variables.

### Patch Changes

- d618e73: Keep both sides of menus and option lists evenly padded when all rows fit. Reserve space for the vertical scrollbar only while content overflows, without shifting rows when the thumb fades.
- 35ef13e: Use native continuous corners on rounded surfaces, controls, rectangular skeletons, reading content and semantic radius utilities without changing sizes or capsule ends. Portaled overlays follow the invoking scope's corner choice. Match Aurora Glass edges, clipping and mixed-material occlusion to the painted contour, and avoid repeat hit tests on distant surfaces during motion. Update all four packages together. Unsupported browsers and the native displacement backend retain round corners.
- 6b421ff: Keep scrollbar drag targets clear of sidebar links, menu items, selection lists, command results and calendar years without resizing rows when the thumb hides. Use `ui-scrollbar-gutter` on custom interactive scrollports for the same clearance.
  
  Keep replacement scrollports mountable when a Vue component switches views, including the year-to-month transition in the date picker.
- 8da4e52: Prevent navigation controls and segmented controls from creating unexpected horizontal or cascaded vertical scrollbars. Contain touch hit-area pseudo-elements and bare slider track bleed within each component's own box, keep tab lists inside outer grid tracks while scrolling internally, keep breadcrumb boxes within their parent's inline-end edge, and bind vertical scrollbars only for vertical navigation lists and menus.
- 93f235d: Keep container scrollbars aligned when surrounding content reflows or the scrollable region has fractional dimensions, so dragging the content does not accidentally grab the scrollbar.

## 0.6.0

### Minor Changes

- ea68108: Bind `UiTooltipSurface` to one or more triggers with `useAnchoredTooltip` in Vue and React. Tooltips follow focus, scrolling and layout changes, fit the available space and point back to the trigger without consumer positioning code.
- 269521b: Tabs can fill a row, name external panels and keep touch targets within the track. Sidebar reveals the current item without scrolling the page. Date fields keep their label and description, terminal prompts support a busy state, and tables can borrow a card's surface.
  
  Reserve viewport insets for context menus and their submenus. Right-clicking another region hands off the menu without pulling focus back. Use `getOverlayPhase` and `waitForOverlayExit` before capturing a page. Image previews wait for image dimensions before leaving the thumbnail and cover background Glass edges until they close.
  
  Use `closeLabel` for a Dialog title action, `resetKey` for a fresh Toast timeout and `presentation="action-only"` for one compact Toast action.
- ea68108: Inline `scrollbarCriticalCss` in the server-rendered head to hide the native document rail before a client-only `UiScrollbar` mounts. The overlay now updates its thumb and visibility after navigation and document height changes without a route-specific `refreshKey`.
- 9608c66: Add UiTimePicker for Vue and React with 24-hour text input, keyboard navigation and explicit confirmation. The hour and minute columns wrap independently and glide to each new target as the user clicks or scrolls.
- ea68108: Call `installCssZoomGeometry()` before mounting controls in embedded Chromium to align zoomed navigation, anchored panels and pointer hit targets. Standard engines keep their native geometry methods.

### Patch Changes

- f867c07: Make dark Aurora Glass controls, status indicators and floating panels easier to distinguish without adding outlines or changing the body blur. Keep the tooltip edge around its pointer and the rims of menus and tabs in place as their contents scroll.
- 6add0ed: Center Image Preview in the full viewport and float its toolbar and caption above the photo. Zoomed photos now reach the bottom edge and can be dragged beside the toolbar. Keep the Glass toolbar sampling its backdrop throughout the opening and closing fades.
- 0b44c2e: Hide `UiScrollbar` and cancel active drags while a dialog, modal drawer or image preview locks the document. The rail resumes at the current page position after the last lock closes or unmounts, without changing native scrollbar preferences or scrolling inside the overlay.
- fe7c2c5: Use `stretch` on SegmentedControl to fill a row with equal-width options and `wrapLabel` on NavigationItem to display long labels across lines. Navigation tracks can opt into a soft accent selection with `ui-navigation-selection-track--accent`. Hidden selection plates no longer extend the scroll range, and default size motion leaves Sidebar and wrapping rows to their own layout.
  
  ImagePreview returns focus to the thumbnail button when the browser does not focus it on pointer activation.
- f5b8ebe: Use the host document scrollbar in recognized in-app browsers and mobile WebViews. Set `nativeOnly` on `UiScrollbar` for custom hosts that cannot be identified automatically.

## 0.5.1

### Patch Changes

- 2de63de: Reveal dialogs, menus, hover cards and form panels from their trigger and back without stretching their text or icons. Keep preview images and shared covers proportional when the source and destination have different shapes. Clip Image Preview flights against sticky and fixed chrome, fall back to a modal fade when the origin thumbnail is fully occluded, and keep closed disclosure content out of the optical scene.
- e3929a1: Restore animated disclosure expansion and collapse in Firefox. Dialogs, popovers, dropdowns and context menus now finish their exit motion in browsers that cannot keep a closing panel in the top layer. Reopening interrupts the exit, and reduced motion still skips the movement. Reveal panels from their trigger and back without stretching text or icons, and keep preview images and shared covers proportional when source and destination shapes differ.

## 0.5.0

### Minor Changes

- eda9b25: Allow Image Preview to animate its live image between an optional thumbnail and the modal in both directions. Keep a theme-aware Glass toolbar without a second scrim, allow dismissal on empty canvas, and give reset zoom a return-arrow icon.

### Patch Changes

- eda9b25: Choose a year, then a month and day inside one DatePicker dialog. The grids use a local depth transition that follows the selected cell without moving the panel. Selected dates now use a soft accent, and the text fades before the panel collapses. Dates commit as soon as they are chosen. The default range spans 1970 through next year.
- eda9b25: Clip `UiImagePreview` shared-element open and close flights against higher-stacked sticky and fixed chrome (such as sticky headers and sub-navigation rails) so returning thumbnails do not paint over site headers, and fall back to a modal fade when the origin thumbnail is fully occluded.
- eda9b25: Restore focus after Escape without adding a keyboard ring to pointer-opened controls, while retaining visible keyboard navigation. Refresh Glass edges when a scroll moves an ancestor clip without moving the surface.
- eda9b25: Clear stale keyboard focus rings after primary pointer presses across shared controls, including image preview controls, the restored trigger, the split pane divider and its grip highlight, the scroll area surface ring, and the terminal transcript. Preserve native focus, keyboard navigation, and text-entry feedback.

## 0.4.0

### Minor Changes

- 4b5b4cd: Apply Solid material to shared controls, navigation, overlays, status displays, terminal chrome, scrollbars, and Prose. Automatic surfaces follow their nearest material scope, including when an open overlay is portaled. Explicit presets keep their existing paint. The default Glass tiers and optical parameters are unchanged.
- 62efaaa: Add a cursor-anchored context menu primitive.
  
  `@neoverse-ui/overlay-runtime` now accepts a `point` anchor alongside the existing element trigger. A point is a zero-size rect, so a panel opened at the cursor reuses the same viewport flip, clamping and CSS-zoom compensation as an anchored overlay. `trigger` is optional, `focusReturn` names where focus goes when a point-anchored overlay closes, and an all-zero layout box is skipped by the fallback containing-block correction instead of doubling the offset.
  
  `@neoverse-ui/vue` and `@neoverse-ui/react` add `UiContextMenu`. Entries are `item`, `separator` or `heading`; items carry `tone`, `disabled`, `shortcut`, `children`, and optional `checked`/`group`/`selection` for radio and checkbox rows. An item with `children` opens a submenu in its own manual popover, flush with the panel edge and aligned to the row that opened it, the way a native submenu behaves; it carries the same glass material, flips to the inline start when the viewport has no room, and follows the panel while it moves. Because a nested popover would otherwise light-dismiss the parent, the context menu itself opens as a manual popover and the runtime's new `manual` and `containedElements` options let it own outside dismissal while treating the submenu as inside. `aria-haspopup="menu"`, `aria-expanded` and `aria-controls` track the submenu, ArrowRight enters while ArrowLeft returns, and both surfaces vanish together. The panel reuses the shared glass material and the presence engine, and exposes `role="menu"` with `menuitem`/`menuitemradio`/`menuitemcheckbox` rows, ArrowUp/ArrowDown wrapping, Home/End, Escape, outside dismissal and focus restoration. The panel grows from the edge it rests against, so a menu that flips above its pointer does not slide in from the wrong side.
  
  Fallback submenus use viewport layout bounds rather than the parent's containing-block-relative CSS coordinates, keeping the parent row clickable in Firefox and WebKit without the Popover API. React also moves the menu panel to `document.body` after hydration to escape clipped consumer surfaces while retaining SSR markup.
  
  `@neoverse-ui/react` now also declares `react-dom` as a peer alongside `react`, because the context menu portals its panel and submenu into the document body. Install `react-dom` at the same major as `react` if the consumer does not provide it already.
  
  `@neoverse-ui/tokens` adds the `context-menu` component namespace for the check column, shortcut column, heading and separator colours; every value aliases an existing role. The Design Lab ships a cursor specimen and browser checks cover pointer opening, keyboard navigation, selection, focus restoration, viewport clamping and the untouched native menu outside a registered zone.
- b562b3c: Use the panel's own document for anchored positioning and tracking, and resolve calculated CSS gaps. Presence follows the applied exit animation instead of a fixed timeout.
  
  DatePicker uses the locale's first weekday by default; `firstDayOfWeek` accepts Sunday (`0`) through Saturday (`6`). Pagination and DataTable support complete page labels, and DataTable supports custom row selection labels. Combobox and Command accept optional matching predicates while preserving their default search behavior.
- 828387e: Animate dialogs, popovers, dropdown menus, context menus, submenus, and Select panels from their visual source and back. Vue and React Dialog accept a `motionSource` element when the focused opener is not the intended source. Reduced motion skips the shared-element transform.
  
  Apply Dialog's translucent fill above the scrim without changing the elevated glass blur or dimming the foreground panel.
  
  Slide an open context menu to the next right-click location without replaying its enter and exit animations.
  
  Keep submenu opener hover feedback consistent with other menu rows by painting one highlight while expanded.
  
  Restore a continuous, directional glass rim on native and fallback overlay panels without painting a duplicate edge in the shared canvas.
  
  Deepen the Dialog-only scrim in both themes without changing the translucent panel fill.
- 828387e: Add `UiDrawer` to Vue and React with controlled state, left and right placement, and optional inline presentation. Modal drawers share Dialog's document layer so they cover ordinary page overlays without hiding higher-layer extension controls.
- 7ff8fb8: Add an independent Solid palette and surface recipes for Button, Card, ControlSurface, SegmentedControl, Input, Select, Dialog, Dock, and Table. Both adapters resolve automatic surfaces in the nearest material scope, while explicit surface presets and existing Aurora Glass optics are unchanged. Portaled Dialogs retain their source material without moving the modal out of its document layer.
- 62101f3: Adopt role-based automatic surfaces and three material scopes. Frosted is an experimental foundation preview, without Aurora Glass edge rendering. Upgrade Tokens, Tailwind and the adapters together; upgrade Glass Runtime when using optional edges and Overlay Runtime when using portaled components.
  
  Breaking changes for the pre-1.0 release: import `Material` instead of `MaterialMode` and `SurfaceRole` instead of `MaterialSurfaceRole`. Replace `surfaceClasses` and `materialSurfacePresets` with `getSurfaceClass(selection, role)`. Automatic markup no longer includes `material-auto`, Solid recipe classes, or explicit Glass tier classes. Explicit `glass-*` selections and `surface="none"` keep their meaning.
  
  Minor bumps follow the independent package versions: Vue and React advance from 0.4.x to 0.5.0; other changed packages advance from their own current versions.
- 828387e: Unify overlay panel surface optics, typography, menu hover feedback, modal scrim/layering, focus modality, and expanded placements and scenarios across Popover, DropdownMenu, ContextMenu (including submenus), Select popovers, and Dialog.
  
  - Standardize all floating panels (`.ui-overlay-panel`) and submenus on `material-glass-elevated` with unified `14px` body-sm typography, compact menu padding, and unobstructed `1.25px` directional Aurora Glass rim highlights while removing outer/inset legacy shadows and dark borders that covered the glass edge.
  - Route all clickable menu/option rows through the shared `control-feedback` `--neoverse-quiet-control-feedback` wash with consistent foreground contrast, and align interactive overlay buttons onto `<UiButton>`.
  - Upgrade `UiDialog` to share `.ui-overlay-panel`, `material-glass-elevated`, and `.nv-presence` enter/exit discrete transitions at `--neoverse-layout-layer-modal` (`show()` + `.ui-dialog__backdrop` dimmed scrim + scoped Tab trapping) so higher-layer browser extensions stay unobstructed above the modal, and expose `size` (`sm | md | lg`) and `role` (`dialog | alertdialog`).
  - Add shared pointer/keyboard focus modality tracking (`focusElement`) and single-Tab exit (`tabindex="-1"` on menu/listbox items) across `overlay-runtime`, `UiDropdownMenu`, `UiContextMenu`, `UiSelect`, `UiPopover`, and `UiDialog`, suppressing pointer-initiated visual focus rings until keyboard navigation begins.
  - Expand `OverlayPlacement` (`auto`, `bottom-start`, `bottom`, `bottom-end`, `top-start`, `top`, `top-end`, `left-start`, `left-end`, `right-start`, and `right-end`) and add `triggerSize`, `checked`, and `shortcut` support on `UiPopover` / `UiDropdownMenu`.

### Patch Changes

- 476a0c8: Animate the command palette and its scrim on open and close. Add press feedback to command options and the close button, and preserve native focus restoration and reduced-motion behavior.
- c68ccfc: Keep pointer editing free of keyboard focus rings across inputs, InputGroup, OTP, MultiSelect, and choice controls. Paint InputGroup as one field surface and smooth the rounded edges of choice controls. Mount Select, Combobox, MultiSelect, and DatePicker panels in the document overlay layer with the invocation material, modal-aware stacking, and in-place fades that never scale their contents. Animate new MultiSelect tags.
- d0a253b: Keep `UiHoverCard` in the document overlay layer so floating toolbars, media players, toasts, and modal surfaces at a higher layer stay above it; the portal still escapes clipped and transformed triggers.
- 476a0c8: Animate opening, closing, and zooming in the image preview. Add press feedback to the preview controls, keep drag and pinch gestures direct, and honor reduced motion.
- b562b3c: Keep Tab and Shift+Tab responsive after dismissing an animated native modal. Complete the exit before the browser processes the first navigation key so focus advances from the invoker.
- 8b5fb19: Fix native Node.js ESM imports for Glass Runtime, Motion, Overlay Runtime, and React, including React server rendering. The packages now emit explicit relative JavaScript paths. Vue publishes bundled declarations so consumers can resolve its component types with TypeScript's Node16 and NodeNext module resolution without skipping library checks. Public import and stylesheet paths are unchanged.
- 4fab4d9: Release keyboard focus when a manual anchored overlay closes. Firefox leaves focus inside a hidden
  `popover="manual"` panel, so a dismissed context menu kept a menu row focused off-screen; the runtime
  now returns focus to the configured owner, then the trigger, then the element that held focus before
  the panel opened, and blurs the closed row when none of them applies. `AnchoredOverlayOptions` gains
  `previousFocus`, and both adapters supply it.
- 776e1c9: Convert ancestor `scale` transforms as well as CSS `zoom` when positioning an anchored fallback panel, so a panel inside a visually scaled preview still opens against its trigger.
- d0a253b: Polish the current item in Table of Contents, Tag styling, and disabled control feedback. Progress and Slider share a lighter track palette and an Aurora Glass treatment. Slider adds drag feedback and supports continuous values, a native input ID, and accessible value text. Code Block aligns its header, presents language variants as keyboard-operable tabs, and confirms copying with a success field and animated check.
  
  Applications can supply their own Code Block language icons through the Vue `language-icon` slot or the React `renderLanguageIcon` prop.
  
  Labeled dividers keep their captions clear of the rule and retain the selected line pattern in either orientation.
  
  Table of Contents adds a refined rail outline and optional bulleted and numbered outlines through the shared `appearance` prop.
  
  Slider dragging updates the blue fill without resizing the track or waking Glass edge sampling; preview zoom applies at most one intermediate value per frame. Formative error, warning, and success rings are slightly thicker without changing field geometry. Code Block collapse follows the shared spatial motion instead of jumping between heights.
  
  Hover Card panels stay above clipped previews and transformed containers, including in browsers without native popovers.
- 88475f9: Make a native scrollbar owner release idempotent.
  
  `acquireNativeScrollbarHiding()` now returns a release function that ignores repeated calls. Previously a duplicate unmount could decrement the shared reference count twice and drop the `ui-scrollbar-target` class while another `UiScrollbar` was still mounted.
- b562b3c: Add `UiSearchBox` to Vue and React: a controlled search field with an accessible clear button and optional filters in a labeled dropdown. Activate the query field or use the filter button to open it. Clearing the query preserves filter values, and Enter in the query retains native form submission. Search logic and filter state stay with the consumer.
  
  SearchBox, Select, Combobox, MultiSelect, and DatePicker now expand from their anchors and retract to them without leaving the document overlay layer. Reduced motion skips the animated movement.
- 62101f3: Switch from MIT to the Star And Thank Author License 2.0 (SATA). The license has no SPDX identifier, so package metadata records `SEE LICENSE IN LICENSE` and every tarball ships the repository `LICENSE` unchanged.

## 0.3.1

### Patch Changes

- 3971d18: Close anchored overlays when keyboard focus leaves them. Chromium keeps an open popover when focus walks out of the panel, and the fallback path had no dismissal at all, so Tab past the last item left Select listboxes and DropdownMenu panels open with `aria-expanded` still true. The shared runtime now listens for `focusout` on the document and dismisses when focus lands outside both the panel and its trigger, gated on a real element `relatedTarget` so pointer-driven dismissal is not counted twice.
  
  Release an open Select's overlay tracking when the React adapter unmounts. The runtime holds window `resize`/`scroll` and document `keydown`/`pointerdown` listeners keyed by the panel element; without a cleanup path the React adapter leaked them for the page lifetime, while the Vue adapter already closed on `onBeforeUnmount`.
  
  Restore Vue controlled choice inputs when the parent rejects an update. `UiCheckbox`, `UiSwitch` and the number-input branch bound `:checked`/`:value` directly, so a rejected `update:modelValue` left the native control flipped and, for `UiSwitch`, `aria-checked` out of sync with application state. The adapter now compares against the current prop after the parent's write lands and rolls back only genuinely rejected values.
  
  Give `UiScrollbar` one reference-counted owner for the document-level native hiding class, shared by both adapters. Vue previously removed `ui-scrollbar-target` on every unmount, breaking other mounted instances; React had its own private counter. The shared helper preserves a class that the page already carried.
- 3f188b8: Clamp anchored overlays to the nominal layout viewport instead of the
  document's expanded overflow. A panel that reaches the right or bottom edge no
  longer escapes the visible area on layouts whose viewport grows with the
  scrollable content.
- ca68501: Keep fallback overlay coordinates aligned after their presence entrance finishes. Containing-block correction now excludes the panel's own CSS scale and translate, including its transform origin and CSS zoom, instead of treating that intentional visual motion as an ancestor offset. Previously opening a scaled panel could permanently shift its resting position by several pixels, even when the trigger never moved.
  
  Preserve the existing native-popover path, viewport clamping, asynchronous geometry tracking and normal entrance motion. No adapter props or public exports change.
- e8bea14: Keep open anchored overlays aligned when content grows asynchronously or their trigger moves without a window scroll/resize event. Track geometry only while open, avoid position writes when geometry is unchanged, and cancel the animation frame when tracking stops or either element disconnects. Retain native/fallback positioning, CSS zoom compensation and controlled dismissal ownership.
  
  Associate Popover and DropdownMenu triggers with unique panel IDs through `aria-controls` in Vue and React. Generate IDs with each framework's SSR-stable `useId` and retain them through hydration, open/close cycles and rerenders. This does not add modal focus trapping or alter public props.
  
  Explicitly size the transparent native choice input to the full visual row. WebKit otherwise retains its intrinsic checkbox dimensions despite `inset: 0`, leaving the visible Vue Checkbox/Switch label outside the input's hit area. Preserve native focus policies and keyboard interaction.

## 0.3.0

### Minor Changes

- bf1b739: Add shared Checkbox, RadioGroup, Switch, Field, Popover and DropdownMenu contracts across Vue and React, including validation and readonly states. Field exposes explicit control bindings for accessible descriptions, messages and native required/disabled state.
  
  Require Vue 3.5 or later to match the SSR-stable useId API used by Field and choice controls.
  
  Introduce the framework-independent Overlay Runtime and reuse it for Select positioning and dismiss behavior. Ship the corresponding form/overlay tokens and consumer CSS, validate public exports from packed packages, and harden Glass context recovery and observer cleanup.
  
  Keep controlled overlay state authoritative when a parent rejects a dismiss request, and capture the mounted React panel for listener cleanup.
  
  Use native checkbox checked state for React Switch accessibility so uncontrolled form resets cannot leave stale aria-checked state.

### Patch Changes

- dd5f374: Correct fallback anchored-overlay coordinates when a translucent or filtered ancestor establishes the containing block for a fixed overlay. Preserve native Popover positioning and existing visual styles.
- 86416ac: Calculate anchored overlay placement with zoom-scaled rendered dimensions; keep Popover and DropdownMenu `aria-expanded` aligned with disabled visibility in Vue and React, and avoid focusing hidden menu items.
