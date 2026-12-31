# Overlay Contract

Status: adopted

For custom controls that share the library's keyboard focus rings, call
`installFocusModality(document)` once in the application’s client entry.
The document listener handles primary pointer presses, including when a
focused control does not emit another focus event. Use
`:focus-visible:not(:where([data-neoverse-focus-origin='pointer']))` for custom
keyboard-only focus decoration. Do not blur the target: keyboard navigation,
modal focus restoration, and editable input feedback remain independent.

[Chinese](../zh-CN/architecture/overlay-contract.md)

Neoverse-UI uses one overlay contract for anchored UI. Popover, DropdownMenu, and anchored form panels share the same framework-agnostic positioning runtime and resolve their Overlay recipe from the local material scope.

## Runtime ownership

`@neoverse-ui/overlay-runtime` owns:

- trigger-relative viewport positioning,
- `auto`, `bottom-start`, `bottom`, `bottom-end`, `top-start`, `top`, `top-end`, `left-start`, `left-end`, `right-start`, and `right-end` placement,
- automatic upward flip when the lower viewport cannot fit an auto-placed panel,
- viewport clamping,
- CSS zoom compensation,
- optional trigger-width matching,
- scroll and resize tracking while a panel is open,
- geometry tracking for asynchronously resized content and trigger movement without scroll/resize,
- native Popover API detection,
- fixed-position fallback behavior when Popover is unavailable.

Framework adapters do not duplicate those algorithms.

The anchor and panel are measured in the panel's owning document. Resize, scroll,
and animation-frame tracking use that document's window, including when the
runtime is called from a parent window for a same-origin iframe. The configured
gap custom property accepts a CSS length, including calculated lengths and
viewport units. Percentages do not have a reference size in this contract.

While open, one animation frame samples the trigger's viewport rectangle and the
panel's layout dimensions. Only changed geometry requests a positioning write;
unchanged frames do not rewrite coordinates. This includes layout shifts and
translated ancestors, and preserves the existing CSS zoom and viewport clamping
rules. Closing, disabling, unmounting or disconnecting either element cancels the
frame and removes tracking/dismiss listeners. No document-wide mutation observer
or second positioning algorithm is installed. This does not add general rotated
or scaled containing-block support to the fallback contract.

## Top-layer behavior

Popover and DropdownMenu use native top-layer stacking and light dismiss where the browser can keep a closing panel in the top layer. Otherwise the runtime handles outside presses and Escape so the panel can finish its exit without dropping behind its ancestors. ContextMenu uses manual dismissal to include its submenu. Without the Popover API, the same positioning rules apply to a fixed panel in the document.

Select, Combobox, MultiSelect, and DatePicker use the document overlay layer in every browser. Their panels mount at the document body, stay above ordinary content but below higher floating chrome, and retain the invocation's material scope through the portal bridge. The shared runtime owns their positioning, outside dismissal, and focus.

SearchBox also uses the document overlay layer. Its filter group is fixed-positioned
but stays under the field in the DOM, so native filter controls retain their
form association and tab order. It opens below the full search field, matches
its width within viewport bounds, and flips above when needed.

A fixed panel in the document is not a top-layer element. Its layer token orders
panels within their stacking context; it cannot promote them above a sibling of
a lower ancestor context. This applies to every document-layer anchored panel.
Keep overlay-bearing ancestors out of lower stacking contexts where possible.
If a composition intentionally isolates its layers, keep the overlay-bearing
host unclipped and order it above the siblings it must cover. For inline
fallback panels, the host can use `:has(.ui-overlay-panel--fallback-open)`
to raise only the containing section while its panel is open. The runtime
does not reorder ancestor stacking contexts.

HoverCard deliberately uses the document overlay layer in every browser. It
teleports to the body and never calls `showPopover`, so a floating toolbar,
media player, toast, or modal surface at a higher layer still paints above it.
The card remains above ordinary page content, and the portal still escapes the
trigger's clipped or transformed ancestors. A HoverCard triggered from inside a
native modal or popover therefore needs that surface's own layer; the default
document layer sits below it.

### Layering diagnosis

An overlay that covers a floating toolbar instead of staying below it is a
layer-selection error, not a fill or shadow problem.

1. Read `panel.getAttribute('popover')` and `panel.matches(':popover-open')`.
   A top-layer panel is above every page `z-index`, so raising or lowering
   `--neoverse-overlay-layer` cannot change the result. Remove the top-layer
   path for the surface that must stay below floating chrome, or compose the
   card in that surface's own layer.
2. Compare `getComputedStyle(panel).zIndex` with the competing control's
   computed `z-index` and with the `--neoverse-layout-layer-*` tokens.
3. Call `document.elementsFromPoint(x, y)` at the overlap. The first entry is
   the painted top. A `pointer-events: none` element is absent from this list,
   so confirm decorative canvases separately.
4. If the panel should be above and is not, inspect the portal host and every
   ancestor stacking context; a `z-index` inside a lower context cannot escape
   it.
5. After changing the layer, confirm the material class remains
   (`material-role-overlay`) with its Glass filter and rim. Do not repair
   layering by making the overlay opaque or by removing its material.

Generic Aurora Glass material helpers must not replace runtime positioning with `position: relative`. Overlay panels and form popovers therefore own their positioning context directly.

A native top-layer element keeps its DOM ancestry. On a real portal, the shared
bridge mirrors the invocation's CSS-resolved material to the destination host,
including local overrides while open. The portaled host keeps its last resolved
material through exit. The bridge does not own or persist material preferences.
See [material scopes](material-standards.md#shared-material-selection).

The floating panel owns its narrow CSS glass rim in both layer modes. A rounded alpha mask limits the tier's backdrop brightness pass to the perimeter, with stronger coverage at the upper-left and lower-right. The panel retains its separate body blur. The shared WebGL canvas does not draw a second rim for these panels.

## Dismiss and focus

- Escape closes an open overlay. During input method editor (IME) composition, `UiDialog` leaves Escape to the IME without moving focus or requesting dismissal. After composition ends, Escape requests dismissal unless `closeOnEscape` is `false`.
- Native light dismiss closes an auto Popover when the user activates outside it.
- Escape and explicit item selection restore focus to the trigger. Escape alone does not add a keyboard ring to a pointer-opened trigger; keyboard navigation still shows the ring.
- A disabled trigger cannot open its panel.
- Controlled and uncontrolled framework state must behave equivalently; in Vue, an omitted Boolean `open` prop must remain `undefined` so it does not accidentally become a controlled `false`.

A dismiss is a request to change controlled `open`. After the parent update, adapters reconcile the real panel with the authoritative prop. If the parent keeps `open=true`, the panel remains open instead of leaving an expanded trigger next to a hidden panel. Native toggle events are reconciled through the same policy. Tracking and dismissal cleanup capture the mounted panel so unmounting does not depend on a ref that has already been cleared.

An animated native modal restores focus when it finishes closing. If the user
presses Tab or Shift+Tab during its exit, it closes immediately so the same
keystroke continues through the browser's normal focus order from the trigger.

### Waiting for an overlay to leave

Before taking a page snapshot, use `getOverlayPhase(document)` from
`@neoverse-ui/overlay-runtime` to distinguish `open`, `exiting`, and `closed`
anchored overlays. A logically closed menu can still be visible. From a
selection handler, `await waitForOverlayExit(document, { signal })` allows
the adapter to process dismissal, then waits for the last exit, including a
submenu. The result is `closed` when painting ends, `open` if a panel stays
open or reopens, or `aborted` if the optional signal is canceled. The caller
decides whether to capture; the runtime does not close a persistent panel.

## List row feedback

Combobox (including search suggestions), MultiSelect, and Select keep a tinted
row and a check mark on the chosen option. A separate wash follows keyboard
navigation in Combobox and MultiSelect, and Command highlights its current
result. In forced colors, virtual focus uses a system-colored outline. Row
feedback does not change the surface material, blur, or rim.

## Shared-element motion

Popover and DropdownMenu expand from their trigger's viewport rectangle and collapse back to it. A ContextMenu uses the invocation point; its submenu uses the parent row. Switching rows replays the entrance from the new row, but reactivating the same row does not restart it.

Select, Combobox, MultiSelect, DatePicker, and SearchBox use the same anchored
motion on the document layer. Panels expand from their anchor and collapse back
to it; SearchBox uses the full field, not the filter button. Reduced motion
skips the animated movement without changing placement, layering, or dismissal.

Dialog uses the element focused immediately before opening. Pass `motionSource` in Vue or React to use a different element, such as `event.currentTarget` from a pointer handler, or pass `null` to keep the default presence effect. This prop does not change where focus returns. The source is selected at open time and measured again on dismissal, so a moved trigger remains the destination. A hidden, disconnected, or missing source falls back to the default presence effect.

The live panel keeps its final layout and type size throughout the round trip. A rounded opening reveals it from the nearest part of the trigger, then closes toward the same source. A wide field never stretches a narrow calendar; a point menu reveals from the pointer without shrinking its labels. HoverCard uses the same motion. Reversing an unfinished transition continues from the visible frame. The clip clears at rest so shadows remain visible. No DOM clone or backdrop snapshot is needed. Reduced motion skips both the travel and the reveal.

Dialog uses its own translucent `--neoverse-dialog-background` fill over the scrim instead of the lighter-coverage overlay fill. `--neoverse-dialog-scrim` dims the surrounding page independently of that fill. The panel retains the elevated tier's blur and edge treatment.

The body scrolls into the panel gutters so shadows and focus rings have room to paint. The header and actions stay outside the scroll area. Forced colors remove the scroll fade.

Pass a localized `closeLabel` to `UiDialog` to put a close button beside the
title. It requests the same controlled close as Escape. Long titles wrap
beside it, and the footer remains optional. Without `closeLabel` there is no
extra close button.

Use `portalClass` in Vue or `portalClassName` in React to set motion variables
on the shared parent of one dialog's panel and backdrop. For example, inside
`@media (prefers-reduced-motion: no-preference)`, set
`--neoverse-motion-enter-duration`, `--neoverse-motion-enter-easing`,
`--neoverse-motion-exit-duration` and `--neoverse-motion-exit-easing` on
that class. Keep panel-only transforms on `class` or `className`.
Set `motionSource` to `null` to use the panel's presence transition instead
of movement from the trigger.

Modal scrims dim the page without changing its backdrop filters. Glass surfaces behind dialogs, drawers, command palettes and image previews keep sampling through dismissal, including while a photo returns behind a floating header.

A visible dialog masks the Glass edges of controls behind it, even when the dialog fades in without moving. Its own controls retain local rims. Dismissal restores the uncovered page edges.

Use `UiButton variant="danger"` for destructive confirmations such as Delete. Ordinary confirmations retain `primary`; a dialog's `alertdialog` role does not set action colors.

## Toast

Change `resetKey` for each new announcement, even when `message` is identical.
An open Toast restarts its timeout without remounting. Hover and focus still
pause dismissal; `duration={0}` keeps the Toast open.

For a single action, set `presentation="action-only"` and supply its accessible
button text as `message`. Handle `@action` in Vue or `onAction` in React.
The caller controls dismissal. This presentation has no status icon, dismiss
button, or timeout by default.

## Image preview

When a pointer opens the preview from a thumbnail button, closing the preview
returns focus to that button even in browsers that do not focus it on click.
Keyboard activation retains the original focus return target.

The photo scales uniformly in both directions. When the thumbnail and preview have different proportions, the thumbnail bounds crop the photo rather than stretching it.

Set `origin`, `src`, and `open` together. The dialog takes focus immediately;
the thumbnail transition waits for the current image's dimensions. Closing,
replacing the image, or unmounting invalidates the pending measurement. The
native dialog occludes background Glass edges through the return transition;
no caller-supplied occlusion marker is needed.

The image is centered in the full viewport. The toolbar and caption float over the image, so a zoomed photo can extend to the bottom edge. Drag or scroll beside the toolbar to pan or zoom.

The background document stays locked to its scroll position until the native dialog closes, including while the photo returns to the thumbnail.

`UiImagePreview` uses a native modal dialog. Pass the rendered thumbnail element as `origin` to move the live preview image between the thumbnail and the modal in both directions, retaining the thumbnail crop at the handoff. The scrim and theme-aware Glass toolbar fade separately from the moving image. The toolbar uses the active theme's tint, foreground and control feedback without adding a second scrim. Click empty canvas to dismiss; image presses and drag gestures do not dismiss. With no visible thumbnail the preview keeps a centered fade and scale. Zoom steps from the toolbar, keyboard, wheel, and double click ease between scales; dragging and pinching track the pointer without easing. Enabled toolbar buttons show press feedback without changing their hit area. Reduced motion removes the transitions and press scaling but keeps the pressed color.

## Command palette

`UiCommand` focuses its search field on open. The panel fades and slides down a short distance, then returns along the same path. The scrim fades separately. Selection, Escape, the close button, and the scrim request dismissal. Enabled options and the close button change their background on press without resizing their text, icons, or hit areas. Reduced motion skips the transitions but keeps the pressed color.

Filtering transitions the results inside the open panel. Typing and keyboard
navigation use the current results immediately, including when a search
returns no matches. Reduced motion skips the results transition.

The default search matches the command's label, description, group, and
keywords by case-insensitive substring. Pass `filterItem(item, query)` to
replace that predicate. The callback receives the nonempty, trimmed query
with its original casing; an empty query lists all commands.

## Tooltip surface

Use `useAnchoredTooltip()` with `UiTooltipSurface` for a noninteractive hint.
Bind `triggerProps` to one or more focusable elements and `tooltipProps` to one
surface in the same document. The hook adds `role="tooltip"` and associates the
surface with the active trigger without replacing existing `aria-describedby`
IDs. Keep an accessible name on each trigger. For links or other interactive
content inside the overlay, use `UiHoverCard` instead.

```vue
<script setup lang="ts">
import { UiTooltipSurface, useAnchoredTooltip } from '@neoverse-ui/vue';

const { activeTrigger, triggerProps, tooltipProps } = useAnchoredTooltip();
</script>

<template>
  <button v-bind="triggerProps" type="button" data-hint="Select a file first" aria-disabled="true">
    Export
  </button>
  <UiTooltipSurface v-bind="tooltipProps">{{ activeTrigger?.dataset.hint }}</UiTooltipSurface>
</template>
```

```tsx
import { UiTooltipSurface, useAnchoredTooltip } from '@neoverse-ui/react';

function ExportAction() {
  const { triggerProps, tooltipProps } = useAnchoredTooltip();
  return (
    <>
      <button {...triggerProps} type="button" aria-disabled="true">Export</button>
      <UiTooltipSurface {...tooltipProps}>Select a file first</UiTooltipSurface>
    </>
  );
}
```

`activeTrigger` is the current element or `null` (a shallow ref in Vue).
Pointer entry or focus shows the hint. Leaving a focused trigger keeps it
visible; blur, Escape and `dismiss()` hide it without moving focus. Touch
entry alone does not open it. An `aria-disabled` control can explain why an
action is unavailable; a natively disabled button cannot receive keyboard focus.

The surface follows scrolling, layout shifts and size changes. It wraps within
the viewport and clipping ancestors, preferring the space above the trigger and
flipping below when needed. A short scrollport with no room on either side
permits vertical placement outside the scrollport. The hint closes when the
trigger scrolls out of view or neither side fits the viewport. A manual popover
escapes clipping in supporting browsers. For the fixed fallback inside a
transformed or clipped host, put the surface in a body portal (`Teleport` in
Vue, `createPortal` in React).

`data-neoverse-overlay-side` reports `top` or `bottom`. The hook supplies
`--neoverse-tooltip-anchor-x`, the trigger center measured from the left of
the surface in local CSS pixels. `--ui-tooltip-arrow-left` controls the
pointer center. Near an edge, the corners and pointer base narrow to keep
the tip aligned with small triggers. No consumer measurements are needed.
Without the hook, `UiTooltipSurface` paints
immediately with a centered bottom pointer; the caller owns positioning,
visibility and accessibility associations.

For an optional entrance, apply the [shared Motion `fade` preset](../../packages/motion/README.md#presence-engine)
to a child that contains the label, for example with `class="nv-appear"`
(`className` in React) and `data-neoverse-motion="fade"`. Keep opacity and
filter animations off the tooltip root so the backdrop filter can sample
the actual background from the first frame.

## Drawer

`UiDrawer` renders a controlled edge panel using `open` (default `false`).
Bind `v-model:open` in Vue or `open` and `onOpenChange` in React. Supply
`aria-label` or `aria-labelledby` and put the drawer controls and content in
the default slot or `children`. `side` accepts `left` (default) and `right`.

With `modal` (default `true`), Drawer mounts at the document root in the same
`--neoverse-layout-layer-modal` layer as Dialog. This keeps it above ordinary
page overlays without covering higher-layer controls such as browser extension
toolbars. The topmost document modal traps Tab and restores focus to the
previously focused element on close. Escape and activating the scrim request
closure; set `closeOnOutside` to `false` to disable scrim dismissal. The drawer
remains open until the caller updates `open`.

Set `modal` to `false` for an inline panel, such as persistent navigation on a
wide screen. Inline panels stay in layout and do not capture or move focus on
open. A `width` CSS length overrides the default modal width. Modal placement
uses the `--neoverse-drawer-width` and `--neoverse-drawer-inset` tokens and
respects reduced-motion and reduced-transparency preferences.

## Popover

`UiPopover` exposes a button trigger and a `role="dialog"` panel. The caller provides the accessible label for the dialog content. Popover does not impose menu semantics or focus trapping.

The trigger is a shared button. `triggerVariant` selects its variant and defaults to `secondary`, so existing consumers keep the same trigger classes. `ghost` reuses the shared ghost button classes: transparent chrome with the standard hover and press washes, for triggers that sit inside ghost chrome such as a page header. `UiDropdownMenu` exposes the same option with the same default.

The trigger's `aria-controls` references the panel's generated ID, including while
closed. Vue and React use their own SSR-stable `useId`; multiple instances receive
distinct IDs and hydration/open/close cycles retain the association. IDs are
internal implementation details, so consumers must not depend on their format.

## DropdownMenu

`UiDropdownMenu` exposes:

- `aria-haspopup="menu"` on the trigger,
- `aria-controls` referencing an SSR-stable panel ID, with the same lifetime rules as Popover,
- `role="menu"` on the panel,
- native button menu items with `role="menuitem"`,
- ArrowUp / ArrowDown wrapping,
- Home / End navigation,
- disabled-item skipping,
- first-enabled-item focus on open (suppressing visual focus rings on pointer open until keyboard navigation begins),
- single-Tab exit out of the menu (`tabindex="-1"` on menu items and listbox options),
- close + trigger focus restoration after selection.

## Select reuse

`UiSelect` keeps its existing combobox/listbox contract, but its panel positioning and tracking are delegated to the same overlay runtime. Select must not reintroduce an independent fixed/absolute positioning implementation.

## Validation

The contract is covered at three levels:

1. runtime unit tests for placement, flip, clamp, and oversized panels;
2. Vue/React component contract tests for roles, attributes, and disabled state;
3. Playwright browser tests for real Popover behavior, Escape, light dismiss, focus restoration, keyboard navigation, viewport containment, and higher chrome overlapping a form panel.

Dedicated interaction tests also disable `HTMLElement.prototype.showPopover` / `hidePopover` before mounting the Vue/React fixtures, forcing the fixed-position fallback rather than relying on the browser's default support. Additional controlled/readonly/reset scenarios are opt-in through `contract-fixtures=1`; they do not alter the default Design Lab layout.

`tests/e2e/overlays/overlays.spec.ts` covers trigger translation, async content growth,
zoom, ID associations, dismissal, focus return, viewport containment and
cancellation on disable/unmount.
Both adapters additionally render server markup and hydrate it in their
`overlay-hydration.test` suites; these are DOM hydration checks, not assistive
technology acceptance. The cross-browser configuration also selects the tracking,
audit, form semantics/behavior and overlay regression suites alongside its
existing interaction suites.

## Cursor-anchored menus

`AnchoredOverlayOptions` accepts either a `trigger` element or a `point`. A point is a zero-size
rect, so a cursor menu reuses the same flip, viewport clamp and zoom compensation; `placement: 'auto'`
still opens below the pointer and flips above when the lower viewport cannot fit the panel. `trigger`
is optional, and `focusReturn` names the element that receives focus when a point-anchored overlay
closes, because a cursor open has no trigger to return to. `previousFocus` reports the element that
held focus before the panel opened, which the adapter records at show time.

A closed manual popover keeps keyboard focus inside itself in Firefox: the engine only drops focus on
its own schedule, leaving a menu row focused in a hidden surface. Chromium and WebKit move focus out
during `hidePopover()`. A manual overlay is the case where the runtime already owns dismissal, so it
owns the matching focus release: `hideAnchoredOverlay` returns focus to `focusReturn`, then
`trigger`, then `previousFocus`, and blurs the closed row when no owner exists. Light-dismissed
overlays leave focus to the engine.

The fallback containing-block correction reads the panel's own layout box. A panel that has not been
laid out reports an all-zero rect, which would turn the correction into a duplicate offset, so the
correction is skipped in that case. Native popovers are unaffected.

`UiContextMenu` is the adapter for this path. It renders `role="menu"` with `menuitem`,
`menuitemradio` and `menuitemcheckbox` rows, separators and headings, and reuses the DropdownMenu
keyboard contract: ArrowUp/ArrowDown wrapping, Home/End, disabled-item skipping, first-enabled-item
focus on open, Escape and selection closing the panel, and focus restoration. Dismissal reasons stay
`escape` and `outside`; a cursor menu has no trigger, so only the document listeners apply.

A new `point` moves an already-open context menu from its current on-screen position without closing it or replaying the entrance. An additional move can redirect an in-progress slide. The placement rules still apply, and reduced motion repositions immediately. The menu dismisses on an outside secondary click only if no context menu handler claims that event with `preventDefault()`.

`data-neoverse-overlay-side` records which side (`top`, `bottom`, `left`, or `right`) the panel opened on. A cursor menu without measured shared-element geometry uses the opposite edge as its presence origin. All overlay panels (`UiPopover`, `UiDropdownMenu`, `UiContextMenu`, `.ui-context-menu__submenu`, `UiSelect` popovers, and `UiDialog`) share the same `.ui-overlay-panel` typography (`body-sm`), `material-glass-elevated` optical surface with unobstructed directional Glass rim lighting, and `control-feedback` row hover states; modal dialogs stay at `--neoverse-layout-layer-modal` (`show()` + `.ui-dialog__backdrop` scrim transition and scoped Tab trapping) so higher-layer browser extension overlays remain unobstructed above them, while exposing `size` (`sm`, `md`, `lg`) and `role` (`dialog`, `alertdialog`) options.

A row with `children` opens a submenu on click, hover or ArrowRight, and ArrowLeft
returns focus to the parent row. The submenu is a second `popover="manual"` in the
top layer beside the panel, so the parent rows stay visible and the panel keeps its
width. The adapter registers the column with `containedElements` so a pointer press
inside it does not dismiss the parent. Both surfaces dismiss together.

Pass `viewportInsets` to `UiContextMenu` to reserve space for fixed chrome.
The optional `top`, `right`, `bottom`, and `left` values are physical CSS
pixels in addition to the normal viewport gutter. Both panels flip, clamp,
and scroll within the remaining rectangle.

A secondary click inside either panel stays inside the menu and does not
activate a row. Opening another `UiContextMenu` in the same document requests
closure of the previous instance without returning focus to its old target.
An unhandled secondary click outside still allows the browser menu.

The expanded parent row keeps the regular hover wash when the pointer moves into the submenu. The open state does not add a second background beneath that wash.

The column overlaps the panel edge instead of merely touching it. The submenu
paints above the parent rim at the seam, leaving the uncovered perimeter visible.

`autoFocus` defaults to true. A pointer open passes `false` so the region keeps focus and an editor
keeps its selection highlight; arrow keys then enter the panel at its first or last row. A keyboard
open moves focus into the panel immediately.

Any new anchored overlay primitive should reuse this runtime before adding a new positioning implementation.
