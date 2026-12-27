import { focusElement } from './focus-modality.js';
import { isOverlayOpen, supportsPopover } from './popover-state.js';
import type { AnchoredOverlayOptions } from './types.js';

const openOverlays = new WeakMap<Document, Set<AnchoredOverlayOptions>>();

/** Include document portals and custom fallback classes without searching for their panels */
export function hasOpenAnchoredOverlay(document: Document): boolean {
  const overlays = openOverlays.get(document);
  if (!overlays) return false;
  for (const { overlay, fallbackOpenClass } of overlays) {
    if (overlay.isConnected && isOverlayOpen(overlay, fallbackOpenClass)) return true;
  }
  return false;
}

export function installDismiss(
  options: AnchoredOverlayOptions,
  hideAnchoredOverlay: (options: AnchoredOverlayOptions) => void,
): () => void {
  // A cursor-anchored menu has no trigger element; the panel and its caller's
  // region own dismissal, so only the document listeners apply.
  const anchor = options.trigger;
  const cursorMenu =
    options.contextMenu !== undefined || (options.manual === true && options.point !== undefined);
  const document = options.overlay.ownerDocument ?? globalThis.document;
  const view = document.defaultView;
  const overlays = openOverlays.get(document) ?? new Set<AnchoredOverlayOptions>();
  openOverlays.set(document, overlays);
  // Only an actual context menu open claims the previous menu. A canceled
  // contextmenu event alone could be a move or an unrelated consumer action.
  if (options.contextMenu) {
    for (const peer of overlays) {
      if (!peer.contextMenu || peer.overlay === options.overlay) continue;
      const { focusReturn: _target, previousFocus: _previous, ...outgoing } = peer;
      hideAnchoredOverlay(outgoing);
      peer.onDismiss?.('outside');
    }
  }
  overlays.add(options);

  // Portal children retain the relationship to the panel that owns their trigger.
  const inOwnedOverlay = (target: Node, includeTrigger: boolean): boolean => {
    for (const child of overlays) {
      if (
        child !== options &&
        child.trigger !== undefined &&
        options.overlay.contains(child.trigger) &&
        isOverlayOpen(child.overlay, child.fallbackOpenClass) &&
        (child.overlay.contains(target) || (includeTrigger && child.trigger.contains(target)))
      )
        return true;
    }
    return false;
  };
  let secondaryPress = false;
  const isInside = (target: Node): boolean => {
    if (options.overlay.contains(target) || anchor?.contains(target) === true) return true;
    for (const element of options.containedElements?.() ?? []) {
      if (element?.contains(target) === true) return true;
    }
    return inOwnedOverlay(target, false);
  };
  const dismissOutside = () => {
    hideAnchoredOverlay(options);
    options.onDismiss?.('outside');
  };
  const onPointerDown = (event: PointerEvent) => {
    // Let the target's contextmenu handler claim a secondary click first.
    secondaryPress = cursorMenu && event.button === 2;
    if (secondaryPress) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (isInside(target)) return;
    dismissOutside();
  };
  const endSecondaryPress = () => {
    secondaryPress = false;
  };
  const onContextMenu = (event: Event) => {
    endSecondaryPress();
    if (!event.defaultPrevented && event.target instanceof Node && !isInside(event.target)) {
      dismissOutside();
    }
  };

  // Native popovers dismiss on light-dismiss interactions (outside pointer
  // input, Escape) but Chromium keeps an open popover when keyboard focus
  // walks out of the panel. The fallback path has no dismissal at all. Both
  // modes need this focusout handler to satisfy the APG menu/listbox pattern.
  //
  // Only a focus change that lands on another element counts: pointer-driven
  // dismissal already ran through onPointerDown/was accepted by the parent,
  // and re-firing here would double-count a single dismiss request.
  const onFocusOut = (event: FocusEvent) => {
    if (secondaryPress) return;
    if (!isOverlayOpen(options.overlay, options.fallbackOpenClass)) return;
    const next = event.relatedTarget;
    if (!(next instanceof Node)) return;
    if (isInside(next)) return;
    dismissOutside();
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
    if (event.target instanceof Node && inOwnedOverlay(event.target, true)) return;
    if (!isOverlayOpen(options.overlay, options.fallbackOpenClass)) return;
    event.preventDefault();
    hideAnchoredOverlay(options);
    focusElement(options.focusReturn ?? anchor, { preventScroll: true });
    options.onDismiss?.('escape');
  };

  if (
    options.manual === true ||
    !supportsPopover(options.overlay) ||
    options.overlay.popover === 'manual'
  ) {
    document.addEventListener('pointerdown', onPointerDown, true);
  }
  if (cursorMenu) {
    document.addEventListener('pointerup', endSecondaryPress, true);
    document.addEventListener('pointercancel', endSecondaryPress, true);
    view?.addEventListener('contextmenu', onContextMenu);
  }
  document.addEventListener('focusout', onFocusOut, true);
  document.addEventListener('keydown', onKeydown, true);
  return () => {
    overlays.delete(options);
    document.removeEventListener('pointerdown', onPointerDown, true);
    if (cursorMenu) {
      document.removeEventListener('pointerup', endSecondaryPress, true);
      document.removeEventListener('pointercancel', endSecondaryPress, true);
      view?.removeEventListener('contextmenu', onContextMenu);
    }
    document.removeEventListener('focusout', onFocusOut, true);
    document.removeEventListener('keydown', onKeydown, true);
  };
}
