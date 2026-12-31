# @neoverse-ui/vue

## 0.7.1

### Patch Changes

- a2b68e8: Give `UiTabs` with `variant="underline"` an open row instead of a raised track. The selected label takes the accent color and the moving underline reaches both ends of the divider without gaps.
- 6b421ff: Use `UiScrollbar` on documents and local containers, with vertical, horizontal or both rails. Pass a scrollable element as `target`, `null` while it mounts, or omit `target` for the document. Scrollable components now use the same overlay rails without reserving layout space.
  
  Preformatted terminal lines, prompts and recorded commands now use independent horizontal overlay scrollbars. The standalone Giscus themes leave comment field scrollbars to the browser.
  
  Breaking change: remove `.scrollbar-immersive` from your markup. Use `UiScrollbar` for a styled overlay or keep the browser default. Remove native-only overrides for `railInset`, `trackMargin`, `thumbMinLength`, `thumbBorderWidth` and `thumbHoverBorderWidth` from `cssVariables.components.scrollbar.immersive` and their corresponding CSS variables.
- 35ef13e: Increase default radii for continuous corners without changing control dimensions or round fallback sizes. Use the shared `radius` prop on buttons, form fields, navigation controls and content surfaces to choose square corners, a fixed size from `xs` through `2xl`, or circular `pill` ends. Update all four packages together.
- f7b872e: Keep keyboard focus on the next action or dialog when a previous `UiDialog` finishes closing. Escape now dismisses the active dialog even when dialogs are opened in quick succession.
- d974835: Keep the navigation marker attached to the moving selection background during Sidebar drags, route changes and table of contents updates. ControlSurface now moves both together when `navigationIndicator` is enabled, including between items of different widths. Navigation markers use the system highlight color in forced colors mode.
- 8da4e52: Prevent navigation controls and segmented controls from creating unexpected horizontal or cascaded vertical scrollbars. Contain touch hit-area pseudo-elements and bare slider track bleed within each component's own box, keep tab lists inside outer grid tracks while scrolling internally, keep breadcrumb boxes within their parent's inline-end edge, and bind vertical scrollbars only for vertical navigation lists and menus.
- 345f8c3: Render highlighted code for the selected Code Block variant with Vue's `variant` slot or React's `renderVariant` prop. Copying still uses the original source.
- 01bce48: Allow `UiTabs` to start without a selected panel by passing `null` as `modelValue` in Vue or `value` in React. Use `@reselect` or `onReselect` to return from a detail view when the reader activates the current tab again.
- 93f235d: Keep container scrollbars aligned when surrounding content reflows or the scrollable region has fractional dimensions, so dragging the content does not accidentally grab the scrollbar.
- Updated dependencies [a2b68e8]
- Updated dependencies [d618e73]
- Updated dependencies [6b421ff]
- Updated dependencies [35ef13e]
- Updated dependencies [35ef13e]
- Updated dependencies [35ef13e]
- Updated dependencies [4fd0006]
- Updated dependencies [c37e439]
- Updated dependencies [3ce102c]
- Updated dependencies [7b108b2]
- Updated dependencies [6b421ff]
- Updated dependencies [a2b68e8]
- Updated dependencies [345f8c3]
- Updated dependencies [f6c4b4e]
- Updated dependencies [d974835]
- Updated dependencies [8da4e52]
- Updated dependencies [a8b5738]
- Updated dependencies [4946d57]
- Updated dependencies [35ef13e]
- Updated dependencies [843461e]
- Updated dependencies [93f235d]
- Updated dependencies [35ef13e]
- Updated dependencies [843461e]
- Updated dependencies [ccd4eb5]
  - @neoverse-ui/tailwind@0.7.0
  - @neoverse-ui/overlay-runtime@0.7.0
  - @neoverse-ui/tokens@0.7.0
  - @neoverse-ui/motion@0.5.1

## 0.7.0

### Minor Changes

- ea68108: Bind `UiTooltipSurface` to one or more triggers with `useAnchoredTooltip` in Vue and React. Tooltips follow focus, scrolling and layout changes, fit the available space and point back to the trigger without consumer positioning code.
- 269521b: Tabs can fill a row, name external panels and keep touch targets within the track. Sidebar reveals the current item without scrolling the page. Date fields keep their label and description, terminal prompts support a busy state, and tables can borrow a card's surface.
  
  Reserve viewport insets for context menus and their submenus. Right-clicking another region hands off the menu without pulling focus back. Use `getOverlayPhase` and `waitForOverlayExit` before capturing a page. Image previews wait for image dimensions before leaving the thumbnail and cover background Glass edges until they close.
  
  Use `closeLabel` for a Dialog title action, `resetKey` for a fresh Toast timeout and `presentation="action-only"` for one compact Toast action.
- ea68108: Use `useDockSelection` to highlight the latest pending destination without letting a canceled navigation clear a newer selection. Set `UiDock`'s `widthMotionKey` to a locale or label revision to resize inline links together while the selection follows their widths. Reduced motion switches labels immediately.
- ea68108: Inline `scrollbarCriticalCss` in the server-rendered head to hide the native document rail before a client-only `UiScrollbar` mounts. The overlay now updates its thumb and visibility after navigation and document height changes without a route-specific `refreshKey`.
- fe7c2c5: Use `stretch` on SegmentedControl to fill a row with equal-width options and `wrapLabel` on NavigationItem to display long labels across lines. Navigation tracks can opt into a soft accent selection with `ui-navigation-selection-track--accent`. Hidden selection plates no longer extend the scroll range, and default size motion leaves Sidebar and wrapping rows to their own layout.
  
  ImagePreview returns focus to the thumbnail button when the browser does not focus it on pointer activation.
- ea68108: Keep leaving presence branches inert and restore interaction on reversal. Vue and React `UiPresence` now settle hidden or reduced-motion exits immediately, accept a `failsafeMs` deadline, and support `contentReveal` to fade marked foreground content without dimming its surface. `UiEmptyState` marks its icon, text and action automatically. Vue `presence()` also guards native transition branches and supports foreground-only motion.
- 7f49a66: Add `UiDistribution`, `UiProfileCard` and `UiDetailList` to Vue and React. Compare category counts as a ring or independent bars, compose profile status and actions without making the card clickable, and display rich values in rows or an inset grid. Use `ui-section-title` for an icon and heading at any level, and `ui-profile-avatar` to preview a profile tone outside the card.
- 269521b: File uploads can reject a whole batch before selection and display translated errors. Number inputs can preserve invalid drafts. Vue input fields now pick up change-only autofill, and terminal prompts expose their native editor.
  
  Segmented controls can pair icons with responsive labels and report the selected button. Tables can stack labeled cells in narrow containers, pagination can use previous and next actions without a total, and dialogs can share custom timing with their own backdrop.
- ea68108: Share keyboard focus rings across native controls, custom focus targets and actions, and use the `ui-focus-visible` Tailwind variant for additional decoration. Keep Disclosure feature queries compatible with PostCSS and offer an optional `@neoverse-ui/vue/vite` entry for Nuxt CSS sourcemap settings.
- 445aaaa: Choose `dots`, `bars`, `ripple`, or `orbit` with the new `UiSpinner` `variant` prop in Vue and React. The `orbit` style rotates the Neoverse split ring around a blue core. The default remains `ring`. All five styles keep the same size and status label and stay visible without animation under reduced motion.
  
  Set `color`, `labelColor`, and `duration` (milliseconds per cycle) to customize the indicator without replacing its styles.
  
  Keep the glyph and label centered while switching from full width back to inline sizing.
- 5732b79: Use `layout="stacked"` on `UiDock` for equal-width links with icons above their labels. The selection plate moves without an underline and keeps horizontal drag navigation. The default inline layout is unchanged.
- 9608c66: Add UiTimePicker for Vue and React with 24-hour text input, keyboard navigation and explicit confirmation. The hour and minute columns wrap independently and glide to each new target as the user clicks or scrolls.
- f5b8ebe: Use the host document scrollbar in recognized in-app browsers and mobile WebViews. Set `nativeOnly` on `UiScrollbar` for custom hosts that cannot be identified automatically.

### Patch Changes

- 0d58922: Keep `UiCarousel` aligned with the requested slide when fonts load or the carousel changes size during navigation. Touch and wheel input still take over immediately.
- 4891772: Restore soft outer shadows on Glass cards and surfaces and remove the extra gray tint on automatic panels. Glass panels now allow overflow by default. Set `contentOverflow="clip"` on Surface to crop content and the shadow. Floating Glass toolbars and side panels cast lighter shadows.
- 9ef3b67: Keep the inline Dock selection aligned when switching compact mode, and clip navigation labels to the available width without a separate fade or ellipsis. Animate terminal spacing and empty-state icon sizing, and let Grid and Stack opt into gap transitions with `data-density`. Respect reduced motion throughout.
- 435813a: Smooth loading icons, avatar changes, copy confirmation, validation messages, file lists and selection marks. Filtered results, calendar months and data table rows now move within the existing surface. Collapsing a sidebar shifts adjacent content in sync, and split panes ease into a reset or endpoint without slowing pointer dragging. Reduced motion keeps state changes immediate.
- 9de5716: Match dark Aurora Glass Tabs selection plates to SegmentedControl, Pagination, and Dock. Show panel content immediately without replaying entrance fades or animating the entire group. Keep keyboard destinations visible within the tab track.
- 0d28c82: Expose foreground reveal markers on navigation labels, the shared Dock underline and segmented options. Nested markers fade once, without dimming the selection plate or its glass surface.
- 21848d3: Use the same blinking caret as a text field in Combobox, MultiSelect, NumberInput, OTPInput and Command search. Code cells keep the caret centered as focus advances. Long queries and terminal commands keep the caret visible at the end.
  
  Password fields and terminal prompts now share the same blink while keeping native masking. Only mask dots enter the caret overlay.
  
  Email fields share the same blinking caret while retaining native email validation, autocomplete and mobile keyboard behavior.
  
  Native number fields use the same caret during numeric entry and stepping, including unfinished decimal values. Native constraints and keyboard controls are unchanged.
  
  Form fields and terminal prompts share the same caret movement when typing, deleting, clicking or navigating with the keyboard. Each edit redirects the current animation without waiting for it to finish. Scrolling and reduced motion place the caret immediately. Verification codes still advance one cell at a time.
- b6431f1: Use `ui-surface-floating` for soft shadows on Aurora Glass toolbars and side panels in both themes. Scroll fades and segmented controls no longer clip these shadows during startup. Glass panels, drawers, cards, docks, reading blocks, badges and selection plates no longer draw decorative outlines. Keyboard focus, validation and forced-color cues remain visible.
- 4232242: Reduce stutter when dragging sliders, moving segmented selections and tabs, or switching themes and languages. Keep the numeric slider readout in sync without rebuilding its text on every input.
- 0b44c2e: Hide `UiScrollbar` and cancel active drags while a dialog, modal drawer or image preview locks the document. The rail resumes at the current page position after the last lock closes or unmounts, without changing native scrollbar preferences or scrolling inside the overlay.
- 4891772: Restore outer shadows on Glass control surfaces, docks, avatars, carousels, input groups, search boxes, tabs, command panels and modal drawers. Tab lists and drawers retain their scrolling behavior. Terminal actions wrap inside narrow headers instead of extending past the panel.
- 2f52c6b: Restore keyboard focus rings on DropdownMenu and Popover triggers after pointer opening and keyboard navigation in browsers that do not focus buttons on click.
- 5a447b1: Keep the active navigation item, composite fields and their open menus in the requested material. Give sticky table headers the table's tint without letting scrolled rows show through. Remove duplicate highlights on Glass overlays and the image preview toolbar. When the shared renderer cannot draw a field, use one directional CSS rim per plate, including grouped inputs and individual code cells.
- 9793612: Mark `UiSegmentedControl` text option labels with `data-neoverse-size-motion-label` (`.ui-segmented-control__label`) so layout size motion keeps labels on one line without height jumps during locale or label width changes, while preserving narrow-container wrapping at rest.
- 435813a: Give tags a rounded fill and matching semantic text instead of a hard outline. Selection smoothly shifts the label and reveals a dot without moving nearby tags. Reduced motion switches states immediately. Keyboard focus and forced-color cues remain visible.
  
  Standalone tags lift, shrink and fade before firing the remove callback, even inside a staggered entrance. If a parent already handles the exit, set `data-neoverse-managed-exit` on the tag to keep immediate removal requests. SearchBox and MultiSelect fade their clear buttons without delaying value changes or focus restoration.
- 9ef3b67: Reveal translated control labels without temporary wrapping or ellipses. Descriptions keep their final line breaks while their containers resize, and tables keep their column layout during the transition.
- Updated dependencies [4232242]
- Updated dependencies [ea68108]
- Updated dependencies [7dea1b8]
- Updated dependencies [4891772]
- Updated dependencies [b5e6566]
- Updated dependencies [f867c07]
- Updated dependencies [9ef3b67]
- Updated dependencies [197e969]
- Updated dependencies [d39be0b]
- Updated dependencies [269521b]
- Updated dependencies [6895012]
- Updated dependencies [27e6879]
- Updated dependencies [435813a]
- Updated dependencies [7dea1b8]
- Updated dependencies [336a6d5]
- Updated dependencies [bd9acd8]
- Updated dependencies [9de5716]
- Updated dependencies [da3b96a]
- Updated dependencies [5a447b1]
- Updated dependencies [0d28c82]
- Updated dependencies [ea68108]
- Updated dependencies [ea68108]
- Updated dependencies [21848d3]
- Updated dependencies [435813a]
- Updated dependencies [ea68108]
- Updated dependencies [cac26e2]
- Updated dependencies [6add0ed]
- Updated dependencies [b7db5e8]
- Updated dependencies [663dcf6]
- Updated dependencies [b6431f1]
- Updated dependencies [d08bfe0]
- Updated dependencies [30a8f28]
- Updated dependencies [0d28c82]
- Updated dependencies [8b918e2]
- Updated dependencies [bd9acd8]
- Updated dependencies [41f6f5f]
- Updated dependencies [4232242]
- Updated dependencies [9ef3b67]
- Updated dependencies [0b44c2e]
- Updated dependencies [fe7c2c5]
- Updated dependencies [435813a]
- Updated dependencies [e24d3be]
- Updated dependencies [56ba72e]
- Updated dependencies [269521b]
- Updated dependencies [ea68108]
- Updated dependencies [4a0b4c8]
- Updated dependencies [435813a]
- Updated dependencies [7f49a66]
- Updated dependencies [3679ac4]
- Updated dependencies [269521b]
- Updated dependencies [4891772]
- Updated dependencies [4232242]
- Updated dependencies [5a447b1]
- Updated dependencies [336a6d5]
- Updated dependencies [9793612]
- Updated dependencies [ab89672]
- Updated dependencies [fb4bb98]
- Updated dependencies [ea68108]
- Updated dependencies [9ef3b67]
- Updated dependencies [d1dac8f]
- Updated dependencies [ea68108]
- Updated dependencies [435813a]
- Updated dependencies [2db14b8]
- Updated dependencies [445aaaa]
- Updated dependencies [d39be0b]
- Updated dependencies [5732b79]
- Updated dependencies [4232242]
- Updated dependencies [197e969]
- Updated dependencies [197e969]
- Updated dependencies [4891772]
- Updated dependencies [9608c66]
- Updated dependencies [9ef3b67]
- Updated dependencies [ea68108]
- Updated dependencies [a5b37e2]
- Updated dependencies [f5b8ebe]
  - @neoverse-ui/motion@0.5.0
  - @neoverse-ui/tailwind@0.6.0
  - @neoverse-ui/overlay-runtime@0.6.0
  - @neoverse-ui/tokens@0.6.0

## 0.6.1

### Patch Changes

- 907b034: Keep adjacent Combobox and MultiSelect options visually separate. Let dark Aurora Glass fields, including verification code cells, show backdrop color without losing text contrast on bright backgrounds.
  
  Animate tree branches on expansion and collapse, keep focus on the toggled tree item, and preserve selected rows under the pointer. Keep looping carousels on the requested slide when navigating between the last and first pages. Match the filled Slider portion to SegmentedControl selection across themes and materials.
- e3929a1: Restore animated disclosure expansion and collapse in Firefox. Dialogs, popovers, dropdowns and context menus now finish their exit motion in browsers that cannot keep a closing panel in the top layer. Reopening interrupts the exit, and reduced motion still skips the movement. Reveal panels from their trigger and back without stretching text or icons, and keep preview images and shared covers proportional when source and destination shapes differ.
- 962c23f: Add `shape="pill"` to `UiDock` for a capsule-shaped shell, navigation items, and moving selection. The default `shape="rounded"` keeps all three rounded rectangles. Use Sidebar for vertical navigation.
  A single ghost icon button with `surface="none"` in the trailing slot shares the Dock surface without a separate tray.
  
  Drag the selection with a mouse or touch in Dock, Sidebar, Tabs, and SegmentedControl. The selection follows the pointer and glides once to the nearest enabled destination or choice on release, without bounce. Dock and Sidebar activate their existing links without owning route state; Sidebar limits dragging to the current group and preserves scrolling from inactive rows. Reduced motion keeps direct dragging and skips the settling glide.
  `@neoverse-ui/motion` exports `attachControlSurfaceIndicator` and `ControlSurfaceIndicatorOptions` for the shared Dock/ControlSurface marker and selection geometry; `SelectionIndicatorOptions` and `SelectionPlateOptions` accept `draggable` (and `SelectionIndicatorOptions.optionSelector`). Tabs render dedicated tabpanels and Dock/Sidebar use native links for destinations.
- 3135fa6: Keep touch targets from overlapping adjacent options in Tabs, SegmentedControl, Dock, and Sidebar. Dragging now moves focus without showing a keyboard ring, and keyboard navigation restores visible focus.
  
  Keep pressed feedback visible during touch gestures, including underline Tabs and reduced-motion SegmentedControl. Tabs show only the moving highlight during a drag. SegmentedControl accepts releases inside the expanded touch target instead of snapping back at the button edge.
- Updated dependencies [2de63de]
- Updated dependencies [962c23f]
- Updated dependencies [7992078]
- Updated dependencies [c1167e4]
- Updated dependencies [907b034]
- Updated dependencies [e3929a1]
- Updated dependencies [962c23f]
- Updated dependencies [5c0922d]
- Updated dependencies [a7aa5c1]
- Updated dependencies [3135fa6]
- Updated dependencies [907b034]
- Updated dependencies [2de63de]
  - @neoverse-ui/motion@0.4.1
  - @neoverse-ui/overlay-runtime@0.5.1
  - @neoverse-ui/tailwind@0.5.1
  - @neoverse-ui/tokens@0.5.1

## 0.6.0

### Minor Changes

- eda9b25: Allow Image Preview to animate its live image between an optional thumbnail and the modal in both directions. Keep a theme-aware Glass toolbar without a second scrim, allow dismissal on empty canvas, and give reset zoom a return-arrow icon.
- eda9b25: Complete the CSS-first layout system and declarative motion layer for 0.6.0:
  
  - Extend `UiGrid`, `UiStack`, and `UiAppShell` with responsive alignment, distribution, wrapping, split gaps, auto-flow, container-query shell responsiveness, and opt-in sticky headers.
  - Add `UiGridItem`, resizable keyboard-accessible `UiSplitPane`, and CSS-first aspect-ratio, sticky, and viewport/container responsive visibility utilities.
  - Add SSR-safe `attachScrollReveal` and `applyMotionStagger` primitives in `@neoverse-ui/motion` along with Vue and React `UiReveal`, `UiStagger`, `UiCollapse`, `useScopedLayoutReflow`, `useSharedElementTransition`, and React `useLayoutWidthMotion`.
- eda9b25: Add `UiTree`, `UiCarousel`, and `UiFileUpload` with shared token contracts, three-material styles, SSR safety, keyboard accessibility, and Vue 3 / React 19 parity.
- eda9b25: Add CSS-first Grid, Stack, and Container primitives with shared responsive layout values for Vue and React.
  
  Grid and Stack can opt into named container queries instead of viewport breakpoints. Container can opt into establishing that query scope; existing layouts keep their viewport behavior.
- eda9b25: Add UiAppShell for Vue and React. It arranges caller-owned page regions across viewport breakpoints without remounting content or taking over navigation, scrolling, or motion.
- eda9b25: Add opt-in scoped reflow for retained layout items and responsive side-region placement for Vue and React AppShell. Existing breakpoints remain CSS-first without default motion.

### Patch Changes

- eda9b25: Resolve automatically detected iOS prompt segments to the Apple logo instead of the phone glyph.
- eda9b25: Choose a year, then a month and day inside one DatePicker dialog. The grids use a local depth transition that follows the selected cell without moving the panel. Selected dates now use a soft accent, and the text fades before the panel collapses. Dates commit as soon as they are chosen. The default range spans 1970 through next year.
- eda9b25: Restore focus after Escape without adding a keyboard ring to pointer-opened controls, while retaining visible keyboard navigation. Refresh Glass edges when a scroll moves an ancestor clip without moving the surface.
- eda9b25: Restore smooth caret gliding in `UiTerminalPrompt` when typing and deleting text, while keeping horizontal scroll jumps and reduced motion immediate.
- eda9b25: Clear stale keyboard focus rings after primary pointer presses across shared controls, including image preview controls, the restored trigger, the split pane divider and its grip highlight, the scroll area surface ring, and the terminal transcript. Preserve native focus, keyboard navigation, and text-entry feedback.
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
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
- Updated dependencies [eda9b25]
  - @neoverse-ui/overlay-runtime@0.5.0
  - @neoverse-ui/tailwind@0.5.0
  - @neoverse-ui/tokens@0.5.0
  - @neoverse-ui/motion@0.4.0

## 0.5.0

### Minor Changes

- 776e1c9: Centre Avatar initials on a 1:1 line box so the fallback no longer reads high in its plate, and add a `placeholder="icon"` default avatar. The icon variant paints a neutral person glyph in a quieter ink and accepts a consumer icon slot or prop, while the existing initials fallback stays the default.
- d0a253b: Add a `stacked` appearance to `UiCodeBlock` in Vue and React. With multiple language variants, the tabs move into their own underline strip above a second row carrying the title and copy control; `inline` remains the default single-row header. The active marker (the underline in `stacked`, the background plate in `inline`) moves between tabs with the shared spatial motion instead of switching instantly. Reduced motion keeps a static marker. The appearance is inert for a single language, and tab semantics, keyboard navigation, and copying are unchanged.
- 828387e: Add `success`, `warning`, and `accent` button variants. Make Button and IconButton more compact without reducing label sizes or coarse-pointer targets. Use a translucent navy selection plate and a higher-contrast indicator for dark navigation.
- 4b5b4cd: Apply Solid material to shared controls, navigation, overlays, status displays, terminal chrome, scrollbars, and Prose. Automatic surfaces follow their nearest material scope, including when an open overlay is portaled. Explicit presets keep their existing paint. The default Glass tiers and optical parameters are unchanged.
- 62efaaa: Add a cursor-anchored context menu primitive.
  
  `@neoverse-ui/overlay-runtime` now accepts a `point` anchor alongside the existing element trigger. A point is a zero-size rect, so a panel opened at the cursor reuses the same viewport flip, clamping and CSS-zoom compensation as an anchored overlay. `trigger` is optional, `focusReturn` names where focus goes when a point-anchored overlay closes, and an all-zero layout box is skipped by the fallback containing-block correction instead of doubling the offset.
  
  `@neoverse-ui/vue` and `@neoverse-ui/react` add `UiContextMenu`. Entries are `item`, `separator` or `heading`; items carry `tone`, `disabled`, `shortcut`, `children`, and optional `checked`/`group`/`selection` for radio and checkbox rows. An item with `children` opens a submenu in its own manual popover, flush with the panel edge and aligned to the row that opened it, the way a native submenu behaves; it carries the same glass material, flips to the inline start when the viewport has no room, and follows the panel while it moves. Because a nested popover would otherwise light-dismiss the parent, the context menu itself opens as a manual popover and the runtime's new `manual` and `containedElements` options let it own outside dismissal while treating the submenu as inside. `aria-haspopup="menu"`, `aria-expanded` and `aria-controls` track the submenu, ArrowRight enters while ArrowLeft returns, and both surfaces vanish together. The panel reuses the shared glass material and the presence engine, and exposes `role="menu"` with `menuitem`/`menuitemradio`/`menuitemcheckbox` rows, ArrowUp/ArrowDown wrapping, Home/End, Escape, outside dismissal and focus restoration. The panel grows from the edge it rests against, so a menu that flips above its pointer does not slide in from the wrong side.
  
  Fallback submenus use viewport layout bounds rather than the parent's containing-block-relative CSS coordinates, keeping the parent row clickable in Firefox and WebKit without the Popover API. React also moves the menu panel to `document.body` after hydration to escape clipped consumer surfaces while retaining SSR markup.
  
  `@neoverse-ui/react` now also declares `react-dom` as a peer alongside `react`, because the context menu portals its panel and submenu into the document body. Install `react-dom` at the same major as `react` if the consumer does not provide it already.
  
  `@neoverse-ui/tokens` adds the `context-menu` component namespace for the check column, shortcut column, heading and separator colours; every value aliases an existing role. The Design Lab ships a cursor specimen and browser checks cover pointer opening, keyboard navigation, selection, focus restoration, viewport clamping and the untouched native menu outside a registered zone.
- 828387e: Add the shared `danger` button variant for destructive actions. Filled buttons use the theme's red status colors instead of the blue `primary` palette.
- 7968997: Add a reusable, accessible empty-state composition with localized content, consumer-owned icon and action slots, and shared tokenized geometry in Vue and React.
  
  Choose `default` for a centered standard Aurora Glass card, `outlined` for a dashed panel, `compact` for a start-aligned list row, or `subtle` for a callout on the shared subtle Surface. All variants preserve the same accessible title, description, and optional icon and action.
  
  Centered variants use a neutral outline around the optional icon tile so it remains visible on light and glass surfaces.
- d0a253b: Add the full component expansion: `UiSlider`, `UiNumberInput`, `UiProgress`, `UiSpinner`, `UiDivider`, `UiInputGroup`, `UiOTPInput`, `UiTag`, `UiProse`, `UiCodeBlock`, `UiTableOfContents`, `UiHoverCard`, `UiImagePreview`, `UiCombobox`, `UiMultiSelect`, `UiCommand`, `UiSidebar`, `UiScrollArea`, `UiDataTable`, and `UiDatePicker`, with shared token defaults, Tailwind selectors, Vue/React adapters, Design Lab specimens, and unit coverage. The new components reuse the existing form-control, prose, table, material, motion, and overlay contracts.
- 0ac431a: Add the shared layout width motion for boxes whose content changes size.
  
  `@neoverse-ui/motion` now exports `captureLayoutWidths` and `animateLayoutWidths`. The pair samples every rendered box before a layout-changing update, resolves all natural endpoints before the first animation starts, and animates the changed widths on the `spatial` role with a `width` keyframe pair, so an interrupted run continues from the frame it reached and releases its fill when it ends. Hidden boxes, unchanged widths, reduced motion, and missing duration tokens resolve to no animation.
  
  `@neoverse-ui/vue` now exports `useLayoutWidthMotion`. It wires the two update phases (sample and cancel in the pre-flush, animate in the post-flush) and ends a running motion on viewport resize, a reduced-motion change, or unmount. Nothing plays on first render or hydration.
  
  Growing boxes now keep their replacement copy on one line while the width catches up: `white-space: nowrap` and `overflow: clip` are applied inline for the run and restored on finish or cancellation. Without it, longer labels wrapped inside the still-narrow box, changing its height and shifting the surrounding layout mid-animation — the visible hitch on a narrow-to-wide language switch. Shrinking boxes are unaffected.
  
  This moves the language-switch width reconciliation out of consumer code: the navigation shell no longer measures brand, navigation, and preference widths itself. The Design Lab exercises the same composable in its Transitions specimen and binds it to its own toolbar controls; browser checks cover both switch directions, unchanged line counts and container heights, restored inline styles, and one shared duration per resized group.
- b562b3c: Use the panel's own document for anchored positioning and tracking, and resolve calculated CSS gaps. Presence follows the applied exit animation instead of a fixed timeout.
  
  DatePicker uses the locale's first weekday by default; `firstDayOfWeek` accepts Sunday (`0`) through Saturday (`6`). Pagination and DataTable support complete page labels, and DataTable supports custom row selection labels. Combobox and Command accept optional matching predicates while preserving their default search behavior.
- f3701f8: Complete three-material component integration across Solid, Frosted, and Aurora Glass and reorganize package source layouts by domain responsibility.
  
  ### Tailwind (`@neoverse-ui/tailwind`)
  
  - Separated shared material surface recipes (`src/materials/{scope,solid,frosted}.css`) from domain-grouped component stylesheets (`src/components/{controls,forms,surfaces,navigation,overlays,feedback,display,terminal,prose}/`) and split `form-control.css` into `field.css`, `text-input.css`, `select.css`, and `choice.css` while preserving CSS layer order and compiled outputs.
  - Completed Solid and Frosted adaptations across controls, forms, surfaces, navigation, overlays, feedback, display, terminal, and Prose: fixed disabled filled button contrast (`primary`, `danger`, `success`, `warning`, `accent`), disabled/readonly form and choice states, explicit `surface="frosted"` support on `UiSegmentedControl`, `UiControlSurface`, `UiDock`, and `UiTerminalSurface`, tooltip pointer geometry and Frosted borderless joins, `UiBadge`/`UiNotice` non-`@supports` fallbacks, `UiAvatar` gradient clearing, Prose/table striping, timeline/step-flow/tabs/menu dividers, and `forced-colors: active` parity.
  
  ### Tokens (`@neoverse-ui/tokens`)
  
  - Organized internal source files into `foundation/`, `semantic/`, `materials/`, `themes/`, `components/<domain>/`, and `tests/` without changing public exports or generated `@neoverse-ui/tokens/css` variable order.
  
  ### Vue (`@neoverse-ui/vue`) & React (`@neoverse-ui/react`)
  
  - Hoisted `data-neoverse-material` onto `UiInput` outer `.ui-input-shell` and `.ui-input-number` wrappers in both adapters, matching `UiTextarea`, `UiSelect`, `UiCheckbox`, and `UiSwitch`.
  - Fixed `UiDialog` portal material-scope bridging in Vue (`watchPostEffect`) and React (`useLayoutEffect`) so opening frames and exit animations stay synchronized without flashing; moved React context-menu submenu scope bridging to `useLayoutEffect`.
  - Aligned package public exports: `@neoverse-ui/react` now re-exports `getSurfaceClass` and `isGlassSurface`; `@neoverse-ui/vue` now exports `AvatarPlaceholder` and `TabsVariant` types.
- 55ddc92: Add a `suffix` slot to `UiNavigationItem` for secondary label text that shares the primary text baseline, and forward the `decoration` slot instead of discarding it while still rendering the built-in selection indicator.
- 18674f0: Navigation placement no longer changes the indicator identity. The start rail now
  aliases `--neoverse-navigation-item-indicator-color` through
  `--neoverse-navigation-item-start-indicator-color`, so a bottom bar and a start
  rail resolve to the same colour instead of drifting between the primary and
  secondary accents.
  
  The selected navigation plate samples the page behind it. The new
  `--neoverse-navigation-item-filter` (exposed as
  `cssVariables.components.navigationItem.filter`) applies the Light Aurora Glass
  blur to the persistent selection plate, so an active item reads as a frosted
  surface over an optical or photographic backdrop instead of a flat tint.
  Reduced transparency falls back to the opaque Light tint and disables the blur.
  
  Navigation icons now follow the item size. The new
  `--neoverse-navigation-item-icon-size-sm/md/lg` tokens (exposed as
  `cssVariables.components.navigationItem.iconSizes`) keep compact and large
  items optically consistent with their box, so a large compact item no longer
  keeps the medium glyph.
  
  Choice controls now answer press with one continuous state flow. The active
  fill eases in from the centre at lower opacity while the checkbox check draws
  itself and the switch thumb travels on the shared state curve. The rejected
  press-shadow swap, plate compression and spring overshoot are gone. Reduced
  motion keeps the instant state change.
  
  Modal dialogs re-assert unlayered viewport positioning so they stay centred
  even when the page is scrolled. Disclosure press deepens its existing inset
  field instead of replacing its shadow with the press-shadow effect.
  
  `UiTextarea` now forwards `class` and `style` to `ui-textarea-shell` instead of
  the inner textarea, matching the visual box that owns the bloom, resize handle
  and Glass edge. A consumer `max-w-*` or width style therefore keeps the handle
  and shadow attached to the visible field; previously the shell stayed at the
  container width and the resize dots could sit far outside the textarea. Vue and
  React adapters behave the same.
- d0a253b: Add `attachSelectionPlate` to Motion and apply it to `UiSidebar` and `UiTableOfContents` in Vue and React. One selected background now moves between active entries with the shared spatial motion instead of repainting each item. Selections marked with `data-neoverse-selection-group` reset at the destination when they cross a group boundary instead of travelling over group headers. `UiSidebar` exposes `navigationIndicator` (default true). Reduced motion and forced colors keep the static selected state.
- 828387e: Animate dialogs, popovers, dropdown menus, context menus, submenus, and Select panels from their visual source and back. Vue and React Dialog accept a `motionSource` element when the focused opener is not the intended source. Reduced motion skips the shared-element transform.
  
  Apply Dialog's translucent fill above the scrim without changing the elevated glass blur or dimming the foreground panel.
  
  Slide an open context menu to the next right-click location without replaying its enter and exit animations.
  
  Keep submenu opener hover feedback consistent with other menu rows by painting one highlight while expanded.
  
  Restore a continuous, directional glass rim on native and fallback overlay panels without painting a duplicate edge in the shared canvas.
  
  Deepen the Dialog-only scrim in both themes without changing the translucent panel fill.
- d0a253b: Polish the current item in Table of Contents, Tag styling, and disabled control feedback. Progress and Slider share a lighter track palette and an Aurora Glass treatment. Slider adds drag feedback and supports continuous values, a native input ID, and accessible value text. Code Block aligns its header, presents language variants as keyboard-operable tabs, and confirms copying with a success field and animated check.
  
  Applications can supply their own Code Block language icons through the Vue `language-icon` slot or the React `renderLanguageIcon` prop.
  
  Labeled dividers keep their captions clear of the rule and retain the selected line pattern in either orientation.
  
  Table of Contents adds a refined rail outline and optional bulleted and numbered outlines through the shared `appearance` prop.
  
  Slider dragging updates the blue fill without resizing the track or waking Glass edge sampling; preview zoom applies at most one intermediate value per frame. Formative error, warning, and success rings are slightly thicker without changing field geometry. Code Block collapse follows the shared spatial motion instead of jumping between heights.
  
  Hover Card panels stay above clipped previews and transformed containers, including in browsers without native popovers.
- 7968997: Add controlled native modal dialogs and transient glass notifications with matching Vue and React contracts.
- fb4bd9a: Add accessible tab panels, resilient avatars with a default rounded-square shape and an optional circle, and controlled pagination for shared member and activity views, with matching Vue and React contracts and shared material tokens.
- b562b3c: Add `UiSearchBox` to Vue and React: a controlled search field with an accessible clear button and optional filters in a labeled dropdown. Activate the query field or use the filter button to open it. Clearing the query preserves filter values, and Enter in the query retains native form submission. Search logic and filter state stay with the consumer.
  
  SearchBox, Select, Combobox, MultiSelect, and DatePicker now expand from their anchors and retract to them without leaving the document overlay layer. Reduced motion skips the animated movement.
- ad7335a: Update `UiSegmentedControl` in Vue and React with pill and rounded shapes, and text, icon, and language variants. The selection plate previews the pressed option, follows a horizontal drag, and settles on the nearest enabled option on release without committing canceled input. Preserve Aurora Glass tier blur, the shared outer edge, and the aurora selection palette. Remove the loading state and decouple segmented control geometry and selection tokens from `ControlSurface`, `Tabs`, `Pagination`, and `NavigationItem`.
- 7ce11cd: `UiTerminalPrompt` and `UiInput` now draw their own caret instead of relying on the browser blink. The bar is a rounded pill in the theme accent that breathes on a one second cycle from shared caret tokens, holds solid while text is being edited, and glides from its previous position to the new one with a duration that grows with the distance travelled up to the glide token. The bar keeps its width for the whole travel, so a Home/End jump moves a thin caret instead of painting a solid slab across the text it passes. Only opacity animates for the blink, so it also runs under reduced motion; the glide is real motion and stops when reduced motion is requested.
  
  The overlay only takes over for a collapsed caret inside an editable control. Selection, IME composition, masked, email and number inputs, and forced colors keep the native caret. Readonly and disabled text controls remain focusable and selectable where the platform allows it, but they no longer paint an insertion caret at all, so a pointer activation cannot leave a blinking bar in a field that cannot be edited.
  
  `UiInput` renders its native input inside a new `ui-input-shell` wrapper so the caret layer can share the control's padding and scroll offset; `class` and `style` still land on the input itself. `UiTextarea` keeps the native caret, because a multi-line caret needs two-axis mirroring.
  
  `@neoverse-ui/tokens` adds the caret cadence, glide cap and symmetric easing, and points `--neoverse-terminal-cursor` at the theme accent in both themes instead of a mint role. `@neoverse-ui/tailwind` publishes the caret primitives, so hosts that import the component stylesheet get the new caret without extra wiring.
- 828387e: Add `UiDrawer` to Vue and React with controlled state, left and right placement, and optional inline presentation. Modal drawers share Dialog's document layer so they cover ordinary page overlays without hiding higher-layer extension controls.
- 7e1f4d1: Share material presets between the Vue and React adapters. Button, Card, and ControlSurface select their default surface from `data-neoverse-material`, with Aurora Glass as the fallback. Explicit presets remain independent of the material scope. Both optional Glass edge backends leave Solid surfaces to CSS.
- deaa898: Add keyed layout-handoff reconciliation (`captureLayoutHandoff` / `reconcileLayoutHandoff`, `data-neoverse-layout-handoff`) to `@neoverse-ui/motion` for smooth skeleton-to-content transitions, and add typography-matched `1lh` line-box skeleton styles (`.ui-skeleton-line`, `.ui-skeleton-lines`) plus the `lines` prop on Vue and React `UiSkeleton`.
- 7ff8fb8: Add an independent Solid palette and surface recipes for Button, Card, ControlSurface, SegmentedControl, Input, Select, Dialog, Dock, and Table. Both adapters resolve automatic surfaces in the nearest material scope, while explicit surface presets and existing Aurora Glass optics are unchanged. Portaled Dialogs retain their source material without moving the modal out of its document layer.
- 7e1f4d1: Add `underline` and `pill` variants to `UiTabs` in Vue and React. The default geometry is `standard`. All variants use the nearest material scope without changing keyboard navigation or selection.
- 4ce83d2: Add the `card` appearance to `UiTabs` in Vue and React: a borderless track with rounded top corners and a rounded-top selection flush on its squared bottom edge. The `underline` track has rounded corners and no border or full-width rule. All appearances follow the nearest material scope.
- d0a253b: Align terminal chrome with a decorative macOS titlebar and shared expand/restore control, add prompt presets, and prioritize system icons.
- 776e1c9: Add terminal titlebar presets (`default`, `auto`, `macos`, `windows`, `linux`) with interactive window action events and built-in operating-system, shell, browser and runtime icon recognition for prompt and echo segments.
- 62101f3: Adopt role-based automatic surfaces and three material scopes. Frosted is an experimental foundation preview, without Aurora Glass edge rendering. Upgrade Tokens, Tailwind and the adapters together; upgrade Glass Runtime when using optional edges and Overlay Runtime when using portaled components.
  
  Breaking changes for the pre-1.0 release: import `Material` instead of `MaterialMode` and `SurfaceRole` instead of `MaterialSurfaceRole`. Replace `surfaceClasses` and `materialSurfacePresets` with `getSurfaceClass(selection, role)`. Automatic markup no longer includes `material-auto`, Solid recipe classes, or explicit Glass tier classes. Explicit `glass-*` selections and `surface="none"` keep their meaning.
  
  Minor bumps follow the independent package versions: Vue and React advance from 0.4.x to 0.5.0; other changed packages advance from their own current versions.
- 776e1c9: Add compact, action, and multiline notification presentations to Toast. All three use the same Aurora Glass surface and semantic icons. An action slot or prop selects the inline action layout by default. Persistent notifications keep their dismiss button, while timed compact and action toasts omit it.
  
  Use the shared warning fill and contrasting glyph color for the warning icon.
- 828387e: Unify overlay panel surface optics, typography, menu hover feedback, modal scrim/layering, focus modality, and expanded placements and scenarios across Popover, DropdownMenu, ContextMenu (including submenus), Select popovers, and Dialog.
  
  - Standardize all floating panels (`.ui-overlay-panel`) and submenus on `material-glass-elevated` with unified `14px` body-sm typography, compact menu padding, and unobstructed `1.25px` directional Aurora Glass rim highlights while removing outer/inset legacy shadows and dark borders that covered the glass edge.
  - Route all clickable menu/option rows through the shared `control-feedback` `--neoverse-quiet-control-feedback` wash with consistent foreground contrast, and align interactive overlay buttons onto `<UiButton>`.
  - Upgrade `UiDialog` to share `.ui-overlay-panel`, `material-glass-elevated`, and `.nv-presence` enter/exit discrete transitions at `--neoverse-layout-layer-modal` (`show()` + `.ui-dialog__backdrop` dimmed scrim + scoped Tab trapping) so higher-layer browser extensions stay unobstructed above the modal, and expose `size` (`sm | md | lg`) and `role` (`dialog | alertdialog`).
  - Add shared pointer/keyboard focus modality tracking (`focusElement`) and single-Tab exit (`tabindex="-1"` on menu/listbox items) across `overlay-runtime`, `UiDropdownMenu`, `UiContextMenu`, `UiSelect`, `UiPopover`, and `UiDialog`, suppressing pointer-initiated visual focus rings until keyboard navigation begins.
  - Expand `OverlayPlacement` (`auto`, `bottom-start`, `bottom`, `bottom-end`, `top-start`, `top`, `top-end`, `left-start`, `left-end`, `right-start`, and `right-end`) and add `triggerSize`, `checked`, and `shortcut` support on `UiPopover` / `UiDropdownMenu`.

### Patch Changes

- d2e476a: Size navigation indicators relative to the edge they mark, with a shorter bottom bar and a longer start rail. Shared Dock and ControlSurface indicators adopt the destination size while retaining their compositor-only travel.
- 8622497: Animate the open Combobox as its matches change. The listbox resizes smoothly, retained options move to their new positions, and new options fade in place. Reduced motion keeps updates immediate.
- 476a0c8: Animate the command palette and its scrim on open and close. Add press feedback to command options and the close button, and preserve native focus restoration and reduced-motion behavior.
- 9f708a1: Use the standard Aurora Glass surface for Toast. Short messages fit their content, longer messages wrap within the available width, and the compact dismiss button keeps a larger touch target.
- 9cb1bcc: Return a SegmentedControl's roving tab stop to its checked option when focus leaves the group.
  
  An externally controlled value change while focus was elsewhere left `tabindex="0"` on the previously focused option, so Tab entered the radiogroup on an unchecked segment. Clearing the focus candidate on `focusout` keeps the tab stop on the checked option without changing in-group arrow-key behavior.
- ceb60de: Keep Table of Contents selection tied to the reading position during native anchor scrolling so it does not jump ahead and back.
  
  Table of Contents uses the same navigation items and moving selection as Sidebar. Minimal, bulleted, and numbered outlines retain their indentation, native anchors, and scroll tracking.
- deaa898: Let controls declare their own size motion. Every compact control root now emits `data-neoverse-size-motion` and its compact label emits `data-neoverse-size-motion-label`, so an observing app can animate size changes from the shared marker instead of enumerating component class names. This covers Button, IconButton, Action, Badge, StatusIndicator, Avatar, Disclosure, Select, Field, Checkbox, RadioGroup, Switch, Input, Textarea, NumberInput, OTPInput, Combobox, DatePicker, Tabs, SegmentedControl, NavigationItem, ControlSurface and Dock, plus DataTable sort buttons. The Design Lab shell now watches the marker and keeps its Explorer-row exclusions.
- 828387e: Make the shared Dock indicator travel as one bar: commit the destination size before the flight and move with translate only, so switching destinations no longer stretches the bar mid-path.
- 828387e: Make the Input and Textarea caret stretch toward its next position horizontally or across rows, then settle back to its original shape. Rapid movement resumes from the painted caret, while text changes, scrolling, and reduced motion keep placement immediate.
- 9c4ded9: Extend layout size motion (`data-neoverse-size-motion` and `data-neoverse-size-motion-label`) beyond compact controls to `UiCard`, visible `UiSurface` containers (`surface !== 'none'`), `UiStatCard`, `UiEmptyState`, `UiNotice`, `UiTag`, `UiTable`, `UiDataTable`, `UiTimeline`, `UiProgress`, `UiSpinner`, `UiDivider`, `UiInputGroup`, `UiSearchBox`, `UiBreadcrumb`, `UiStepFlow`, `UiTableOfContents`, `UiTooltipSurface`, and inline trigger buttons (`UiPopover`, `UiDropdownMenu`, `UiHoverCard`), while keeping layout-only `surface="none"` surfaces and scoped owners like `UiTerminalSurface` opted out. Scope `attachLayoutSizeMotion` single-line label locks to each label's nearest owning target (`label.closest(targets) === element`) so resizing an outer card or surface never clips descendant control labels.
- c68ccfc: Keep pointer editing free of keyboard focus rings across inputs, InputGroup, OTP, MultiSelect, and choice controls. Paint InputGroup as one field surface and smooth the rounded edges of choice controls. Mount Select, Combobox, MultiSelect, and DatePicker panels in the document overlay layer with the invocation material, modal-aware stacking, and in-place fades that never scale their contents. Animate new MultiSelect tags.
- af7396b: Give primary buttons a translucent blue plate and align the glass rim to the button silhouette. Replace pointer-positioned glow with a deeper hover tint on press, without changing the shadow or blur. Preserve focus, touch targets, and native activation in both frameworks.
  
  Use the same quiet hover and press tints for navigation, segmented options, tabs, pagination, breadcrumbs, menu actions, and number steppers. Keep persistent selection separate from temporary feedback.
  
  Keep quiet button feedback visible without a glass plate, and optically align the loading spinner next to the button label.
- a4561d5: Keep Aurora Glass rims, tints, and hover or press feedback aligned with the control outline, including magnified controls. Preserve each tier's blur, keyboard focus rings, and expanded touch targets.
- d0a253b: Keep `UiHoverCard` in the document overlay layer so floating toolbars, media players, toasts, and modal surfaces at a higher layer stay above it; the portal still escapes clipped and transformed triggers.
- 476a0c8: Animate opening, closing, and zooming in the image preview. Add press feedback to the preview controls, keep drag and pinch gestures direct, and honor reduced motion.
- d0a253b: Reduce layout motion observer callbacks and disclosure measurements while preserving interruption and natural sizing.
- 4ce83d2: Keep MultiSelect tag changes in motion without layout jumps: new tags fade in, removed tags fade in their original slot, and the retained tags and input glide to their new positions while the field height follows a changed wrap. Reduced motion places every change immediately.
- 776e1c9: Keep the shared navigation indicator on its active item when a preview magnifies the surface with an ancestor `scale` transform. Indicator geometry now divides out both CSS `zoom` and rendered `scale`, so the bar no longer doubles its offset and clips out of the group after a selection.
- 8b5fb19: Fix native Node.js ESM imports for Glass Runtime, Motion, Overlay Runtime, and React, including React server rendering. The packages now emit explicit relative JavaScript paths. Vue publishes bundled declarations so consumers can resolve its component types with TypeScript's Node16 and NodeNext module resolution without skipping library checks. Public import and stylesheet paths are unchanged.
- deaa898: Keep the keyboard focus ring off a number field that was activated or stepped by pointer, and restore it for Tab navigation.
- 4fab4d9: Release keyboard focus when a manual anchored overlay closes. Firefox leaves focus inside a hidden
  `popover="manual"` panel, so a dismissed context menu kept a menu row focused off-screen; the runtime
  now returns focus to the configured owner, then the trigger, then the element that held focus before
  the panel opened, and blurs the closed row when none of them applies. `AnchoredOverlayOptions` gains
  `previousFocus`, and both adapters supply it.
- 828387e: Smooth pagination layout changes in Vue and React: retained controls slide to their new positions, new page numbers and ellipses fade in, and wrapped rows expand or collapse without a height jump. Reduced-motion preferences keep layout updates immediate.
- 4ce83d2: Redesign ScrollArea with one clipped surface that follows the active material, a full-width fixed header, and inset native scrollbars. The height limit covers both the header and content, and overflow cues stay at the edges of the scrolling content.
  
  Glass and Frosted soften every edge that has more content with progressive blur and fade, including the bottom and horizontal edges. The fixed header has no hard divider in those materials. Solid, reduced transparency, and forced colors retain a crisp divider and the original overflow cues.
  
  All four fades use the same depth measured from the content edge, independently of native scrollbar placement. The scroll region uses its visible header as its default accessible name, or “Scroll area” when no header is provided. Set `ariaLabel` for a custom or localized name.
- 3e880a0: Keep Select focus on its trigger after a committed option, even inside a Dialog or Drawer where closing the popover otherwise moves focus to the dialog. Clamp a long Breadcrumb trail to its container so the hover plate's negative margins cannot create horizontal overflow.
- fb4bd9a: Add shared spatial selection motion for Tabs and Pagination. Respect reduced-motion preferences and retain accessible active semantics.
- 996163e: Attach shared `auto` field and overlay surface recipes to `UiOTPInput`, `UiNumberInput`, `UiCombobox`, `UiDatePicker`, `UiMultiSelect`, and `UiCommand` in both Vue and React, and keep Solid and Frosted hover/focus washes consistent across fields, input groups, hoverable tables, tags, table of contents, sidebars, data-table pagers, code blocks, command palettes, and image-preview controls without falling back to transparent or Glass hover tints.
- 62101f3: Switch from MIT to the Star And Thank Author License 2.0 (SATA). The license has no SPDX identifier, so package metadata records `SEE LICENSE IN LICENSE` and every tarball ships the repository `LICENSE` unchanged.
- deaa898: Move the Dock selection background and indicator together in Vue and React, keeping a single soft edge on the background. Strengthen selected hover feedback in SegmentedControl, Tabs, Pagination, NavigationItem, Sidebar, and Dock without changing the resting fills or blur. With reduced motion, the Dock background and indicator settle immediately on the selected item.
  
  Custom navigation tracks that use the shared selection plate also show hover and press feedback on the selected destination.
- d0a253b: Animate terminal expansion and restoration with shared spatial layout motion and root-attribute-only observation.
- ad7335a: Fix mirrored text-box carets and extend the shared breathing and gliding caret to all text-selectable form controls (`UiInput`, `UiTextarea` and `UiTerminalPrompt`). The caret overlay now paints above the input's Aurora Glass layer instead of being blurred behind it, aligns vertically across ASCII and CJK glyphs, tracks `selectionchange` and resizes immediately on `keydown`/hold instead of waiting for `keyup`, suppresses Chromium's transient index-0 flash on pointer focus, and glides continuously from its live visual pixel on rapid left/right steps, reversals and two-axis textarea line hops.
- ed1dc11: Render a unified circular Aurora Glass / Solid auto-adaptive dismiss button with an SVG close icon straddling the upper-right corner of all `UiToast` presentations (`compact`, `action`, and `notification`), keeping the toast surface and dismiss badge as sibling material planes for live backdrop refraction and clean WebGL corner occlusion across Vue and React; reuse the shared `.neoverse-prose a` link style for unstyled Toast action links/buttons, trim leftover right-column clearance in `toast.css`, and reset light-only status text and label foreground tokens in dark theme so system-dark mode keeps Toast indicators and actions legible.
- b562b3c: Render tooltip labels immediately without an implicit blur entrance. Keep the tooltip backdrop and pointer treatment intact; compose optional label motion explicitly.
- a8570da: Add the `violet` primitive color scale (`--neoverse-color-violet-50` through `950`), expand border style tokens (`dashed`, `dotted`, `double`, `none`), add shared GFM alert/callout styles (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), fix double-bordered code block figures, elevate table floating depth with unclipped shadow clearance, add reusable `.ui-surface-well` recessed surface styles with strong contrast across Glass/Solid/Frosted, add `--neoverse-scrollbar-immersive-track-margin` rounded-corner track clearance and restore `.scrollbar-immersive` across prose/code-block/terminal scroll regions, align Dark Aurora Glass diagonal catch reach and brightness with Light mode's restrained optical contract across controls and cards, add WAAPI track & motion-token resolution helpers (`animateMotionTrack`, `resolveMotionDuration`, `resolveMotionEasing`, `resolveMotionDistance`, `sampleCubicBezier`) in `@neoverse-ui/motion`, preserve region shadows across View Transitions, add reusable `--neoverse-motion-shape-transition` tokens for smooth control shape changes, add lively choice animations (`pathLength="1"` progressive checkmark draw-in), and prevent ellipsis flashing during layout width/size animations.
- Updated dependencies [d2e476a]
- Updated dependencies [deaa898]
- Updated dependencies [fb4bd9a]
- Updated dependencies [8622497]
- Updated dependencies [776e1c9]
- Updated dependencies [ad7335a]
- Updated dependencies [ad7335a]
- Updated dependencies [18674f0]
- Updated dependencies [4ce83d2]
- Updated dependencies [ad7335a]
- Updated dependencies [deaa898]
- Updated dependencies [d2e476a]
- Updated dependencies [776e1c9]
- Updated dependencies [fd23ed7]
- Updated dependencies [d0a253b]
- Updated dependencies [d0a253b]
- Updated dependencies [2795395]
- Updated dependencies [8622497]
- Updated dependencies [476a0c8]
- Updated dependencies [828387e]
- Updated dependencies [f7aeeef]
- Updated dependencies [9f708a1]
- Updated dependencies [d0a253b]
- Updated dependencies [4b5b4cd]
- Updated dependencies [ceb60de]
- Updated dependencies [62efaaa]
- Updated dependencies [a4561d5]
- Updated dependencies [a4561d5]
- Updated dependencies [828387e]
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
- Updated dependencies [776e1c9]
- Updated dependencies [d0a253b]
- Updated dependencies [8622497]
- Updated dependencies [5b9ff87]
- Updated dependencies [828387e]
- Updated dependencies [7968997]
- Updated dependencies [9c4ded9]
- Updated dependencies [d0a253b]
- Updated dependencies [776e1c9]
- Updated dependencies [c68ccfc]
- Updated dependencies [af7396b]
- Updated dependencies [d0a253b]
- Updated dependencies [a4561d5]
- Updated dependencies [776e1c9]
- Updated dependencies [d0a253b]
- Updated dependencies [38a13ed]
- Updated dependencies [476a0c8]
- Updated dependencies [828387e]
- Updated dependencies [43adda6]
- Updated dependencies [43adda6]
- Updated dependencies [a4a361f]
- Updated dependencies [0ac431a]
- Updated dependencies [d2e476a]
- Updated dependencies [ceb60de]
- Updated dependencies [abaeb15]
- Updated dependencies [d2e476a]
- Updated dependencies [b562b3c]
- Updated dependencies [f3701f8]
- Updated dependencies [a0b0cfe]
- Updated dependencies [a4a361f]
- Updated dependencies [a4a361f]
- Updated dependencies [2e8a6a1]
- Updated dependencies [ed1dc11]
- Updated dependencies [d0a253b]
- Updated dependencies [b562b3c]
- Updated dependencies [d0a253b]
- Updated dependencies [18674f0]
- Updated dependencies [4ce83d2]
- Updated dependencies [5b9ff87]
- Updated dependencies [828387e]
- Updated dependencies [828387e]
- Updated dependencies [18674f0]
- Updated dependencies [d0a253b]
- Updated dependencies [18674f0]
- Updated dependencies [ad7335a]
- Updated dependencies [9f5dbc3]
- Updated dependencies [ad7335a]
- Updated dependencies [8b5fb19]
- Updated dependencies [bdcd897]
- Updated dependencies [4fab4d9]
- Updated dependencies [776e1c9]
- Updated dependencies [828387e]
- Updated dependencies [828387e]
- Updated dependencies [a8570da]
- Updated dependencies [d0a253b]
- Updated dependencies [7968997]
- Updated dependencies [fb4bd9a]
- Updated dependencies [a8570da]
- Updated dependencies [43adda6]
- Updated dependencies [776e1c9]
- Updated dependencies [ad7335a]
- Updated dependencies [d2e476a]
- Updated dependencies [8228c47]
- Updated dependencies [9ee9672]
- Updated dependencies [776e1c9]
- Updated dependencies [4ce83d2]
- Updated dependencies [88475f9]
- Updated dependencies [b562b3c]
- Updated dependencies [776e1c9]
- Updated dependencies [ad7335a]
- Updated dependencies [af7396b]
- Updated dependencies [776e1c9]
- Updated dependencies [828387e]
- Updated dependencies [3e880a0]
- Updated dependencies [770e75a]
- Updated dependencies [fb4bd9a]
- Updated dependencies [deaa898]
- Updated dependencies [deaa898]
- Updated dependencies [7ce11cd]
- Updated dependencies [d49beed]
- Updated dependencies [828387e]
- Updated dependencies [996163e]
- Updated dependencies [7e1f4d1]
- Updated dependencies [deaa898]
- Updated dependencies [d0a253b]
- Updated dependencies [9f708a1]
- Updated dependencies [184279a]
- Updated dependencies [996163e]
- Updated dependencies [a8570da]
- Updated dependencies [7ff8fb8]
- Updated dependencies [996163e]
- Updated dependencies [996163e]
- Updated dependencies [ed1dc11]
- Updated dependencies [62101f3]
- Updated dependencies [deaa898]
- Updated dependencies [828387e]
- Updated dependencies [ec985d3]
- Updated dependencies [7e1f4d1]
- Updated dependencies [4ce83d2]
- Updated dependencies [d0a253b]
- Updated dependencies [d0a253b]
- Updated dependencies [776e1c9]
- Updated dependencies [ad7335a]
- Updated dependencies [2602b65]
- Updated dependencies [5be942c]
- Updated dependencies [62101f3]
- Updated dependencies [4ce83d2]
- Updated dependencies [776e1c9]
- Updated dependencies [ed1dc11]
- Updated dependencies [d0a253b]
- Updated dependencies [b562b3c]
- Updated dependencies [828387e]
- Updated dependencies [a8570da]
- Updated dependencies [996163e]
  - @neoverse-ui/tokens@0.4.0
  - @neoverse-ui/tailwind@0.4.0
  - @neoverse-ui/motion@0.3.0
  - @neoverse-ui/overlay-runtime@0.4.0

## 0.4.0

### Minor Changes

- f32b6ad: Add `triggerVariant` to `UiPopover` and `UiDropdownMenu` so overlay triggers can reuse the shared ghost button classes; the default stays `secondary`.

### Patch Changes

- 3971d18: Close anchored overlays when keyboard focus leaves them. Chromium keeps an open popover when focus walks out of the panel, and the fallback path had no dismissal at all, so Tab past the last item left Select listboxes and DropdownMenu panels open with `aria-expanded` still true. The shared runtime now listens for `focusout` on the document and dismisses when focus lands outside both the panel and its trigger, gated on a real element `relatedTarget` so pointer-driven dismissal is not counted twice.
  
  Release an open Select's overlay tracking when the React adapter unmounts. The runtime holds window `resize`/`scroll` and document `keydown`/`pointerdown` listeners keyed by the panel element; without a cleanup path the React adapter leaked them for the page lifetime, while the Vue adapter already closed on `onBeforeUnmount`.
  
  Restore Vue controlled choice inputs when the parent rejects an update. `UiCheckbox`, `UiSwitch` and the number-input branch bound `:checked`/`:value` directly, so a rejected `update:modelValue` left the native control flipped and, for `UiSwitch`, `aria-checked` out of sync with application state. The adapter now compares against the current prop after the parent's write lands and rolls back only genuinely rejected values.
  
  Give `UiScrollbar` one reference-counted owner for the document-level native hiding class, shared by both adapters. Vue previously removed `ui-scrollbar-target` on every unmount, breaking other mounted instances; React had its own private counter. The shared helper preserves a class that the page already carried.
- 7ca8673: Restore Vue's native composition-aware model updates for UiInput and UiTextarea so unfinished IME text is not committed or overwritten by consumer rerenders. Preserve the existing string-valued number-input updates and native React text-input conventions.
  
  Allow ArrowDown and ArrowUp to enter UiSelect's listbox in Vue and React, focusing the selected enabled option or the first/last enabled option. Associate each combobox with its listbox using SSR-stable IDs, retain controlled selection ownership, and respect prevented consumer key events and disabled/readonly states.
- e8bea14: Keep open anchored overlays aligned when content grows asynchronously or their trigger moves without a window scroll/resize event. Track geometry only while open, avoid position writes when geometry is unchanged, and cancel the animation frame when tracking stops or either element disconnects. Retain native/fallback positioning, CSS zoom compensation and controlled dismissal ownership.
  
  Associate Popover and DropdownMenu triggers with unique panel IDs through `aria-controls` in Vue and React. Generate IDs with each framework's SSR-stable `useId` and retain them through hydration, open/close cycles and rerenders. This does not add modal focus trapping or alter public props.
  
  Explicitly size the transparent native choice input to the full visual row. WebKit otherwise retains its intrinsic checkbox dimensions despite `inset: 0`, leaving the visible Vue Checkbox/Switch label outside the input's hit area. Preserve native focus policies and keyboard interaction.
- b124942: Add 15 React adapters for the existing navigation, feedback, skeleton, terminal, presentation and scrollbar components. React `UiDock` now shares the ControlSurface navigation indicator and supports `navigationIndicator` (enabled by default), matching the existing Vue behavior. Also add React `UiAction.decoration`, allow React `UiSurface.as` to accept any React element type, and export Vue `SkeletonVariant`. Together with the separately documented `UiTerminalEcho` addition, Vue and React each expose the same 36 public components.
  
  Preserve terminal history readers when upward scrolling and a column resize happen together in Vue and React; explicit reading intent cancels pending tail following.
- 8508c04: Keep immersive scrollbar thumbs painted in hover and drag states, preserve their
  native padding-box clip, and keep Vue and React document rails visible while the
  pointer rests on them or a drag is held. Restart automatic hiding after the
  interaction ends.
  
  Detect overlapping Glass surfaces that cross an edge between the renderer's
  fixed hit-test points. Pointer-transparent overlays that are guaranteed to be
  above ordinary Glass surfaces can opt into the edge mask with
  `data-neoverse-glass-occluder="topmost"`. The edge shader, backdrop sampling,
  body blur, and optical colours are unchanged.
- 2e2da45: Hide the document scrollbar on the first paint for server-rendered `UiScrollbar` rails. The rail now publishes `data-hide-native` in markup, and the shipped stylesheet removes the native bar whenever such a rail is in the document, gated by `@media (scripting: enabled)`. Previously the native bar stayed visible until the ownership class was added on mount, so reloading a scrollable page painted a native bar and then swapped it for the immersive rail, shifting layout by the native scrollbar width.
  
  Client-only renders keep the existing post-mount path through `acquireNativeScrollbarHiding`, and pages without scripting keep native bars. `hideNative={false}` still opts out. Consumers that want the first-paint guarantee must render the rail during SSR rather than behind a client-only gate.
- b949ca0: Seat the segmented control's active slider in the selected option's content-sized grid column before hydration. The slider now spans `grid-column: var(--segment-active-column, calc(var(--segment-index) + 1) / span 1)` with a `100%` width and a `0` translation fallback, so a content-sized control no longer paints an equal-width track over the wrong option on the first frame or after a font swap.
  
  Vue and React publish `--segment-active-column: 1 / -1` once they have measured the options, then keep the measured offset and width so later selection changes still animate. The declared `--segment-active-offset` fallback drops from an index-based guess to `0`, which matches the grid column that is already positioned.
- 7ca8673: Add `UiTerminalEcho` to Vue and React for recorded commands, with plain-text `text`, prompt `symbol` and `segments`, an `error` state, and custom segment rendering. Export Vue `TerminalEchoProps` and React `UiTerminalEchoProps`.
  
  Add shared `.ui-terminal-echo` styling in Tailwind, also distributed through the Vue and React stylesheets. Recorded commands reuse prompt context and terminal tokens without an input, caret or focus target, while retaining text selection, wrapping and forced-colors support. This adds a read-only display component; it does not replace or change the live `UiTerminalPrompt` API.
- 58a2416: Add a Vue `UiTerminalSurface` `#header` slot and equivalent optional React `header` prop for consumer-owned window chrome. Custom content replaces only the shared header's contents, without duplicating fallback title, status or actions. The header element, material, padding, accessible surface label and body remain shared and unchanged; absent Vue slots and nullish React props retain the existing header.
- Updated dependencies [fefd23a]
- Updated dependencies [3971d18]
- Updated dependencies [ca93ad8]
- Updated dependencies [f2e1bc2]
- Updated dependencies [b10d0aa]
- Updated dependencies [2e2da45]
- Updated dependencies [7ca8673]
- Updated dependencies [3f188b8]
- Updated dependencies [ca68501]
- Updated dependencies [e8bea14]
- Updated dependencies [8508c04]
- Updated dependencies [2e2da45]
- Updated dependencies [b949ca0]
- Updated dependencies [ca93ad8]
- Updated dependencies [fefd23a]
- Updated dependencies [7ca8673]
  - @neoverse-ui/tailwind@0.3.1
  - @neoverse-ui/overlay-runtime@0.3.1
  - @neoverse-ui/motion@0.2.2

## 0.3.0

### Minor Changes

- bf1b739: Add shared Checkbox, RadioGroup, Switch, Field, Popover and DropdownMenu contracts across Vue and React, including validation and readonly states. Field exposes explicit control bindings for accessible descriptions, messages and native required/disabled state.
  
  Require Vue 3.5 or later to match the SSR-stable useId API used by Field and choice controls.
  
  Introduce the framework-independent Overlay Runtime and reuse it for Select positioning and dismiss behavior. Ship the corresponding form/overlay tokens and consumer CSS, validate public exports from packed packages, and harden Glass context recovery and observer cleanup.
  
  Keep controlled overlay state authoritative when a parent rejects a dismiss request, and capture the mounted React panel for listener cleanup.
  
  Use native checkbox checked state for React Switch accessibility so uncontrolled form resets cannot leave stale aria-checked state.
- a28b636: Add Vue consumer-driven UiStatCard, UiTimeline, and UiStepFlow presentation components with public prop/item types and shared themed CSS.
  
  Metric cards reuse UiSurface Glass and display typography with optional units, trends, footnotes, and a responsive grid. Timelines retain ordered-list and date semantics with a continuous vertical axis. Step flows support localized optional state, current-step semantics, and container-responsive horizontal/vertical layouts without owning progression.
  
  Release visual gates and real Neoverse-Slides adoption are validated in docs/acceptance-2026-10-13.md. Package publication remains a separate step.
- c95d08e: Remove the separate chrome surface and use glass-subtle for Dock by default, retaining Dock grouping and embedded control geometry. Explicit surface="chrome" and ui-surface-chrome consumers must migrate to glass-subtle and material-glass-subtle. Remove the chrome-specific material/effect tokens and TypeScript exports; use shared Glass material and control-surface geometry tokens instead. No compatibility aliases are retained.
- a2439f4: Add theme-aware terminal roles and reusable Vue terminal Surface, Line, Transcript, and Prompt compositions. A Tokyo Night-inspired context with full-height shade bands, rounded joins, theme-derived segment colors, and customizable segment content accompanies a borderless native command editor. No third-party theme code or fonts are bundled.
  
  Use the Maple code-font role throughout the terminal, preferring Maple Mono NF CN for consistent Chinese and Latin glyphs when installed.

### Patch Changes

- c95d08e: Use `glass-elevated` as the default Glass tier for `UiDock` in both adapters. Explicit `surface` choices remain unchanged.
- c95d08e: Preserve Dock language controls at their 0.2.0 proportions while keeping them vertically centered. Enlarge standalone segmented-control insets without changing embedded control geometry or typography. Keep segmented-control selection plates still until their initial measurements finish, preserving transitions for subsequent user input.
- c95d08e: Add a large `UiBadge` size and show it in the Design Lab. Share one token-driven font family and weight across all sizes while retaining the existing size and spacing progression.
- 86416ac: Calculate anchored overlay placement with zoom-scaled rendered dimensions; keep Popover and DropdownMenu `aria-expanded` aligned with disabled visibility in Vue and React, and avoid focusing hidden menu items.
- a7a5891: Synchronize Select popover visibility, accessibility state, and overlay tracking when disabled or readonly props change while open.
- c95d08e: Use circular stage markers and the shared info Badge for the current StepFlow status instead of a vertical accent inside its content card. Preserve step semantics, completion checks, custom status slots, and responsive layout.
- a28b636: Preserve terminal transcript following when viewport reflow emits native scroll events before ResizeObserver. Existing readers keep their position; a transcript that was following the bottom continues through consumer column and content reflow without requiring another command.
- c95d08e: Replace native number-input spinners with token-driven chevron buttons in Vue and React. Preserve native numeric input, min/max/step constraints and form events; expose incrementLabel/decrementLabel for accessible localized labels.
- c95d08e: Keep tooltip backdrop blur fully applied from the first entrance frame by animating only the label and leaving the material sampling root clear.
- Updated dependencies [c95d08e]
- Updated dependencies [dd5f374]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [a2439f4]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [bf1b739]
- Updated dependencies [bf1b739]
- Updated dependencies [c95d08e]
- Updated dependencies [86416ac]
- Updated dependencies [a28b636]
- Updated dependencies [c95d08e]
- Updated dependencies [bf1b739]
- Updated dependencies [c95d08e]
- Updated dependencies [a2439f4]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
  - @neoverse-ui/tailwind@0.3.0
  - @neoverse-ui/overlay-runtime@0.3.0
  - @neoverse-ui/motion@0.2.1

## 0.2.0

### Minor Changes

- 5674b0f: Establish the 0.2.0 canonical design-system contracts.

  This release line intentionally removes compatibility APIs from 0.1.x: Motion uses semantic roles, Tokens use canonical component and typography namespaces, Glass is reduced to subtle/elevated/immersive, Vue removes UiGlassSurface and the glass-card preset, the Glass runtime drops historical aliases, and theme selection uses data-theme only.

  It also promotes the React adapter and Giscus theme packages to public package boundaries, adds first-class tokenized `UiTable` and `UiDisclosure` contracts across Vue and React, and includes the refined component, material, accessibility, and Design Lab contracts validated for the 0.2.0 migration.

  Motion now owns the shared enter/exit Presence engine and interruptible page View Transitions, including optional WebGL2 Particle Dissolve with capture/synthetic pipelines, crossfade fallback, and reduced-motion handling. Vue exposes `UiPresence`, `presence`, and `staggerStyle`; React exposes `UiPresence` and `useUiPresence`. Framework adapters share Motion presets and lifecycle cleanup rather than defining separate animation recipes.

### Patch Changes

- Updated dependencies [5674b0f]
  - @neoverse-ui/motion@0.2.0
  - @neoverse-ui/tailwind@0.2.0
