const installedDocuments = new WeakSet<Document>();
const modalityByDocument = new WeakMap<Document, 'pointer' | 'keyboard'>();
const pointerTargets = new WeakMap<Document, WeakRef<EventTarget>>();
const managedPointerOrigin = new WeakSet<HTMLElement>();

const modifierKeys = new Set(['Shift', 'Control', 'Alt', 'Meta']);
const focusableSelector = [
  'a[href]',
  'button:not(:disabled)',
  'input:not([type="hidden"]):not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const pointerRingControl = [
  'button',
  'a[href]',
  'summary',
  'select',
  'input:is([type="button"], [type="checkbox"], [type="radio"], [type="range"], [type="reset"], [type="submit"])',
  '[role="button"]',
  '[role="tab"]',
  '[role^="menuitem"]',
  '[role="option"]',
  '[tabindex]',
].join(', ');
const editingTarget =
  'textarea, input:not([type="button"], [type="checkbox"], [type="radio"], [type="range"], [type="reset"], [type="submit"]), [role="textbox"]';

function canSuppressNativePointerRing(target: Element | null): target is HTMLElement {
  return Boolean(
    target?.matches?.(pointerRingControl) &&
      !target.matches(editingTarget) &&
      !(target as HTMLElement).isContentEditable,
  );
}

type FocusVisibleOptions = FocusOptions & { focusVisible?: boolean };

/** Tracks whether the latest user input in `ownerDocument` came from a pointer or keyboard. */
export function installFocusModality(ownerDocument: Document | null | undefined): void {
  if (!ownerDocument || installedDocuments.has(ownerDocument)) return;
  installedDocuments.add(ownerDocument);

  ownerDocument.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return;
      modalityByDocument.set(ownerDocument, 'pointer');
      if (event.target) pointerTargets.set(ownerDocument, new WeakRef(event.target));
      // A primary pointer press can leave the same control focused, including
      // a press on non-focusable content inside a modal. No focusout will fire.
      const active = ownerDocument.activeElement;
      if (canSuppressNativePointerRing(active)) suppressPointerRing(active);
    },
    true,
  );

  ownerDocument.addEventListener('pointercancel', () => pointerTargets.delete(ownerDocument), true);

  ownerDocument.addEventListener(
    'keydown',
    (event) => {
      // Escape can dismiss a pointer-opened surface without starting keyboard navigation.
      if (event.key === 'Escape' || modifierKeys.has(event.key)) return;
      modalityByDocument.set(ownerDocument, 'keyboard');
      pointerTargets.delete(ownerDocument);
      const active = ownerDocument.activeElement as HTMLElement | null;
      if (active !== null && managedPointerOrigin.has(active)) {
        if (typeof active.removeAttribute === 'function') {
          active.removeAttribute('data-neoverse-focus-origin');
        }
        managedPointerOrigin.delete(active);
      }
    },
    true,
  );

  ownerDocument.addEventListener(
    'focusout',
    (event) => {
      const target = event.target as HTMLElement | null;
      if (target !== null && managedPointerOrigin.has(target)) {
        if (typeof target.removeAttribute === 'function') {
          target.removeAttribute('data-neoverse-focus-origin');
        }
        managedPointerOrigin.delete(target);
      }
    },
    true,
  );
}

/** Consume the latest primary press so a later programmatic open cannot reuse it */
export function takePointerTarget(document: Document): Node | undefined {
  const target = pointerTargets.get(document)?.deref();
  if (!target) return;
  pointerTargets.delete(document);
  const view = document.defaultView;
  if (view && target instanceof view.Node) return target;
}

/** Records a pointer interaction synchronously before a synthetic click or toggle fires. */
export function markPointerModality(ownerDocument: Document | null | undefined): void {
  if (!ownerDocument) return;
  installFocusModality(ownerDocument);
  modalityByDocument.set(ownerDocument, 'pointer');
}

function suppressPointerRing(target: HTMLElement): void {
  target.setAttribute?.('data-neoverse-focus-origin', 'pointer');
  managedPointerOrigin.add(target);
}

/** Clears a stale keyboard focus ring without changing the control's native focus. */
export function markControlPointerFocus(
  event: Pick<PointerEvent, 'button' | 'currentTarget'>,
): void {
  if (event.button !== 0) return;
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) return;
  const doc = target.ownerDocument;
  markPointerModality(doc);
  // Clicking an already-focused control does not dispatch a new focus event,
  // so the browser can retain its previous keyboard :focus-visible state.
  if (doc.activeElement === target) suppressPointerRing(target);
}

/** Reports whether focus moves in `ownerDocument` should show keyboard focus indicators. */
export function isKeyboardModality(ownerDocument: Document | null | undefined): boolean {
  if (!ownerDocument) return true;
  return modalityByDocument.get(ownerDocument) !== 'pointer';
}

/** Focuses `target` while aligning `data-neoverse-focus-origin` and `focusVisible` with input modality. */
export function focusElement(
  target: HTMLElement | null | undefined,
  options: { preventScroll?: boolean; modality?: 'auto' | 'keyboard' | 'pointer' } = {},
): void {
  if (!target || target.isConnected === false || typeof target.focus !== 'function') return;
  const doc = target.ownerDocument;
  if (doc && typeof doc.addEventListener === 'function') installFocusModality(doc);
  const modality =
    options.modality === 'keyboard' || options.modality === 'pointer'
      ? options.modality
      : isKeyboardModality(doc)
        ? 'keyboard'
        : 'pointer';

  if (modality === 'pointer') {
    suppressPointerRing(target);
  } else if (managedPointerOrigin.has(target) && typeof target.removeAttribute === 'function') {
    target.removeAttribute('data-neoverse-focus-origin');
    managedPointerOrigin.delete(target);
  }

  target.focus({
    preventScroll: options.preventScroll ?? true,
    focusVisible: modality === 'keyboard',
  } as FocusVisibleOptions);
}

function isTabbable(element: HTMLElement, view: Window | null): boolean {
  if (element.tabIndex < 0 || element.hasAttribute('disabled')) return false;
  if (element.closest('[hidden], [inert], [aria-disabled="true"]')) return false;
  const style = view?.getComputedStyle(element);
  return style === undefined || (style.display !== 'none' && style.visibility !== 'hidden');
}

/** Preserve the trigger-relative Tab order of a non-modal panel mounted in a portal. */
export function installAnchoredPortalTabOrder(
  trigger: HTMLElement,
  panel: HTMLElement,
  onTabOut: () => void,
): () => void {
  const doc = panel.ownerDocument;
  function edge(last: boolean) {
    let result: HTMLElement | undefined;
    let order = last ? -Infinity : Infinity;
    for (const element of panel.querySelectorAll<HTMLElement>(focusableSelector)) {
      if (!isTabbable(element, doc.defaultView) || element.getClientRects().length === 0) continue;
      // Positive tabindex comes before the natural DOM order.
      const index = element.tabIndex || Infinity;
      if (result === undefined || (last ? index >= order : index < order)) {
        result = element;
        order = index;
      }
    }
    return result;
  }
  function onTriggerKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Tab' || event.shiftKey || event.defaultPrevented) return;
    const first = edge(false);
    if (!first) return;
    event.preventDefault();
    focusElement(first, { modality: 'keyboard' });
  }
  function onPanelKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Tab' || event.defaultPrevented) return;
    if (doc.activeElement !== edge(!event.shiftKey)) return;
    focusElement(trigger, { modality: 'keyboard' });
    if (event.shiftKey) event.preventDefault();
    // The default Tab action now continues from the trigger, not the portal.
    else onTabOut();
  }
  trigger.addEventListener('keydown', onTriggerKeyDown);
  panel.addEventListener('keydown', onPanelKeyDown);
  return () => {
    trigger.removeEventListener('keydown', onTriggerKeyDown);
    panel.removeEventListener('keydown', onPanelKeyDown);
  };
}
/** Keeps `Tab` and `Shift+Tab` inside a non-top-layer modal dialog container. */
export function trapModalTabKey(event: KeyboardEvent, container: HTMLElement): boolean {
  if (event.key !== 'Tab' || event.defaultPrevented) return false;
  const view = container.ownerDocument.defaultView;
  const tabbables = Array.from(container.querySelectorAll<HTMLElement>(focusableSelector)).filter(
    (element) => isTabbable(element, view),
  );
  const active = container.ownerDocument.activeElement;
  if (tabbables.length === 0) {
    event.preventDefault();
    focusElement(container, { modality: 'keyboard' });
    return true;
  }

  const first = tabbables[0] as HTMLElement;
  const last = tabbables[tabbables.length - 1] as HTMLElement;
  const focused =
    active !== null && typeof (active as HTMLElement).focus === 'function'
      ? (active as HTMLElement)
      : null;
  if (focused === null || !container.contains(focused) || focused === container) {
    event.preventDefault();
    focusElement(event.shiftKey ? last : first, { modality: 'keyboard' });
    return true;
  }
  if (event.shiftKey && focused === first) {
    event.preventDefault();
    focusElement(last, { modality: 'keyboard' });
    return true;
  }
  if (!event.shiftKey && focused === last) {
    event.preventDefault();
    focusElement(first, { modality: 'keyboard' });
    return true;
  }
  return false;
}
