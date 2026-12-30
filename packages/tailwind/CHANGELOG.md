# @neoverse-ui/tailwind

## 0.7.0

### Minor Changes

- 6b421ff: Use `UiScrollbar` on documents and local containers, with vertical, horizontal or both rails. Pass a scrollable element as `target`, `null` while it mounts, or omit `target` for the document. Scrollable components now use the same overlay rails without reserving layout space.
  
  Preformatted terminal lines, prompts and recorded commands now use independent horizontal overlay scrollbars. The standalone Giscus themes leave comment field scrollbars to the browser.
  
  Breaking change: remove `.scrollbar-immersive` from your markup. Use `UiScrollbar` for a styled overlay or keep the browser default. Remove native-only overrides for `railInset`, `trackMargin`, `thumbMinLength`, `thumbBorderWidth` and `thumbHoverBorderWidth` from `cssVariables.components.scrollbar.immersive` and their corresponding CSS variables.
- 35ef13e: Increase default radii for continuous corners without changing control dimensions or round fallback sizes. Use the shared `radius` prop on buttons, form fields, navigation controls and content surfaces to choose square corners, a fixed size from `xs` through `2xl`, or circular `pill` ends. Update all four packages together.

### Patch Changes

- a2b68e8: Give `UiTabs` with `variant="underline"` an open row instead of a raised track. The selected label takes the accent color and the moving underline reaches both ends of the divider without gaps.
- d618e73: Keep both sides of menus and option lists evenly padded when all rows fit. Reserve space for the vertical scrollbar only while content overflows, without shifting rows when the thumb fades.
- 35ef13e: Use native continuous corners on rounded surfaces, controls, rectangular skeletons, reading content and semantic radius utilities without changing sizes or capsule ends. Portaled overlays follow the invoking scope's corner choice. Match Aurora Glass edges, clipping and mixed-material occlusion to the painted contour, and avoid repeat hit tests on distant surfaces during motion. Update all four packages together. Unsupported browsers and the native displacement backend retain round corners.
- 35ef13e: Smooth continuous corners across components with a more gradual cubic curve. Update the three packages together to keep Glass edges, overlapping surfaces and drawer cutouts aligned. Radius values, circles and capsule ends are unchanged.
- 4fd0006: Show more of the dark backdrop through Aurora Glass docks, control groups, segmented controls, tab strips, and slider tracks while preserving their blur and opaque accessibility fallbacks.
- c37e439: Keep the horizontal scrollbar on the bottom edge of captioned data tables so it remains draggable without blocking the pagination buttons on narrow screens.
- 3ce102c: Unify press feedback across segmented controls, tabs, stacked Dock, pagination and code language tabs. Selection backgrounds shrink to 95% while pressed unless they have a bottom or leading marker or reduced motion is enabled.
- 7b108b2: Keep Glass card and surface shadows flush with the rim at fractional display scales, removing a bright gap over colored content.
- 6b421ff: Keep scrollbar drag targets clear of sidebar links, menu items, selection lists, command results and calendar years without resizing rows when the thumb hides. Use `ui-scrollbar-gutter` on custom interactive scrollports for the same clearance.
  
  Keep replacement scrollports mountable when a Vue component switches views, including the year-to-month transition in the date picker.
- a2b68e8: Keep non-stretched `standard` and `pill` tabs from collapsing in auto-sized grid columns and centered flex layouts. Narrow lists still scroll within their available width.
- 345f8c3: Align inline Code Block language tabs at the start of the header, before the optional title, and keep the copy button at the opposite edge.
- f6c4b4e: Let more of the backdrop show through Aurora Glass controls and selections. The Dock uses a lighter tint and less blur without changing the depth of cards or overlays.
- d974835: Keep the navigation marker attached to the moving selection background during Sidebar drags, route changes and table of contents updates. ControlSurface now moves both together when `navigationIndicator` is enabled, including between items of different widths. Navigation markers use the system highlight color in forced colors mode.
- 8da4e52: Prevent navigation controls and segmented controls from creating unexpected horizontal or cascaded vertical scrollbars. Contain touch hit-area pseudo-elements and bare slider track bleed within each component's own box, keep tab lists inside outer grid tracks while scrolling internally, keep breadcrumb boxes within their parent's inline-end edge, and bind vertical scrollbars only for vertical navigation lists and menus.
- a8b5738: Include the primary action, disabled action foreground and secondary accent foreground color variables in the published token stylesheet and precompiled Tailwind bundle.
- 4946d57: Prevent stray bands on Aurora Glass and Frosted surfaces when selecting text in a nearby card or when Chromium repaints browser controls such as bookmarks and vertical tabs. The shared styles preserve text selection, backdrop blur, shadows and fixed overlay positions without requiring the Glass Runtime.
- 35ef13e: Use circular arcs on small standalone controls such as checkboxes, icon buttons, pagination keys and calendar days. Keep continuous corners on larger surfaces and respect explicit radius choices.
- 843461e: Restore horizontal scrolling for overflowing `UiTabs` lists on Glass surfaces without clipping the rail shadow.
- 35ef13e: Smooth the corners of the selected navigation item by painting its tint and gradient to the same outer edge.
- 843461e: Restore the current page’s press feedback in WebKit and keep the tab selection at 95% scale when a drag interrupts a press in Firefox.
- ccd4eb5: Run `bun run neoverse-ui-boundary` from a consumer project to check source violations and the Disclosure feature query after production PostCSS processing. Use `--source-only` for file and line diagnostics without loading CSS tooling.
- Updated dependencies [6b421ff]
- Updated dependencies [35ef13e]
- Updated dependencies [35ef13e]
- Updated dependencies [35ef13e]
- Updated dependencies [4fd0006]
- Updated dependencies [3ce102c]
- Updated dependencies [f6c4b4e]
- Updated dependencies [d974835]
- Updated dependencies [a8b5738]
- Updated dependencies [35ef13e]
  - @neoverse-ui/tokens@0.7.0
  - @neoverse-ui/motion@0.5.1

## 0.6.0

### Minor Changes

- ea68108: Bind `UiTooltipSurface` to one or more triggers with `useAnchoredTooltip` in Vue and React. Tooltips follow focus, scrolling and layout changes, fit the available space and point back to the trigger without consumer positioning code.
- 269521b: Tabs can fill a row, name external panels and keep touch targets within the track. Sidebar reveals the current item without scrolling the page. Date fields keep their label and description, terminal prompts support a busy state, and tables can borrow a card's surface.
  
  Reserve viewport insets for context menus and their submenus. Right-clicking another region hands off the menu without pulling focus back. Use `getOverlayPhase` and `waitForOverlayExit` before capturing a page. Image previews wait for image dimensions before leaving the thumbnail and cover background Glass edges until they close.
  
  Use `closeLabel` for a Dialog title action, `resetKey` for a fresh Toast timeout and `presentation="action-only"` for one compact Toast action.
- 6895012: Use `ui-hover-link` for wrapping footer links, `ui-hover-underline` for inline reading links, and `ui-hover-wash` for custom rows. These classes share the library's hover, keyboard focus and press feedback without requiring component markup.
  
  Built-in controls now share hover and press feedback across pickers, code blocks, table navigation, tree rows and other quiet actions. Touch input no longer leaves a hover highlight, and pressing a selected date preserves its selection. File drop targets use the surrounding field material instead of a Glass-only hover fill.
- b6431f1: Use `ui-surface-floating` for soft shadows on Aurora Glass toolbars and side panels in both themes. Scroll fades and segmented controls no longer clip these shadows during startup. Glass panels, drawers, cards, docks, reading blocks, badges and selection plates no longer draw decorative outlines. Keyboard focus, validation and forced-color cues remain visible.
- 0d28c82: Reserve space for a standard bordered inline `UiDock` before hydration with `--neoverse-dock-inline-height-md` or `--neoverse-dock-inline-height-lg`. Both values include the Dock scale and track the root font size. Stacked Docks still grow with their labels.
- fe7c2c5: Use `stretch` on SegmentedControl to fill a row with equal-width options and `wrapLabel` on NavigationItem to display long labels across lines. Navigation tracks can opt into a soft accent selection with `ui-navigation-selection-track--accent`. Hidden selection plates no longer extend the scroll range, and default size motion leaves Sidebar and wrapping rows to their own layout.
  
  ImagePreview returns focus to the thumbnail button when the browser does not focus it on pointer activation.
- 269521b: Theme reveals accept viewport coordinates as well as elements. Root-attribute size motion tracks newly mounted targets without animating content updates.
  
  A page-only snapshot can keep stationary Glass edges visible with `suspend({ exclude: page })`. Set `data-neoverse-glass-sampling="paused"` on an individual Glass surface to temporarily use its opaque fallback during capture.
- 7f49a66: Add `UiDistribution`, `UiProfileCard` and `UiDetailList` to Vue and React. Compare category counts as a ring or independent bars, compose profile status and actions without making the card clickable, and display rich values in rows or an inset grid. Use `ui-section-title` for an icon and heading at any level, and `ui-profile-avatar` to preview a profile tone outside the card.
- 269521b: File uploads can reject a whole batch before selection and display translated errors. Number inputs can preserve invalid drafts. Vue input fields now pick up change-only autofill, and terminal prompts expose their native editor.
  
  Segmented controls can pair icons with responsive labels and report the selected button. Tables can stack labeled cells in narrow containers, pagination can use previous and next actions without a total, and dialogs can share custom timing with their own backdrop.
- ea68108: Share keyboard focus rings across native controls, custom focus targets and actions, and use the `ui-focus-visible` Tailwind variant for additional decoration. Keep Disclosure feature queries compatible with PostCSS and offer an optional `@neoverse-ui/vue/vite` entry for Nuxt CSS sourcemap settings.
- 445aaaa: Choose `dots`, `bars`, `ripple`, or `orbit` with the new `UiSpinner` `variant` prop in Vue and React. The `orbit` style rotates the Neoverse split ring around a blue core. The default remains `ring`. All five styles keep the same size and status label and stay visible without animation under reduced motion.
  
  Set `color`, `labelColor`, and `duration` (milliseconds per cycle) to customize the indicator without replacing its styles.
  
  Keep the glyph and label centered while switching from full width back to inline sizing.
- 5732b79: Use `layout="stacked"` on `UiDock` for equal-width links with icons above their labels. The selection plate moves without an underline and keeps horizontal drag navigation. The default inline layout is unchanged.
- 9608c66: Add UiTimePicker for Vue and React with 24-hour text input, keyboard navigation and explicit confirmation. The hour and minute columns wrap independently and glide to each new target as the user clicks or scrolls.

### Patch Changes

- 4232242: Keep selection indicators aligned as translated labels resize segmented controls, tabs, pagination, and code block language tabs. Changing the selection still slides the indicator.
- 7dea1b8: Keep the faint sides and corners of light Aurora Glass panels visible. Cast card and surface shadows outside the frame so they no longer dim the lower rim.
- 4891772: Restore soft outer shadows on Glass cards and surfaces and remove the extra gray tint on automatic panels. Glass panels now allow overflow by default. Set `contentOverflow="clip"` on Surface to crop content and the shadow. Floating Glass toolbars and side panels cast lighter shadows.
- b5e6566: Align Disclosure with compact controls and keep the summary on the same surface when expanded. Keep dark Glass disclosures distinct from the canvas without losing backdrop detail. Center the chevron, preserve larger touch targets, and prevent article paragraph margins from doubling the space around expanded content.
- f867c07: Make dark Aurora Glass controls, status indicators and floating panels easier to distinguish without adding outlines or changing the body blur. Keep the tooltip edge around its pointer and the rims of menus and tabs in place as their contents scroll.
- 9ef3b67: Keep the inline Dock selection aligned when switching compact mode, and clip navigation labels to the available width without a separate fade or ellipsis. Animate terminal spacing and empty-state icon sizing, and let Grid and Stack opt into gap transitions with `data-density`. Respect reduced motion throughout.
- 197e969: Keep screen-reader labels out of button layout across material changes and size Popover and DropdownMenu wrappers to their triggers instead of the surrounding line height.
- d39be0b: Match file drop targets and unchecked checkboxes and radio buttons to Glass text fields. Keep these controls and uploaded file rows opaque when transparency is reduced, even inside other panels.
- 27e6879: Match the lower-right Aurora Glass highlight to the upper-left from the rounded corner onto both adjoining edges. Make both highlights more visible across pale and muted light-mode backdrops without exaggerating their colors. Keep the CSS fallback on the rim and use the same directional lighting on compact controls, feedback surfaces and meter tracks without adding them to the WebGL tracking list.
- 435813a: Smooth loading icons, avatar changes, copy confirmation, validation messages, file lists and selection marks. Filtered results, calendar months and data table rows now move within the existing surface. Collapsing a sidebar shifts adjacent content in sync, and split panes ease into a reset or endpoint without slowing pointer dragging. Reduced motion keeps state changes immediate.
- 7dea1b8: Restore Glass edges on notices, badges, empty state icons and floating panels in browsers without a transparency preference. Keep the opaque fallback when reduced transparency is requested.
- 9de5716: Match dark Aurora Glass Tabs selection plates to SegmentedControl, Pagination, and Dock. Show panel content immediately without replaying entrance fades or animating the entire group. Keep keyboard destinations visible within the tab track.
- da3b96a: Make the Glass Toast and its dismiss button easier to distinguish on dark backgrounds. Keep the circular edge visible where it overlaps the message, without adding a border or changing the background blur.
- 5a447b1: Prevent the edges of background controls from showing through a Glass dialog as it fades in or lingering after it closes. Remove the extra fixed outline around Glass radio buttons while preserving the optical edge, keyboard focus and validation feedback.
- 0d28c82: Expose foreground reveal markers on navigation labels, the shared Dock underline and segmented options. Nested markers fade once, without dimming the selection plate or its glass surface.
- 21848d3: Use the same blinking caret as a text field in Combobox, MultiSelect, NumberInput, OTPInput and Command search. Code cells keep the caret centered as focus advances. Long queries and terminal commands keep the caret visible at the end.
  
  Password fields and terminal prompts now share the same blink while keeping native masking. Only mask dots enter the caret overlay.
  
  Email fields share the same blinking caret while retaining native email validation, autocomplete and mobile keyboard behavior.
  
  Native number fields use the same caret during numeric entry and stepping, including unfinished decimal values. Native constraints and keyboard controls are unchanged.
  
  Form fields and terminal prompts share the same caret movement when typing, deleting, clicking or navigating with the keyboard. Each edit redirects the current animation without waiting for it to finish. Scrolling and reduced motion place the caret immediately. Verification codes still advance one cell at a time.
- 435813a: Improve the separation of form fields, code cells, secondary controls, panels and selected items in light and dark themes without adding decorative outlines. Make field hints and keyboard focus easier to see while keeping Frosted and Aurora Glass translucent.
- cac26e2: Restore Frosted table blur and translucent row fills in Firefox, including tables in Prose. Tables still use opaque fills when reduced transparency is enabled.
- 6add0ed: Center Image Preview in the full viewport and float its toolbar and caption above the photo. Zoomed photos now reach the bottom edge and can be dragged beside the toolbar. Keep the Glass toolbar sampling its backdrop throughout the opening and closing fades.
- 663dcf6: Keep blurred outer shadows off Aurora Glass segmented wells and text fields to prevent stray lines during partial repaints in Chromium. Text fields and Select keep their elevation on the surrounding shell, with focus and validation feedback on the control. Fixed-header scroll panels keep their bottom fade at the end of the list instead of behind the header.
- d08bfe0: Fix intermittent stray divider lines and seams on Aurora Glass during hover and page transitions without changing tier body blur. Native page View Transitions now hide the viewport WebGL and chroma canvases from snapshots and repaint on completion. Explicit `data-neoverse-glass-occluder` elements join rectangle tracking between sample points and invalidate cached occlusion on movement; fixed/sticky chrome transform transitions repaint edges, ancestor `clip-path: inset(...)` bounds intersect canvas scissors, and particle-capture clones keep local CSS glass rims. Sampled Glass surfaces no longer toggle outer bloom or inset highlight stacks on hover over live backdrop filters. Pure transform animations on non-surface, non-occluding descendants inside Glass (such as track pucks) no longer keep per-frame edge repaints running; WebGL edge passes only track surface, occluder, and layout-changing motion. Sampled Aurora Glass surfaces now paint outer drop shadows on a `::after` shadow carrier (`inset: 0`, `z-index: -1`) while keeping `inset` hairlines on the frame and tier `backdrop-filter` blur unchanged, preventing Chromium partial-damage strips caused by combining outer box-shadow blur with backdrop blur in one filter pass.
- 8b918e2: Keep the selected segment distinct from its Frosted track on hover in the light theme.
  Restore the matching toolbar shadow on floating Glass drawers.
- 41f6f5f: Use light gray fills for neutral buttons, form fields, and grouped controls in the light theme. Keep the existing canvas, panels, and floating surfaces across Solid, Frosted, and Aurora Glass.
- 4232242: Reduce stutter when dragging sliders, moving segmented selections and tabs, or switching themes and languages. Keep the numeric slider readout in sync without rebuilding its text on every input.
- 0b44c2e: Hide `UiScrollbar` and cancel active drags while a dialog, modal drawer or image preview locks the document. The rail resumes at the current page position after the last lock closes or unmounts, without changing native scrollbar preferences or scrolling inside the overlay.
- 435813a: Separate uploaded files with tonal fills instead of outlines. Frosted upload areas and carousel controls now use their own field and control fills without blurring a parent panel twice, and stop sampling in forced colors.
- e24d3be: Portaled overlays keep the material of the control that opened them. Image preview controls stay clickable while the photo opens, and Toast actions keep a 44-pixel minimum touch target even with smaller root text. Wrapping labels keep their final line breaks during width changes in Firefox.
- 4a0b4c8: Keep the background still until `UiImagePreview` finishes returning to its thumbnail. Center `UiBadge` labels using the font's cap height without resizing the badge. The optional `--neoverse-badge-label-optical-offset` now defaults to zero.
- 435813a: Add a soft Glass rim for preview frames without a second blur layer, a material-aware panel shadow and a Solid canvas background that preserves nested material choices.
- 3679ac4: Give Table, DataTable and prose tables clearer headers, stripes and selection states across all materials. Fine horizontal dividers replace the cell grid. Glass now paints the rim once, removing the tinted lower line and the need to measure and redraw cell borders during scrolling.
- 4891772: Restore outer shadows on Glass control surfaces, docks, avatars, carousels, input groups, search boxes, tabs, command panels and modal drawers. Tab lists and drawers retain their scrolling behavior. Terminal actions wrap inside narrow headers instead of extending past the panel.
- 5a447b1: Keep the active navigation item, composite fields and their open menus in the requested material. Give sticky table headers the table's tint without letting scrolled rows show through. Remove duplicate highlights on Glass overlays and the image preview toolbar. When the shared renderer cannot draw a field, use one directional CSS rim per plate, including grouped inputs and individual code cells.
- 336a6d5: Keep the ScrollArea header backdrop inside the rounded top corners without clipping the glass frame's shadow.
- 9793612: Mark `UiSegmentedControl` text option labels with `data-neoverse-size-motion-label` (`.ui-segmented-control__label`) so layout size motion keeps labels on one line without height jumps during locale or label width changes, while preserving narrow-container wrapping at rest.
- ab89672: Dock, SegmentedControl, Tabs and Sidebar stretch only the selection background as it moves. The glide takes 10% longer than a spatial transition and releases stretch gently, even when the slider is already on target. Compact Dock selections stay within the outermost links while dragging and reversing direction. Rapid switches continue from the visible position and size under CSS zoom. Reduced motion still lands immediately. Use `selectionReboundEasing` for the same gentle return, limited to 2% of the travel and 1.2 pixels.
- fb4bb98: Unify blinking carets across text fields and terminal prompts. Light text fields now use the terminal's higher-contrast caret color.
- 9ef3b67: Keep segmented labels on one line as their widths change. Moving selection indicators no longer restart the surrounding control's size transition during a language switch.
- d1dac8f: Keep two full-width initials clear of the edge of small avatars in Vue and React.
- 435813a: Give tags a rounded fill and matching semantic text instead of a hard outline. Selection smoothly shifts the label and reveals a dot without moving nearby tags. Reduced motion switches states immediately. Keyboard focus and forced-color cues remain visible.
  
  Standalone tags lift, shrink and fade before firing the remove callback, even inside a staggered entrance. If a parent already handles the exit, set `data-neoverse-managed-exit` on the tag to keep immediate removal requests. SearchBox and MultiSelect fade their clear buttons without delaying value changes or focus restoration.
- d39be0b: Keep field and dropdown backgrounds consistent when Glass or Frosted panels gain or lose scroll fades.
- 4232242: Reduce style matching on theme and language changes. Keep Glass layers stable during appearance snapshots and prepare light edge drawing during idle time after a dark start.
- 4891772: Stop in-progress Aurora Glass shadow transitions immediately when reduced motion is enabled.
- 9ef3b67: Reveal translated control labels without temporary wrapping or ellipses. Descriptions keep their final line breaks while their containers resize, and tables keep their column layout during the transition.
- a5b37e2: Keep language controls and live navigation visible throughout locale crossfades, including when a fixed sidebar extends outside its header.
- Updated dependencies [4232242]
- Updated dependencies [4891772]
- Updated dependencies [b5e6566]
- Updated dependencies [f867c07]
- Updated dependencies [d39be0b]
- Updated dependencies [27e6879]
- Updated dependencies [336a6d5]
- Updated dependencies [bd9acd8]
- Updated dependencies [9de5716]
- Updated dependencies [da3b96a]
- Updated dependencies [0d28c82]
- Updated dependencies [ea68108]
- Updated dependencies [ea68108]
- Updated dependencies [21848d3]
- Updated dependencies [435813a]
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
- Updated dependencies [fe7c2c5]
- Updated dependencies [e24d3be]
- Updated dependencies [56ba72e]
- Updated dependencies [269521b]
- Updated dependencies [ea68108]
- Updated dependencies [4a0b4c8]
- Updated dependencies [7f49a66]
- Updated dependencies [3679ac4]
- Updated dependencies [269521b]
- Updated dependencies [4232242]
- Updated dependencies [5a447b1]
- Updated dependencies [ab89672]
- Updated dependencies [fb4bb98]
- Updated dependencies [9ef3b67]
- Updated dependencies [ea68108]
- Updated dependencies [2db14b8]
- Updated dependencies [5732b79]
- Updated dependencies [197e969]
- Updated dependencies [197e969]
- Updated dependencies [9608c66]
- Updated dependencies [9ef3b67]
- Updated dependencies [a5b37e2]
  - @neoverse-ui/motion@0.5.0
  - @neoverse-ui/tokens@0.6.0

## 0.5.1

### Patch Changes

- 2de63de: Reveal dialogs, menus, hover cards and form panels from their trigger and back without stretching their text or icons. Keep preview images and shared covers proportional when the source and destination have different shapes. Clip Image Preview flights against sticky and fixed chrome, fall back to a modal fade when the origin thumbnail is fully occluded, and keep closed disclosure content out of the optical scene.
- 7992078: Keep button, action, icon and overlay trigger labels readable across themes and materials, including pages with global button and link color resets. Dark segmented selections use the shared selected text color. Match action sizing to buttons at 28, 36 and 44 CSS pixels at the default root font size and keep widths stable when switching materials. Restore touch-target spacing across adjacent Tabs, SegmentedControl, Dock and Sidebar options and clear keyboard focus rings after pointer drags.
- c1167e4: Keep the current page and selected segment visible on dark Aurora Glass backgrounds by matching the Dock's blue selection tint, label color, and hover and press feedback.
- 907b034: Keep adjacent Combobox and MultiSelect options visually separate. Let dark Aurora Glass fields, including verification code cells, show backdrop color without losing text contrast on bright backgrounds.
  
  Animate tree branches on expansion and collapse, keep focus on the toggled tree item, and preserve selected rows under the pointer. Keep looping carousels on the requested slide when navigating between the last and first pages. Match the filled Slider portion to SegmentedControl selection across themes and materials.
- e3929a1: Restore animated disclosure expansion and collapse in Firefox. Dialogs, popovers, dropdowns and context menus now finish their exit motion in browsers that cannot keep a closing panel in the top layer. Reopening interrupts the exit, and reduced motion still skips the movement. Reveal panels from their trigger and back without stretching text or icons, and keep preview images and shared covers proportional when source and destination shapes differ.
- 962c23f: Add `shape="pill"` to `UiDock` for a capsule-shaped shell, navigation items, and moving selection. The default `shape="rounded"` keeps all three rounded rectangles. Use Sidebar for vertical navigation.
  A single ghost icon button with `surface="none"` in the trailing slot shares the Dock surface without a separate tray.
  
  Drag the selection with a mouse or touch in Dock, Sidebar, Tabs, and SegmentedControl. The selection follows the pointer and glides once to the nearest enabled destination or choice on release, without bounce. Dock and Sidebar activate their existing links without owning route state; Sidebar limits dragging to the current group and preserves scrolling from inactive rows. Reduced motion keeps direct dragging and skips the settling glide.
  `@neoverse-ui/motion` exports `attachControlSurfaceIndicator` and `ControlSurfaceIndicatorOptions` for the shared Dock/ControlSurface marker and selection geometry; `SelectionIndicatorOptions` and `SelectionPlateOptions` accept `draggable` (and `SelectionIndicatorOptions.optionSelector`). Tabs render dedicated tabpanels and Dock/Sidebar use native links for destinations.
- a7aa5c1: Keep Glass edges attached to scrolling content. Set `data-neoverse-glass-edge-pass="css"` on a container to keep its nested surfaces on CSS edges while other sections continue to use the renderer. Update Tailwind and Glass Runtime together for this behavior.
  
  Table rows now highlight immediately without starting a transition on each cell, and compact row actions keep their labels on one line. Narrow text segments share space, grouped selections reuse the tray blur, and sidebar avatars have room for their shadows. Dialogs leave space for focus rings inside the scroll area and pause backdrop sampling on the dimmed page in light Glass mode.
- 3135fa6: Keep touch targets from overlapping adjacent options in Tabs, SegmentedControl, Dock, and Sidebar. Dragging now moves focus without showing a keyboard ring, and keyboard navigation restores visible focus.
  
  Keep pressed feedback visible during touch gestures, including underline Tabs and reduced-motion SegmentedControl. Tabs show only the moving highlight during a drag. SegmentedControl accepts releases inside the expanded touch target instead of snapping back at the button edge.
- 907b034: Match the filled portion of Slider to the selected segment in SegmentedControl across themes and materials. On Aurora Glass, both controls use the same translucent base so the track does not dull the selected color. Progress keeps its accent fill.
- 2de63de: Keep segmented thumbs proportional and switch thumbs round during interaction. Navigation markers follow the edges without thickening; navigation items used as buttons reserve their border for forced colors so indicator percentages resolve against the full edge. Command text, choice marks and copy confirmations stay at their natural size, and carousel targets stay in place as the selected page changes.
- Updated dependencies [2de63de]
- Updated dependencies [962c23f]
- Updated dependencies [7992078]
- Updated dependencies [c1167e4]
- Updated dependencies [907b034]
- Updated dependencies [e3929a1]
- Updated dependencies [962c23f]
- Updated dependencies [5c0922d]
- Updated dependencies [3135fa6]
- Updated dependencies [907b034]
- Updated dependencies [2de63de]
  - @neoverse-ui/motion@0.4.1
  - @neoverse-ui/tokens@0.5.1

## 0.5.0

### Minor Changes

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

- eda9b25: Allow Image Preview to animate its live image between an optional thumbnail and the modal in both directions. Keep a theme-aware Glass toolbar without a second scrim, allow dismissal on empty canvas, and give reset zoom a return-arrow icon.
- eda9b25: Choose a year, then a month and day inside one DatePicker dialog. The grids use a local depth transition that follows the selected cell without moving the panel. Selected dates now use a soft accent, and the text fades before the panel collapses. Dates commit as soon as they are chosen. The default range spans 1970 through next year.
- eda9b25: Span prose link underlines across the full inline box. The pill caps now meet the left and right text edges instead of sitting inset, so hover and keyboard focus no longer paint an underline shorter than the link.
- eda9b25: Clear stale keyboard focus rings after primary pointer presses across shared controls, including image preview controls, the restored trigger, the split pane divider and its grip highlight, the scroll area surface ring, and the terminal transcript. Preserve native focus, keyboard navigation, and text-entry feedback.
- eda9b25: Make the block spinner fill and center its line, and let responsive visibility helpers hide components whose display utilities would otherwise win.
- eda9b25: Restore a single canvas-rendered glass edge on Switch tracks by removing the duplicate CSS outline. Tint the unchecked track for easier recognition. Keep the track blur, depth shadow, focus indicator, and CSS fallback.
- eda9b25: Follow a held horizontal drag across Tabs and activate the nearest enabled tab on release, with the selection marker tracking the pointer and reduced motion keeping direct dragging. SegmentedControl now cancels the native click that follows a drag even when the engine retargets it to the origin option, so the released selection stays snapped instead of springing back.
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
  - @neoverse-ui/tokens@0.5.0
  - @neoverse-ui/motion@0.4.0

## 0.4.0

### Minor Changes

- d0a253b: Add a `stacked` appearance to `UiCodeBlock` in Vue and React. With multiple language variants, the tabs move into their own underline strip above a second row carrying the title and copy control; `inline` remains the default single-row header. The active marker (the underline in `stacked`, the background plate in `inline`) moves between tabs with the shared spatial motion instead of switching instantly. Reduced motion keeps a static marker. The appearance is inert for a single language, and tab semantics, keyboard navigation, and copying are unchanged.
- 828387e: Add `success`, `warning`, and `accent` button variants. Make Button and IconButton more compact without reducing label sizes or coarse-pointer targets. Use a translucent navy selection plate and a higher-contrast indicator for dark navigation.
- 4b5b4cd: Apply Solid material to shared controls, navigation, overlays, status displays, terminal chrome, scrollbars, and Prose. Automatic surfaces follow their nearest material scope, including when an open overlay is portaled. Explicit presets keep their existing paint. The default Glass tiers and optical parameters are unchanged.
- 828387e: Add the shared `danger` button variant for destructive actions. Filled buttons use the theme's red status colors instead of the blue `primary` palette.
- 7968997: Add a reusable, accessible empty-state composition with localized content, consumer-owned icon and action slots, and shared tokenized geometry in Vue and React.
  
  Choose `default` for a centered standard Aurora Glass card, `outlined` for a dashed panel, `compact` for a start-aligned list row, or `subtle` for a callout on the shared subtle Surface. All variants preserve the same accessible title, description, and optional icon and action.
  
  Centered variants use a neutral outline around the optional icon tile so it remains visible on light and glass surfaces.
- d0a253b: Add the full component expansion: `UiSlider`, `UiNumberInput`, `UiProgress`, `UiSpinner`, `UiDivider`, `UiInputGroup`, `UiOTPInput`, `UiTag`, `UiProse`, `UiCodeBlock`, `UiTableOfContents`, `UiHoverCard`, `UiImagePreview`, `UiCombobox`, `UiMultiSelect`, `UiCommand`, `UiSidebar`, `UiScrollArea`, `UiDataTable`, and `UiDatePicker`, with shared token defaults, Tailwind selectors, Vue/React adapters, Design Lab specimens, and unit coverage. The new components reuse the existing form-control, prose, table, material, motion, and overlay contracts.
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
- 2e8a6a1: Establish complete, equal Solid, Frosted, and Aurora Glass material foundations and surface recipes across all seven `SurfaceRole`s in light and dark themes.
  
  ### Tokens (`@neoverse-ui/tokens`)
  
  - Added `material-solid.css` and `material-frosted.css` alongside expanded light/dark theme palettes and TypeScript maps (`cssVariables.material.solid`, `cssVariables.material.frosted`) with zero Glass optical parameter leakage.
  - Completed Solid tonal hierarchy with `control-in-group`, `raised-nested`, `nested-shadow`, `compact-overlay`, `disabled`, filled semantic action tones (`danger`, `success`, `warning`, `accent`), and precomposed status plates.
  - Established Frosted role-specific blur, saturation, and opacity scales (`panel` 16px/76%, `overlay` 20px/82%, `compactOverlay` 14px/84%, `group` 12px/68%, `control` 10px/74%, `table` 14px/78%, `field` 8px/80%), matte borders, calm shadows, nested fills, and 100% opaque theme-owned fallbacks.
  - **Breaking:** Removed the temporary M5 Frosted preview tokens (`--neoverse-material-frosted-fallback`, `--neoverse-material-frosted-fill`, `--neoverse-material-frosted-filter`, `--neoverse-material-frosted-shadow`) in favor of the complete per-role Frosted token contract.
  
  ### Tailwind (`@neoverse-ui/tailwind`)
  
  - Replaced binary `@scope (.material-static-scope)` and `@scope (.material-glass-default)` aliases with symmetrical `@scope (.material-solid-scope)`, `@scope (.material-frosted-scope)`, and `@scope (.material-glass-scope)` boundaries.
  - Added dedicated `material-solid.css` and `material-frosted.css` recipes covering all seven `SurfaceRole`s, nested panel stepping in Solid, nested blur suppression with independent floating overlay sampling in Frosted, opaque-first `@supports` capability gating, `prefers-reduced-transparency`, `prefers-reduced-motion`, and `forced-colors` fallbacks.
  - Wired Frosted and Solid recipes across buttons (including `danger`, `success`, `warning`, `accent`, and ghost exclusion), form controls, tables, disclosures, tabs, segmented controls, navigation items, pagination, skeletons, prose, tooltips, toasts, dialogs, drawers, docks, terminals, step flows, empty states, status indicators, and scrollbars.
  - Scoped WebGL form/table shadow rules and reduced-transparency Glass tints inside `@scope (.material-glass-scope)` to prevent cross-material leakage on mixed pages.
- d0a253b: Add `attachSelectionPlate` to Motion and apply it to `UiSidebar` and `UiTableOfContents` in Vue and React. One selected background now moves between active entries with the shared spatial motion instead of repainting each item. Selections marked with `data-neoverse-selection-group` reset at the destination when they cross a group boundary instead of travelling over group headers. `UiSidebar` exposes `navigationIndicator` (default true). Reduced motion and forced colors keep the static selected state.
- 7968997: Add controlled native modal dialogs and transient glass notifications with matching Vue and React contracts.
- fb4bd9a: Add accessible tab panels, resilient avatars with a default rounded-square shape and an optional circle, and controlled pagination for shared member and activity views, with matching Vue and React contracts and shared material tokens.
- a8570da: Refine Disclosure collapse animation and prevent rapid-click summary selection, add GFM code block and multi-variant divider styling across Solid, Frosted, and Aurora Glass, keep the locale SegmentedControl thumb visibly gliding during Motion language switches, and refine Solid borders plus Solid/Frosted primary button colors for consistent contrast and tactile depth.
- 9ee9672: Remove the unused secondary action color roles from `cssVariables.color.action` (`secondary`, `secondaryHover`, `secondaryActive`, and `secondaryForeground`), the corresponding `--neoverse-color-action-secondary*` CSS variables, and their Tailwind utilities (`bg-action-secondary*` and `text-action-secondary-foreground`).
  
  Consumers using these names directly must remove them or choose colors for their intended role. Secondary text, secondary accents, and the shared `variant="secondary"` controls are unchanged.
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
- a8570da: Add the `violet` primitive color scale (`--neoverse-color-violet-50` through `950`), expand border style tokens (`dashed`, `dotted`, `double`, `none`), add shared GFM alert/callout styles (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), fix double-bordered code block figures, elevate table floating depth with unclipped shadow clearance, add reusable `.ui-surface-well` recessed surface styles with strong contrast across Glass/Solid/Frosted, add `--neoverse-scrollbar-immersive-track-margin` rounded-corner track clearance and restore `.scrollbar-immersive` across prose/code-block/terminal scroll regions, align Dark Aurora Glass diagonal catch reach and brightness with Light mode's restrained optical contract across controls and cards, add WAAPI track & motion-token resolution helpers (`animateMotionTrack`, `resolveMotionDuration`, `resolveMotionEasing`, `resolveMotionDistance`, `sampleCubicBezier`) in `@neoverse-ui/motion`, preserve region shadows across View Transitions, add reusable `--neoverse-motion-shape-transition` tokens for smooth control shape changes, add lively choice animations (`pathLength="1"` progressive checkmark draw-in), and prevent ellipsis flashing during layout width/size animations.

### Patch Changes

- d2e476a: Size navigation indicators relative to the edge they mark, with a shorter bottom bar and a longer start rail. Shared Dock and ControlSurface indicators adopt the destination size while retaining their compositor-only travel.
- deaa898: Make dark Aurora Glass fields, reading surfaces, and selection plates as translucent as their light counterparts. Dim sampled light without lifting black into gray, and preserve backdrop blur, text contrast, and opaque accessibility fallbacks. Let the diagonal catches on shallow dark panels taper onto the straight edges without widening the rims of compact controls.
- fb4bd9a: Keep tab selection plates aligned inside Glass, reuse the shared selection field for Tabs and Pagination in every theme, center the pagination cluster on its own page-sized grid, and give transient feedback a token-owned overlay plane that stays readable in dark mode without blurring the page behind it.
- 776e1c9: Centre Avatar initials on a 1:1 line box so the fallback no longer reads high in its plate, and add a `placeholder="icon"` default avatar. The icon variant paints a neutral person glyph in a quieter ink and accepts a consumer icon slot or prop, while the existing initials fallback stays the default.
- ad7335a: Prevent a dark strip from flashing at the rounded end of badges during Chromium repaints. Badge shadows now stay inside the border; the semantic tint, Light-tier backdrop blur, and entrance motion are unchanged.
- ad7335a: Raise the breadcrumb trail to the body reading role. The trail previously took
  `label-sm` — 13px at a 16px root — with the semibold label weight, so it read as a
  badge and sat below every other navigation surface (tabs, pagination and
  navigation items are 14px). It now uses `--neoverse-typography-body-md-*` at the
  regular weight with the snug leading, which renders 16px on a 20px line at a
  16px root.
  
  Spacing follows the type: `--neoverse-breadcrumb-gap` and
  `--neoverse-breadcrumb-item-gap` move to `space-2`, and the separator takes the
  14px `body-sm` size instead of `label-sm` so it stays subordinate to the labels.
  
  The hover plate keeps its proportion to the label instead of growing with the
  type: `--neoverse-breadcrumb-link-plate-inset` drops from `space-1` to half of
  it, so the padded link box stays 24px tall — two pixels above and below the
  20px line — instead of the 28px a full `space-1` inset produced. The plate
  geometry contract is unchanged: the container carries the same inset, the link
  gives the space back with an equal negative margin, and the trail keeps its
  footprint.
- 18674f0: Make breadcrumb hover read as a link plate instead of a tint on the text line.
  The link now grows its own box by `--neoverse-breadcrumb-link-plate-inset` and
  returns the same space with a negative margin, so hover answers on padding while
  the trail geometry stays exactly where it was. The plate fills that box in
  `--neoverse-effect-hover-field` — the shared wash plain footer links use — fades
  in while growing from `--neoverse-breadcrumb-link-plate-rest-scale`, deepens on
  press, and the label rises to the primary text role. The label stays out of the
  accent ramp on purpose: accent text on the accent plate measures about 2.5:1 in
  Light, so the hover state would fail the contrast the rest state keeps.
  
  The container keeps `overflow: clip` with `--neoverse-breadcrumb-clip-margin`
  instead of hard `overflow: hidden`, so the focus ring is no longer cut, and its
  value now covers the padded link box. Breadcrumb links leave the shared quiet
  control wash list in `control-feedback.css` because they no longer read
  `--neoverse-quiet-control-feedback`.
- ad7335a: Restore the selected Choice field and give it its own azure colour. The flowing fill used the Glass edge's `::before`, which the WebGL renderer hides, so checked Checkbox, RadioGroup and Switch controls painted only the neutral plate. The fill now uses `::after`, sits below the edge and the mark, and stays translucent: 46% transparency in Light with a deep azure mark, 28% in Dark with a white mark. Every mark keeps at least 3:1 non-text contrast, and reduced transparency swaps in the fully opaque field.
- deaa898: Separate selected rows from overlay surfaces, and make the keyboard target visible independently of the selected value.
- d2e476a: Distinguish Solid segmented selections from their tracks and make unchecked Switch thumbs easier to see in Light Aurora Glass and Frosted.
- d0a253b: Keep code block language labels and header controls outside horizontal code scrolling, including standalone Markdown fences.
  Provide a larger trailing code gutter at the horizontal scroll endpoint for highlighted lines and plain text fences.
- 8622497: Animate the open Combobox as its matches change. The listbox resizes smoothly, retained options move to their new positions, and new options fade in place. Reduced motion keeps updates immediate.
- 476a0c8: Animate the command palette and its scrim on open and close. Add press feedback to command options and the close button, and preserve native focus restoration and reduced-motion behavior.
- f7aeeef: Give compact controls a readable silhouette on the pale Light canvas. Buttons and choice controls now paint the shared `--neoverse-control-silhouette`: a fine border-role hairline in Light and a validated glass rim in Dark. The Light Switch thumb uses the white porcelain fill so it separates from its track. Glass planes, cards and segmented wells keep their current border policy.
- 9f708a1: Use the standard Aurora Glass surface for Toast. Short messages fit their content, longer messages wrap within the available width, and the compact dismiss button keeps a larger touch target.
- d0a253b: Use a narrower expanded Sidebar with start-aligned navigation rows. The collapsed rail centers compact items and keeps the toggle reachable below the brand. Selection motion and navigation state are unchanged.
- ceb60de: Keep Table of Contents selection tied to the reading position during native anchor scrolling so it does not jump ahead and back.
  
  Table of Contents uses the same navigation items and moving selection as Sidebar. Minimal, bulleted, and numbered outlines retain their indentation, native anchors, and scroll tracking.
- a4561d5: Keep SegmentedControl thumb fills continuous on press, drag, and release, including when the theme control reverses an in-progress palette reveal.
- a4561d5: Rebalance `UiControlSurface` `md` and `lg` scale tokens from `1` / `1.3` to `1.08` / `1.18` while leaving `UiDock` scales (`1.1` / `1.3`) unchanged, keep `sm` navigation item font and icon tokens proportional inside `.ui-control-surface--scale-lg`, and match generic navigation `UiControlSurface` horizontal padding to its block inset while keeping `UiDock` on `--neoverse-control-surface-navigation-edge-inset`.
- 828387e: Animate ControlSurface and Dock scale changes in Vue and React without depending on Playground styles. Preserve glass material transitions and apply scale changes immediately when reduced motion is requested.
- d0a253b: Separate dark inputs, selects, and unchecked selection controls from passive surfaces with a brighter shared blue-gray tint. Enabled unchecked checkboxes and radios also keep a higher-contrast outline, including inside data tables and with the Aurora Glass renderer active.
- e7e0f64: Lift the blue-gray selection tint in Dark Aurora Glass so the selected navigation item reads above colored Dock backdrops. Keep the existing blur and sky-blue indicator, match selected text to SegmentedControl, and improve unselected label contrast on colored glass. Light, Solid and Frosted navigation items and the opaque fallback fill are unchanged.
- ad7335a: Give dark painted Glass strokes one uniform 1px ring. Drop the extra top catch that made window-anchored panels read as a thicker, brighter top edge; the strong-border ring still keeps the silhouette readable over dark backdrops.
- d0a253b: Gently lift dark quote, code block, and disclosure backgrounds in Aurora Glass and Solid without brightening table, card, or page surfaces. Keep nested quotes on their parent plate and preserve the existing blur and edges.
- d0a253b: Unify dark selection plates across SegmentedControl, NavigationItem (including Dock), Tabs, and Pagination. Glass selections use muted blue-gray with sky-blue labels and a restrained inset highlight. Hover and press keep the same finish, and reduced transparency uses opaque fills. Primary actions, form controls, and light-mode selections keep their existing styles.
- a8570da: Give dark Aurora Glass segmented controls a subtle directional tint so the recessed well stays distinct from the canvas without a new outline or changes to backdrop blur and selection.
- d49beed: Limit Disclosure hover and press feedback to the summary chevron. Use one shared Aurora Glass rim for Disclosure, prose details, Input, Textarea, Select, Checkbox, RadioGroup, and Switch instead of combining it with static inset highlights. Preserve the existing backdrop blur, focus and validation feedback, and CSS fallback.
  
  Use the same subtle tint for hover and focus on Glass text fields and Select. Moving the pointer away while the field is focused does not darken its fill. Pressing adds no tint.
- d0a253b: Keep Disclosure's chevron color stable through press and let the open indicator color win over hover, removing the transient accent press color without adding a press shadow. Tag variants now keep neutral secondary ink and move the semantic info, success, warning and danger hues to the 1px outer frame through `--neoverse-tag-*-border`; the quiet status fill remains. Selecting a semantic tag deepens that same frame instead of replacing it with the accent; the neutral variant keeps the accent selection ring.
- 8622497: Animate labeled Divider alignment by resizing its rules on the shared spatial motion role. Avatar shape changes now use the shared shape transition. Both respect reduced motion.
  
  Add `nativeSnapshot: false` to play a standard Motion preset in its live region without lifting pixels into the document snapshot layer.
- 5b9ff87: Restore the modal Drawer slide on open and close in Glass, Solid, and Frosted. Material paint no longer owns the Drawer transition; the reduced-motion preference still disables it.
- 828387e: Make the Input and Textarea caret stretch toward its next position horizontally or across rows, then settle back to its original shape. Rapid movement resumes from the painted caret, while text changes, scrolling, and reduced motion keep placement immediate.
- 776e1c9: Keep the default keyboard focus ring on the primary azure accent in both themes, and retune it locally only where the control's own accent is mint. A blue Button keeps a blue ring, while a selected SegmentedControl or navigation item now focuses with the same green accent as its label instead of a blue outline.
- c68ccfc: Keep pointer editing free of keyboard focus rings across inputs, InputGroup, OTP, MultiSelect, and choice controls. Paint InputGroup as one field surface and smooth the rounded edges of choice controls. Mount Select, Combobox, MultiSelect, and DatePicker panels in the document overlay layer with the invocation material, modal-aware stacking, and in-place fades that never scale their contents. Animate new MultiSelect tags.
- af7396b: Give primary buttons a translucent blue plate and align the glass rim to the button silhouette. Replace pointer-positioned glow with a deeper hover tint on press, without changing the shadow or blur. Preserve focus, touch targets, and native activation in both frameworks.
  
  Use the same quiet hover and press tints for navigation, segmented options, tabs, pagination, breadcrumbs, menu actions, and number steppers. Keep persistent selection separate from temporary feedback.
  
  Keep quiet button feedback visible without a glass plate, and optically align the loading spinner next to the button label.
- d0a253b: Make nested control corners geometrically concentric. Inner radii now subtract the visible boundary and the actual inset instead of a shared `0.22rem` offset: ControlSurface and Tabs controls use 7px, rounded SegmentedControl options use 7px, overlay and Select items use 8px, Disclosure summaries use 12px, and code-block language tabs use 6px inside their 8px strip. Dock takes a larger 16px outer radius so its navigation plate uses a readable 9px inner radius instead of the cramped 5px derived from the compact shell. ControlSurface horizontal padding now matches its 4px block inset on every surface, not only navigation surfaces. Standalone compact controls keep an independent 8px radius through the new `--neoverse-radius-control-compact`; the public inner radius becomes the standard 7px value. A trailing tray that carries a segmented control adopts that control's shape: pill with pill options, rounded with rounded options. A non-segmented full-height Dock tray follows the Dock contour at `9px / 11px`; a rounded tray must never wrap a pill segmented control.
- a4561d5: Keep Aurora Glass rims, tints, and hover or press feedback aligned with the control outline, including magnified controls. Preserve each tier's blur, keyboard focus rings, and expanded touch targets.
- 476a0c8: Animate opening, closing, and zooming in the image preview. Add press feedback to the preview controls, keep drag and pinch gestures direct, and honor reduced motion.
- 828387e: Shorten the Dock shared indicator and SegmentedControl slider flight to the shared 240ms state timing. Both peer-selection indicators now settle on the standard curve instead of the 420ms/320ms emphasized tail, so switching reads as one crisp slide with no dragging follow-through.
- 43adda6: Give the `inset` Surface and Card preset a soft, translucent tint that separates it from the backdrop without a border. Keep its blur and soft inset shadow, and leave other presets unchanged.
- a4a361f: Make the interface title scale fixed and strictly ordered. `--neoverse-typography-title-lg-size` is now `--neoverse-font-size-xl` (20px) instead of a fluid clamp that collapsed to 16px below 1032px and fell under `title-md` below 1161px, and `--neoverse-typography-title-sm-size` aliases `--neoverse-font-size-md`. `.ui-dialog__title` becomes the `title-md` consumer, replacing its direct `--neoverse-font-size-lg` reference.
- d2e476a: Align prose quotes and code blocks with the table and disclosure Light-tier Glass fill, blur, and ambient depth. Both use the shared optical edge renderer with a CSS fallback. All three materials identify outer quotes with a neutral inset rounded vertical rail inside the card and body-sized secondary text; nested quotes use a thinner, softer inset vertical rail without a second fill or blur. Keep inline code and keyboard keys visually consistent.
- ceb60de: Dark Aurora Glass navigation selections use a deep blue tint from the shared palette, pale blue text, and a directional blue gradient over real backdrop blur. Standalone navigation items, sidebars, tables of contents, and docks no longer add a decorative selection border. Keyboard focus and hover and press feedback remain distinct.
- a4a361f: Give `.neoverse-prose` six distinct Markdown heading sizes through the new `--neoverse-prose-heading-h1-size` to `--neoverse-prose-heading-h6-size` roles. The levels keep one weight and line height and no longer share the interface title scale.
- a4a361f: Style Markdown inline semantics in `.neoverse-prose`: bold, italic, bold italic, inline code, strikethrough and links. Struck and bold text nested in a link keeps the link color, so combined states stay readable without changing the existing prose layout. Add CJK fallbacks to the default code font stack so Chinese inline code no longer falls back to the system serif font, and give inline code a dedicated font role that prioritizes Maple Mono NF CN.
- d0a253b: Refine Slider and Progress with neutral capsule tracks, restrained accent fills, compact circular thumb feedback and short tick marks.
- 4ce83d2: Keep MultiSelect tag changes in motion without layout jumps: new tags fade in, removed tags fade in their original slot, and the retained tags and input glide to their new positions while the field height follows a changed wrap. Reduced motion places every change immediately.
- 5b9ff87: Keep navigation indicators aligned to the bottom or start edge of the active item. Scoped button styles no longer reposition the indicator as button content, so the shared Dock indicator also follows the correct marker.
- 828387e: Keep the navigation indicator's length when its placement rotates: the start rail now takes its length from the bottom bar's width token, so both placements paint 20px normally and 12px compactly instead of stretching the rail to the item height.
- 828387e: Move the navigation indicator as one bar when its placement changes: position it by its centre and interpolate its transform, so switching between start and bottom in an Inspector slides and rotates the same bar instead of jumping to new geometry.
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
- 18674f0: Resolve the navigation start rail's colour alias on the item instead of the
  document. `--neoverse-navigation-item-start-indicator-color` still defaults to
  `--neoverse-navigation-item-indicator-color`, but a surface that retunes the
  shared indicator colour now moves the bottom bar and the start rail together. A
  `:root` alias substitutes once against the document default, which left a start
  rail on the library mint while the surface's plate and bottom bar followed its
  own accent.
  
  Set `--neoverse-navigation-item-start-indicator-color` on the navigation surface
  itself to keep a deliberately different rail colour.
- ad7335a: Separate the neutral notice from solid backgrounds with a subtle theme-aware tint. Keep the Light-tier blur and translucency, the existing inset edge, and the status variants unchanged.
- 9f5dbc3: Replace the mint selection sliders and active choice plates across `SegmentedControl`, `Tabs`, `Pagination`, `NavigationItem`, `Select`, and overlay menus with a borderless, backdrop-blurred translucent ice-azure (Light) / midnight-azure (Dark) selection surface and primary text contrast, pair `NavigationItem` indicators with the primary azure accent, and return selection focus rings to the primary focus ring so selection controls remain cohesive across both Aurora Glass and upcoming solid surfaces.
- ad7335a: Use a paler blue for neutral tooltip surfaces and a stronger theme accent for emphasized ones. Both stay distinct on solid backgrounds and keep their Light-tier translucency, backdrop blur, and glass edge. Reduced transparency retains the tints on opaque bases.
- bdcd897: Keep the modal drawer and dialog scrim visible until their exit motions finish on browsers that parse discrete display transitions but hide the surface immediately. Preserve immediate pointer release and reduced-motion behavior.
- 828387e: Animate dialogs, popovers, dropdown menus, context menus, submenus, and Select panels from their visual source and back. Vue and React Dialog accept a `motionSource` element when the focused opener is not the intended source. Reduced motion skips the shared-element transform.
  
  Apply Dialog's translucent fill above the scrim without changing the elevated glass blur or dimming the foreground panel.
  
  Slide an open context menu to the next right-click location without replaying its enter and exit animations.
  
  Keep submenu opener hover feedback consistent with other menu rows by painting one highlight while expanded.
  
  Restore a continuous, directional glass rim on native and fallback overlay panels without painting a duplicate edge in the shared canvas.
  
  Deepen the Dialog-only scrim in both themes without changing the translucent panel fill.
- 828387e: Smooth pagination layout changes in Vue and React: retained controls slide to their new positions, new page numbers and ellipses fade in, and wrapped rows expand or collapse without a height jump. Reduced-motion preferences keep layout updates immediate.
- a8570da: Paint prose link underlines as complete pill-ended strips and slim the outer and nested quote rails by one pixel.
- d0a253b: Polish the current item in Table of Contents, Tag styling, and disabled control feedback. Progress and Slider share a lighter track palette and an Aurora Glass treatment. Slider adds drag feedback and supports continuous values, a native input ID, and accessible value text. Code Block aligns its header, presents language variants as keyboard-operable tabs, and confirms copying with a success field and animated check.
  
  Applications can supply their own Code Block language icons through the Vue `language-icon` slot or the React `renderLanguageIcon` prop.
  
  Labeled dividers keep their captions clear of the rule and retain the selected line pattern in either orientation.
  
  Table of Contents adds a refined rail outline and optional bulleted and numbered outlines through the shared `appearance` prop.
  
  Slider dragging updates the blue fill without resizing the track or waking Glass edge sampling; preview zoom applies at most one intermediate value per frame. Formative error, warning, and success rings are slightly thicker without changing field geometry. Code Block collapse follows the shared spatial motion instead of jumping between heights.
  
  Hover Card panels stay above clipped previews and transformed containers, including in browsers without native popovers.
- 776e1c9: Give prose quotes the same visible reading plane as the `inset` Surface preset, replacing the bare Light-tier glass tint. Both consumers alias one shared plane role, so the callout stays distinct from the page in both themes.
- ad7335a: Paint prose links with a rounded 2px background underline instead of a square text decoration. The strip repeats on every wrapped line and deepens on hover, while the new underline size, radius and offset tokens keep the geometry theme-independent.
- d2e476a: Lift prose table captions out of the table's filter and shadow box. A reserved band above the grid keeps the caption on the page instead of on a filtered strip of the plate, matching the caption placement of `UiTable`.
- 8228c47: Render prose links in theme-aware blue without a persistent underline. Fade the rounded underline in on hover or keyboard focus and out when it ends, with reduced-motion and forced-colors support.
- 776e1c9: Enrich `@neoverse-ui/motion` page transitions beyond the experimental HTML-in-Canvas particle dissolve with nine standard, zero-experimental presets (`fade`, `glide`, `slide`, `push`, `depth`, `veil`, `curtain`, `iris`, `morph`), shared-background preservation via `contentTarget` / `[data-neoverse-page-content]` and `background: 'auto' | 'shared' | 'surface'`, PPT-style `[data-neoverse-page-morph]` element morphing, directional choreography (`forward`, `backward`, `up`, `down`), scoped region snapshots (`nv-page` via `target`), `iris` trigger origins, non-sticky WAAPI outlet and FLIP morph fallbacks when View Transitions are unavailable, and `stopViewTransition()` / `supportsViewTransition()`.
  
  Add shared `--neoverse-motion-page-*` tokens to `@neoverse-ui/tokens` and bundle the page-transition stylesheet rules through `@neoverse-ui/motion/css` and `@neoverse-ui/tailwind`.
- 4ce83d2: Redesign ScrollArea with one clipped surface that follows the active material, a full-width fixed header, and inset native scrollbars. The height limit covers both the header and content, and overflow cues stay at the edges of the scrolling content.
  
  Glass and Frosted soften every edge that has more content with progressive blur and fade, including the bottom and horizontal edges. The fixed header has no hard divider in those materials. Solid, reduced transparency, and forced colors retain a crisp divider and the original overflow cues.
  
  All four fades use the same depth measured from the content edge, independently of native scrollbar placement. The scroll region uses its visible header as its default accessible name, or “Scroll area” when no header is provided. Set `ariaLabel` for a custom or localized name.
- 776e1c9: Restrict vertical press squishing on `UiSegmentedControl` thumbs to elongated `pill` capsules. Circular (`icon` or equal-aspect) and `rounded` thumbs now scale uniformly around their center when pressed or dragged, with dedicated `--neoverse-control-segmented-circular-press-scale` and `--neoverse-control-segmented-pill-press-scale-y` tokens.
- 828387e: Land the SegmentedControl thumb on its committed option while a theme or locale view transition owns the page. The incoming snapshot now carries the new selection, so rapidly switching the theme icons no longer uncovers the previous position and slides the thumb back.
- 3e880a0: Keep Select focus on its trigger after a committed option, even inside a Dialog or Drawer where closing the popover otherwise moves focus to the dialog. Clamp a long Breadcrumb trail to its container so the hover plate's negative margins cannot create horizontal overflow.
- fb4bd9a: Add shared spatial selection motion for Tabs and Pagination. Respect reduced-motion preferences and retain accessible active semantics.
- deaa898: Use the shared Card and Surface glass boundary for Dock, preserving the tier blur and preventing hover from layering extra decorative edge effects over it.
- deaa898: Use the shared form field fill for InputGroup and SearchBox so grouped and standalone fields match without a second backdrop layer.
- d49beed: Move the shared caret blink keyframes to the Motion stylesheet. Form and terminal carets retain the same blink curve and timing through both the Tailwind theme and the component stylesheet entry.
- d0a253b: Avoid edge refreshes for fixed-size text readouts and isolate Slider layout to reduce drag overhead. Keep the thumb opaque across materials.
- 184279a: Keep the shared soft boundary on Glass cards, surfaces, and docks when browsers do not expose the reduced-transparency media preference. Preserve the standard border when reduced transparency is requested.
  
  Keep resting dark Glass choice controls and form fields distinct from their underlying panels without changing the material blur or selected states.
- 996163e: Remove decorative hairlines from Solid and Frosted surfaces and align their blue-gray palettes. Tabs and segmented controls use lighter tonal selection fills, with stronger contrast when requested. Frosted lets more backdrop color through with stronger diffusion.
- a8570da: Soften the current StepFlow marker ring and the shared Aurora Glass Card and Surface hairlines at fractional zoom without changing glass blur, layout, or keyboard focus indicators.
- 996163e: Attach shared `auto` field and overlay surface recipes to `UiOTPInput`, `UiNumberInput`, `UiCombobox`, `UiDatePicker`, `UiMultiSelect`, and `UiCommand` in both Vue and React, and keep Solid and Frosted hover/focus washes consistent across fields, input groups, hoverable tables, tags, table of contents, sidebars, data-table pagers, code blocks, command palettes, and image-preview controls without falling back to transparent or Glass hover tints.
- 996163e: Refine Solid and Frosted navigation selections (active items and sliding sidebar plates) with clean matte tonal plates—opaque mist-azure and deep slate-azure in Solid, translucent matte washes with opaque fallbacks in Frosted—without gradients, inset bevels, or `backdrop-filter`. Lift unselected dark navigation labels and step active plates, labels, and indicators to stronger contrast under `prefers-contrast: more`.
- ed1dc11: Recolor dark Solid and keep its foreground hierarchy aligned with Glass: the selection plate is a soft azure mixed from the deep accent and the Raised surface with the primary text ink, Control, Raised and Overlay step down one level, and dividers sit closer to the surface. Status badges keep their semantic hue on the Solid tint (bright ink in Dark, deep ink in Light), while neutral badge and Notice text returns to the secondary role, and a `surface="none"` SegmentedControl follows the surrounding Solid selection recipe. Light Solid surfaces and every Glass tier are unchanged.
- 62101f3: Switch from MIT to the Star And Thank Author License 2.0 (SATA). The license has no SPDX identifier, so package metadata records `SEE LICENSE IN LICENSE` and every tarball ships the repository `LICENSE` unchanged.
- deaa898: Move the Dock selection background and indicator together in Vue and React, keeping a single soft edge on the background. Strengthen selected hover feedback in SegmentedControl, Tabs, Pagination, NavigationItem, Sidebar, and Dock without changing the resting fills or blur. With reduced motion, the Dock background and indicator settle immediately on the selected item.
  
  Custom navigation tracks that use the shared selection plate also show hover and press feedback on the selected destination.
- 828387e: Keep slotted SVG icons on the owning control's size token for `UiButton`, `UiIconButton` and `UiSegmentedControl`, take the native `UiTable` caption out of the rounded glass plate so the title sits above the surface without a background strip or clipped corners, keep the plate radius on `.ui-table-region` as the only box that can clip a table's square cell fills back into its corners while leaving the caption's band square so the label's first glyph is never shaved, and align the `UiBreadcrumb` hover plate with the global quiet-control wash using a wider horizontal inset than its block inset.
- ec985d3: Remove the extra tinted inset from the last row of Aurora Glass tables when the shared renderer draws the perimeter. Keep the upper cell highlight, the table's backdrop blur, and the full CSS fallback.
- ad7335a: Fix mirrored text-box carets and extend the shared breathing and gliding caret to all text-selectable form controls (`UiInput`, `UiTextarea` and `UiTerminalPrompt`). The caret overlay now paints above the input's Aurora Glass layer instead of being blurred behind it, aligns vertically across ASCII and CJK glyphs, tracks `selectionchange` and resizes immediately on `keydown`/hold instead of waiting for `keyup`, suppresses Chromium's transient index-0 flash on pointer focus, and glides continuously from its live visual pixel on rapid left/right steps, reversals and two-axis textarea line hops.
- 4ce83d2: Tighten the immersive scrollbar's rounded-corner clearance. The default track margin now reserves an 8px end gap for card-sized corners, and rounded containers derive half their fitted radius instead of reserving the full 16px corner. ScrollArea derives the inset from `--neoverse-scroll-area-radius`; drawers and the Design Lab stage use their fitted panel radius; the Design Lab panel body keeps an 8px top gap because its block-end margin already clears the panel's bottom corner. The thumb still travels the rail without the oversized top and bottom gaps that made scrolling read as detached. Horizontal rails follow the same rule.
- ed1dc11: Render a unified circular Aurora Glass / Solid auto-adaptive dismiss button with an SVG close icon straddling the upper-right corner of all `UiToast` presentations (`compact`, `action`, and `notification`), keeping the toast surface and dismiss badge as sibling material planes for live backdrop refraction and clean WebGL corner occlusion across Vue and React; reuse the shared `.neoverse-prose a` link style for unstyled Toast action links/buttons, trim leftover right-column clearance in `toast.css`, and reset light-only status text and label foreground tokens in dark theme so system-dark mode keeps Toast indicators and actions legible.
- d0a253b: Unify contents outlines with rounded navigation selection styling and remove vertical rails, redundant marker halos and numbered underlines.
- b562b3c: Render tooltip labels immediately without an implicit blur entrance. Keep the tooltip backdrop and pointer treatment intact; compose optional label motion explicitly.
- 996163e: Keep the `standard` and `pill` Tabs tracks on the shared Aurora Glass edge instead of painting a flat component border. The track keeps its material blur, tint, hairline, selection styling and directional rim; the `underline` and `card` tracks stay borderless.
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
- Updated dependencies [2795395]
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
- Updated dependencies [776e1c9]
- Updated dependencies [d0a253b]
- Updated dependencies [8622497]
- Updated dependencies [828387e]
- Updated dependencies [7968997]
- Updated dependencies [9c4ded9]
- Updated dependencies [d0a253b]
- Updated dependencies [776e1c9]
- Updated dependencies [c68ccfc]
- Updated dependencies [af7396b]
- Updated dependencies [d0a253b]
- Updated dependencies [776e1c9]
- Updated dependencies [38a13ed]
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
- Updated dependencies [d0a253b]
- Updated dependencies [18674f0]
- Updated dependencies [828387e]
- Updated dependencies [828387e]
- Updated dependencies [18674f0]
- Updated dependencies [d0a253b]
- Updated dependencies [ad7335a]
- Updated dependencies [9f5dbc3]
- Updated dependencies [ad7335a]
- Updated dependencies [8b5fb19]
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
- Updated dependencies [8228c47]
- Updated dependencies [9ee9672]
- Updated dependencies [776e1c9]
- Updated dependencies [4ce83d2]
- Updated dependencies [b562b3c]
- Updated dependencies [776e1c9]
- Updated dependencies [ad7335a]
- Updated dependencies [af7396b]
- Updated dependencies [776e1c9]
- Updated dependencies [828387e]
- Updated dependencies [770e75a]
- Updated dependencies [fb4bd9a]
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
- Updated dependencies [7ff8fb8]
- Updated dependencies [996163e]
- Updated dependencies [ed1dc11]
- Updated dependencies [62101f3]
- Updated dependencies [deaa898]
- Updated dependencies [828387e]
- Updated dependencies [ec985d3]
- Updated dependencies [7e1f4d1]
- Updated dependencies [d0a253b]
- Updated dependencies [776e1c9]
- Updated dependencies [2602b65]
- Updated dependencies [5be942c]
- Updated dependencies [62101f3]
- Updated dependencies [4ce83d2]
- Updated dependencies [ed1dc11]
- Updated dependencies [d0a253b]
- Updated dependencies [828387e]
- Updated dependencies [a8570da]
  - @neoverse-ui/tokens@0.4.0
  - @neoverse-ui/motion@0.3.0

## 0.3.1

### Patch Changes

- fefd23a: Add a shared compact floating elevation for form controls, disclosures and the
  table. `--neoverse-shadow-float` combines a close contact layer with a short
  ambient falloff in both themes, and the Input, Textarea, Select, Disclosure and
  UiTable recipes alias it alongside their existing edge and Light-tier bloom.
  Choice plates keep the smaller shared control elevation; button, navigation and
  segmented-control shadows are unchanged.
- ca93ad8: Give Glass form controls a subtle shared elevation in light and dark themes,
  including the resizable textarea shell, while preserving their edge and state
  feedback.
- f2e1bc2: Add shared Aurora Glass edge rendering to inset form controls, disclosures and table
  outlines and visible grid lines. Preserve the table's single backdrop filter,
  native form interactions, clipping, and local Select-panel fallback.
  Avoid the competing dark lower inset shadow on form controls in both themes
  when the WebGL edge is active, while keeping interaction and fallback shadows.
  Keep the table's directional lower catch visible above its last-row cell fills.
- b10d0aa: Add an opt-in painted stroke for Aurora Glass surfaces anchored to the window edge, where a dark backdrop cannot supply enough light for a readable refracted silhouette. Set `data-neoverse-glass-edge-stroke` on a `material-glass-subtle`, `material-glass-elevated` or `material-glass-immersive` surface to enable it; button surfaces are excluded.
  
  Publish `--neoverse-material-edge-stroke` with a transparent default and a dark-theme inset border plus top highlight. The stroke composes with the CSS material shadows, remains present with the native or WebGL renderer, and survives the reduced-transparency fallback. Surfaces without the attribute retain their existing appearance.
- 2e2da45: Unify the native `scrollbar-immersive` utility with the `UiScrollbar` overlay so a scrollable container and the document read as one control. The utility now keeps the overlay lane width, thumb widths, ink ladder, and inset edge highlight from the shared `--neoverse-scrollbar-*` tokens, and the lane stays transparent so the canvas shows through as it does behind the overlay.
  
  Chromium silently ignores `::-webkit-scrollbar` styling as soon as `scrollbar-width` or `scrollbar-color` is declared, which flattened the immersive rail to the platform "thin" bar with a painted track. The standard properties are now scoped to `@supports not selector(::-webkit-scrollbar)`, so Chromium and Safari keep the token-driven rail and only engines without the pseudo-elements receive the standard fallback.
  
  The rail palette is rebuilt as one neutral ink instead of a lit object. The former three-stop `edge-light` → accent gradient washed out to near-white on light glass, turned distinctly cyan at the bottom on dark glass, and its 12px accent bloom hazed the content underneath. The thumb is now a flat ink derived from `text-secondary` (44% rest, 60% hover) that darkens in light themes and lifts in dark ones, and accent reaches the grip only while dragging. Outer shadows are gone because they paint a stray arc around the native thumb cap; the only remaining shadow is a 1px inset crown.
  
  Tokens replace `--neoverse-scrollbar-immersive-track-border-width` with `--neoverse-scrollbar-immersive-rail-inset`, derive `--neoverse-scrollbar-immersive-thumb-border-width` from `--neoverse-scrollbar-overlay-thumb-width`, and add `--neoverse-scrollbar-immersive-thumb-hover-border-width` for the expanded thumb. `--neoverse-effect-rail-thumb-glow`, `--neoverse-effect-rail-thumb-hover-shadow`, their `--neoverse-scrollbar-*` aliases, and the `thumbGlow` / `thumbHoverShadow` map entries are removed; consumers that overrode them should set the ink tokens instead. Consumers that overrode the removed track-border token should set the rail inset instead, and overriding either overlay thumb width now moves both rails together.
  
  The Playground scrollbar module documents the shared geometry, lists the thumb width tokens, and describes the hover and drag states the palette actually renders.
- e8bea14: Keep open anchored overlays aligned when content grows asynchronously or their trigger moves without a window scroll/resize event. Track geometry only while open, avoid position writes when geometry is unchanged, and cancel the animation frame when tracking stops or either element disconnects. Retain native/fallback positioning, CSS zoom compensation and controlled dismissal ownership.
  
  Associate Popover and DropdownMenu triggers with unique panel IDs through `aria-controls` in Vue and React. Generate IDs with each framework's SSR-stable `useId` and retain them through hydration, open/close cycles and rerenders. This does not add modal focus trapping or alter public props.
  
  Explicitly size the transparent native choice input to the full visual row. WebKit otherwise retains its intrinsic checkbox dimensions despite `inset: 0`, leaving the visible Vue Checkbox/Switch label outside the input's hit area. Preserve native focus policies and keyboard interaction.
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
- ca93ad8: Keep segmented option hover on the neutral foreground instead of borrowing the
  selected accent, and hold both that label color and the hover wash through press so
  only the press shadow and scale respond. The selected accent is reserved for the
  active option via `cssVariables.components.segmentedControl.hoverForeground`.
- fefd23a: Stop the table from painting a duplicated lower line below the shared renderer's
  bottom rim. The final row's local inset catch and the table's CSS edge highlight
  are now limited to the CSS edge path; while the WebGL/native renderer owns the
  perimeter, the shared canvas supplies the bottom rim and the local catch is
  hidden in both themes. The explicit `data-neoverse-glass-edge-pass="css"`
  fallback, tables inside a native top layer, the table grid lines and the tier
  fills are unchanged.
- 7ca8673: Add `UiTerminalEcho` to Vue and React for recorded commands, with plain-text `text`, prompt `symbol` and `segments`, an `error` state, and custom segment rendering. Export Vue `TerminalEchoProps` and React `UiTerminalEchoProps`.
  
  Add shared `.ui-terminal-echo` styling in Tailwind, also distributed through the Vue and React stylesheets. Recorded commands reuse prompt context and terminal tokens without an input, caret or focus target, while retaining text selection, wrapping and forced-colors support. This adds a read-only display component; it does not replace or change the live `UiTerminalPrompt` API.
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
- Updated dependencies [7ca8673]
- Updated dependencies [8508c04]
- Updated dependencies [ca93ad8]
  - @neoverse-ui/tokens@0.3.1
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

- c95d08e: Redesign Checkbox, RadioGroup and Switch with a pale blue selected field and blue-grey marks in light mode, a translucent blue wash and white marks in dark mode, a smaller radio dot and a porcelain Switch thumb. Preserve neutral unchecked/disabled states, reduced-transparency fallbacks, outer geometry, native form semantics and shared token ownership.
- c95d08e: Unify all five Badge variants across light and dark themes, including neutral fill and border strength. Remove the light-only white backing and expose semantic foreground tokens for each status variant without changing Badge geometry. Use vivid midtone status ink in light mode. Add shared Light Glass background blur with an override token and opaque accessibility fallbacks.
- c95d08e: Restore light-theme segmented options and grouped buttons to the 0.2.0 compact-control radius.
- a2439f4: Use readable control sizes at a normal consumer root font size. Align button/action sizes, navigation and segmented labels, form typography, and scaled grouped controls without relying on Playground root enlargement.
- c95d08e: Preserve Dock language controls at their 0.2.0 proportions while keeping them vertically centered. Enlarge standalone segmented-control insets without changing embedded control geometry or typography. Keep segmented-control selection plates still until their initial measurements finish, preserving transitions for subsequent user input.
- c95d08e: Set Dock md/lg scales to 1.1/1.3 with a restrained navigation label scale through shared tokens. Keep Playground standard and compact examples aligned with the consumer's md scale without changing generic ControlSurface sizing.
- bf1b739: Make primary and secondary buttons translucent with theme-specific frosted fills and backdrop blur, preserving ghost-button and disabled-link states.
- c95d08e: Add a large `UiBadge` size and show it in the Design Lab. Share one token-driven font family and weight across all sizes while retaining the existing size and spacing progression.
- bf1b739: Unify skeleton placeholders on a translucent neutral frosted material with background blur. Reuse ancestor Glass blur for nested placeholders to avoid hundreds of additional filters in dense grids. Keep reduced-transparency and forced-colors fallbacks opaque.
  
  Allow rectangular placeholders to honor custom heights below the text-line minimum while retaining a default height when none is supplied.
- c95d08e: Use circular stage markers and the shared info Badge for the current StepFlow status instead of a vertical accent inside its content card. Preserve step semantics, completion checks, custom status slots, and responsive layout.
- c95d08e: Replace native number-input spinners with token-driven chevron buttons in Vue and React. Preserve native numeric input, min/max/step constraints and form events; expose incrementLabel/decrementLabel for accessible localized labels.
- c95d08e: Keep tooltip backdrop blur fully applied from the first entrance frame by animating only the label and leaving the material sampling root clear.
- c95d08e: Match ControlSurface and Dock trailing-group side insets to standalone segmented controls. Derive horizontal clearance from the shared segmented inset and boundary while retaining embedded control height, vertical spacing, and typography.
- c95d08e: Render TooltipSurface's rounded body and downward pointer as one clipped Glass plate in browsers supporting CSS shape(). Share backdrop sampling and the existing refractive contour, removing the separate pointer fill and the rectangular shadow seam. Preserve pointer position, layout geometry, and opaque accessibility fallbacks.
  
  Release the veil entrance filter after playback so the unified plate can keep sampling the real background in gradient and neutral previews.
  
  Mask the filtered output to the rounded body and pointer so the empty strip beside the pointer cannot blur the surrounding backdrop, including the reduced-transparency preview.
  
  Use explicit horizontal and vertical mask coordinates so every mask tile retains its intended position and the right side remains fully covered.
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [c95d08e]
- Updated dependencies [a2439f4]
- Updated dependencies [c95d08e]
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
  - @neoverse-ui/motion@0.2.1

## Unreleased

- Restore the 0.1.0 Badge border, quiet tint and shared Glass shadow composition,
  with uniform geometry across variants and pastel light-mode fields.
- Keep text-only validation, terminal feedback and destructive menu items readable
  with the lighter semantic status palette.

## 0.2.0

### Minor Changes

- 5674b0f: Establish the 0.2.0 canonical design-system contracts.

  This release line intentionally removes compatibility APIs from 0.1.x: Motion uses semantic roles, Tokens use canonical component and typography namespaces, Glass is reduced to subtle/elevated/immersive, Vue removes UiGlassSurface and the glass-card preset, the Glass runtime drops historical aliases, and theme selection uses data-theme only.

  It also promotes the React adapter and Giscus theme packages to public package boundaries, adds first-class tokenized `UiTable` and `UiDisclosure` contracts across Vue and React, and includes the refined component, material, accessibility, and Design Lab contracts validated for the 0.2.0 migration.

  Motion now owns the shared enter/exit Presence engine and interruptible page View Transitions, including optional WebGL2 Particle Dissolve with capture/synthetic pipelines, crossfade fallback, and reduced-motion handling. Vue exposes `UiPresence`, `presence`, and `staggerStyle`; React exposes `UiPresence` and `useUiPresence`. Framework adapters share Motion presets and lifecycle cleanup rather than defining separate animation recipes.

### Patch Changes

- Updated dependencies [5674b0f]
  - @neoverse-ui/tokens@0.2.0
  - @neoverse-ui/motion@0.2.0
