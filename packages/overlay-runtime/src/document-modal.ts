function isTopmostDocumentModal(dialog: HTMLDialogElement): boolean {
  const dialogs = dialog.ownerDocument.querySelectorAll(
    'dialog.ui-dialog[open], .ui-drawer__host[data-open="true"] > dialog.ui-drawer[open]',
  );
  return dialogs.item(dialogs.length - 1) === dialog;
}

function hasOpenNestedPopover(dialog: HTMLDialogElement): boolean {
  return dialog.querySelector(':is(:popover-open, .ui-overlay-panel--fallback-open)') !== null;
}

/** Route modal keys to the active modal, not to a higher-layer external control. */
export function ownsDocumentModalKeyboard(dialog: HTMLDialogElement): boolean {
  const document = dialog.ownerDocument;
  return (
    dialog.open &&
    (document.activeElement === document.body || dialog.contains(document.activeElement)) &&
    isTopmostDocumentModal(dialog) &&
    !hasOpenNestedPopover(dialog)
  );
}

/** Keep a native modal in the top layer while its motion element fades out */
export function closeModalWithMotion(
  dialog: HTMLDialogElement,
  motionElement: HTMLElement = dialog,
): () => void {
  const closingAttribute = 'data-neoverse-closing';
  const wasInert = dialog.inert;
  let pending = true;
  dialog.setAttribute(closingAttribute, '');
  dialog.inert = true;

  function cancel() {
    if (!pending) return;
    pending = false;
    dialog.removeAttribute(closingAttribute);
    dialog.inert = wasInert;
  }

  function finish() {
    if (!pending) return;
    cancel();
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  // Resolve the closing styles before sampling the new opacity transition.
  void dialog.ownerDocument.defaultView?.getComputedStyle(motionElement).opacity;

  const fade = motionElement
    .getAnimations?.()
    .find(
      (animation) =>
        'transitionProperty' in animation && animation.transitionProperty === 'opacity',
    );
  if (fade) void fade.finished.then(finish, finish);
  else finish();
  return cancel;
}
