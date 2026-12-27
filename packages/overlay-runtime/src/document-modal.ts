import {
  focusElement,
  installFocusModality,
  isKeyboardModality,
} from './anchored-overlay/focus-modality.js';
import { beginOverlayExit } from './anchored-overlay/overlay-exit.js';

/** Open a native modal and keep its initial focus aligned with the triggering input. */
export function openModalWithFocusOrigin(dialog: HTMLDialogElement): void {
  const document = dialog.ownerDocument;
  installFocusModality(document);
  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
  const active = document.activeElement;
  if (!isKeyboardModality(document) && active instanceof HTMLElement && dialog.contains(active)) {
    focusElement(active, { modality: 'pointer' });
  }
}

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
  completion?: Promise<unknown>,
  onFinish?: () => void,
): () => void {
  const document = dialog.ownerDocument;
  const closingAttribute = 'data-neoverse-closing';
  const wasInert = dialog.inert;
  const finishExit = beginOverlayExit(dialog);
  let pending = true;
  dialog.setAttribute(closingAttribute, '');
  dialog.inert = true;

  function cancel() {
    if (!pending) return;
    pending = false;
    document.removeEventListener('keydown', onClosingKeyDown, true);
    dialog.removeAttribute(closingAttribute);
    dialog.inert = wasInert;
    finishExit();
  }

  function finish() {
    if (!pending) return;
    cancel();
    onFinish?.();
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    const active = document.activeElement;
    // The browser restores the invoking control. Prevent a pointer dismissal
    // from bringing back the invoker's previous keyboard ring.
    if (
      !isKeyboardModality(document) &&
      active instanceof HTMLElement &&
      active !== document.body
    ) {
      focusElement(active, { modality: 'pointer' });
    }
  }

  function onClosingKeyDown(event: KeyboardEvent) {
    if (
      event.key !== 'Tab' ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const active = document.activeElement;
    if (active !== document.body && !dialog.contains(active)) return;
    // An inert modal still blocks the document. Close before the browser handles Tab.
    finish();
  }

  // Resolve the closing styles before sampling the new opacity transition.
  void document.defaultView?.getComputedStyle(motionElement).opacity;

  const fade = motionElement
    .getAnimations?.()
    .find(
      (animation) =>
        'transitionProperty' in animation && animation.transitionProperty === 'opacity',
    );
  if (fade || completion) {
    document.addEventListener('keydown', onClosingKeyDown, true);
    void Promise.allSettled([fade?.finished, completion]).then(finish);
  } else finish();
  return cancel;
}
