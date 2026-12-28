# @neoverse-ui/overlay-runtime

[Chinese](README.zh-CN.md)

Framework-agnostic DOM runtime for Neoverse UI top-layer overlays.

It owns anchored positioning, Popover API fallback, scroll/resize tracking, and fallback light-dismiss behavior. Framework adapters remain responsible for component state, semantics, and focus policy.

## API

- Call `installCssZoomGeometry(window)` before mounting controls in embedded Chromium hosts. Only engines with legacy CSS zoom get viewport-normalized `Element` rectangles. Repeated calls are safe; standard engines keep both native methods.
- `resolveAnchoredPosition` computes viewport placement without DOM access.
- `positionAnchoredOverlay` updates the open panel's CSS custom properties.
- `showAnchoredOverlay` opens a panel, positions it, and installs tracking/dismiss handlers.
- Pass `contextMenu: { viewportInsets: { bottom: 96 } }` to reserve 96 CSS pixels at the bottom for a fixed bar. The optional `top`, `right`, `bottom` and `left` insets apply to both levels. `showContextSubmenu` tracks the second level next to its opener. Opening another context menu in the same document dismisses the previous one without returning focus to its trigger.
- `hideAnchoredOverlay` closes a panel and removes its handlers.
- `stopOverlayTracking` removes handlers for a captured panel during cleanup.
- `supportsPopover` and `isOverlayOpen` expose the native/fallback state checks.
- `getOverlayPhase(document)` reports `open` if any panel remains open, `exiting` while closed panels are still leaving, or `closed` when clear. It includes anchored portals, submenus and dialogs in that document.
- `await waitForOverlayExit(document, { signal })` gives a menu selection's controlled close one task to commit, then follows actual exit transitions. It resolves `closed` after the last exit, `open` for a retained or reopened panel, or `aborted` if the optional signal fires. Canceling a wait does not close panels or affect other callers. The application decides whether to start a page transition.
- `openOverlayWithMotion` and `refreshOverlayExit` drive shared-element reveals and exit resampling; `closeModalWithMotion`, `openModalWithFocusOrigin` and `ownsDocumentModalKeyboard` manage native modal dialogs.
- `installFocusModality`, `markPointerModality`, `markControlPointerFocus`, `isKeyboardModality`, `focusElement`, `installAnchoredPortalTabOrder` and `trapModalTabKey` share pointer/keyboard focus policy across adapters.
- `createImagePreviewHandoff`, `createDrawerController` and `bridgeAnchoredPortalScope` / `bridgeDialogMaterialScope` / `bridgePortalMaterialScope` support preview flights, drawers and material-scope bridging.
- `resolveCalendarWeekStart`, `calendarDateParts`, `calendarDateString`, `calendarDateBounds`, `calendarPeriodOptions`, `changeCalendarPeriod`, `clampCalendarDate`, `parseCalendarDate`, `focusCalendarChoice` and `navigateCalendarChoices` power the Date Picker grid; `filterComboboxOptions` and `filterCommandItems` provide optional option matching.

`AnchoredOverlayOptions` supplies the trigger and panel elements, their gap/position CSS variable names, optional width matching and placement, a fallback-open class, and an optional dismiss callback. It also accepts a cursor `point` anchor instead of `trigger`, `focusReturn`, `previousFocus`, `manual` popovers with `containedElements`, `topLayer: false` for document-layer panels, and an `onDismiss(reason)` callback. Placement is `auto | bottom-start | bottom | bottom-end | top-start | top | top-end | left-start | left-end | right-start | right-end`; auto can flip upward and all positions clamp to the viewport. The adapter owns panel visibility CSS and component state.

```ts
import { resolveAnchoredPosition } from '@neoverse-ui/overlay-runtime';

const position = resolveAnchoredPosition({
  trigger: { top: 10, right: 110, bottom: 50, left: 10, width: 100, height: 40 },
  overlayWidth: 200,
  overlayHeight: 100,
  viewport: { width: 800, height: 600 },
  gap: 8,
  placement: 'auto',
});
```

The runtime requires a browser DOM only for its element operations. Importing the package and using `resolveAnchoredPosition` is safe in a server consumer. Call cleanup with the captured mounted panel; do not rely on a framework ref still being populated after unmount. Controlled adapters must reconcile a dismiss request against the parent-owned open prop.
