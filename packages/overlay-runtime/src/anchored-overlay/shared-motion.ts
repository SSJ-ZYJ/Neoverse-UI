import { measureOverlayViewport, resolveEffectiveScale } from './positioning.js';
import type { OverlayPoint } from './types.js';

type MotionSource = HTMLElement | OverlayPoint;
type SourceRect = Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>;
const sources = new WeakMap<HTMLElement, MotionSource>();
const slides = new WeakMap<HTMLElement, Animation>();
const pendingExits = new WeakMap<HTMLElement, () => void>();

function readSource(overlay: HTMLElement, source: MotionSource): SourceRect | undefined {
  if (!('getBoundingClientRect' in source)) {
    return { left: source.x, top: source.y, width: 0, height: 0 };
  }
  const document = overlay.ownerDocument;
  if (
    source.ownerDocument !== document ||
    !source.isConnected ||
    source === document.body ||
    source === document.documentElement ||
    overlay.contains(source)
  ) {
    return;
  }
  const rect = source.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) return rect;
}

function clearMotion(overlay: HTMLElement) {
  sources.delete(overlay);
  delete overlay.dataset.neoverseOverlayMotion;
  overlay.style.removeProperty('--neoverse-overlay-motion-translate');
  overlay.style.removeProperty('--neoverse-overlay-motion-clip');
}

// Align the largest common span with the nearest edge. A wide field can reveal
// the whole width of a narrow calendar without stretching it or pulling it sideways.
function revealAxis(start: number, size: number, source: number, span: number, zoom: number) {
  const visible = Math.min(size, span);
  const panelStart = Math.max(start, Math.min(source, start + size - visible));
  const sourceStart = Math.max(source, Math.min(start, source + span - visible));
  return {
    before: (panelStart - start) / zoom,
    after: (start + size - panelStart - visible) / zoom,
    travel: (sourceStart - panelStart) / zoom,
  };
}

function setEndpoint(overlay: HTMLElement, source: SourceRect): boolean {
  const { left, top, width, height, zoom } = measureOverlayViewport(overlay);
  if (width <= 0 || height <= 0) return false;
  const x = revealAxis(left, width, source.left, source.width, zoom);
  const y = revealAxis(top, height, source.top, source.height, zoom);
  overlay.style.setProperty('--neoverse-overlay-motion-translate', `${x.travel}px ${y.travel}px`);
  overlay.style.setProperty(
    '--neoverse-overlay-motion-clip',
    `inset(${y.before}px ${x.after}px ${y.after}px ${x.before}px round var(--neoverse-overlay-radius))`,
  );
  return true;
}

// An idle panel must not clip shadows or establish a clip for nested surfaces.
function releaseReveal(event: TransitionEvent) {
  const overlay = event.currentTarget as HTMLElement;
  if (
    event.target === overlay &&
    event.propertyName === 'clip-path' &&
    !event.pseudoElement &&
    overlay.dataset.neoverseOverlayMotion === 'shared'
  ) {
    delete overlay.dataset.neoverseOverlayMotion;
  }
}

/** Resample the original source so dismissal returns to its current position. */
export function refreshOverlayExit(overlay: HTMLElement): void {
  const source = sources.get(overlay);
  if (source === undefined) return;
  const rect = readSource(overlay, source);
  if (!rect) {
    clearMotion(overlay);
    return;
  }
  // The layout read in setEndpoint commits the open clip before dismissal.
  overlay.dataset.neoverseOverlayMotion = 'return';
  if (!setEndpoint(overlay, rect)) clearMotion(overlay);
}

function needsExitFallback(overlay: HTMLElement): boolean {
  const view = overlay.ownerDocument.defaultView;
  return (
    !!view &&
    !view.CSS?.supports('overlay: auto') &&
    overlay.classList.contains('nv-presence') &&
    !view.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/** The transition itself owns completion. A reopen revokes that exit's cleanup. */
function finishAfterFade(overlay: HTMLElement, restore: () => void, close?: () => void) {
  function finish() {
    if (pendingExits.get(overlay) !== restore) return;
    close?.();
    restore();
  }
  const fade = overlay
    .getAnimations?.()
    .find(
      (animation) =>
        'transitionProperty' in animation && animation.transitionProperty === 'opacity',
    );
  if (fade) void fade.finished.then(finish, finish);
  else finish();
}

/** Keep the box, not the open state, until the document panel has faded. */
function retainDisplay(overlay: HTMLElement) {
  const display = overlay.style.display;
  const manageInert = !overlay.inert && overlay.dataset.neoverseOverlayLayer !== 'document';
  overlay.style.display = getComputedStyle(overlay).display;
  if (manageInert) overlay.inert = true;
  function restore() {
    pendingExits.delete(overlay);
    overlay.style.display = display;
    if (manageInert) overlay.inert = false;
  }
  pendingExits.set(overlay, restore);
  return restore;
}

export function closeDocumentOverlayWithMotion(overlay: HTMLElement, openClass: string): void {
  const restore =
    overlay.classList.contains('nv-presence') &&
    !overlay.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? retainDisplay(overlay)
      : undefined;
  overlay.classList.remove(openClass);
  if (restore) finishAfterFade(overlay, restore);
}

/** A native light dismiss cannot be canceled once beforetoggle fires. On engines
 * without overlay transitions let the runtime dismiss while still in the top layer. */
export function showPopoverWithMotion(overlay: HTMLElement): void {
  if (overlay.matches(':popover-open')) return;
  if (overlay.popover === 'auto' && needsExitFallback(overlay)) {
    overlay.popover = 'manual';
    overlay.addEventListener('toggle', function restoreAuto() {
      if (overlay.matches(':popover-open')) return;
      overlay.removeEventListener('toggle', restoreAuto);
      if (overlay.popover === 'manual') overlay.popover = 'auto';
    });
  }
  overlay.showPopover();
}

export function hidePopoverWithMotion(overlay: HTMLElement): void {
  if (!overlay.matches(':popover-open') || pendingExits.has(overlay)) return;
  if (!needsExitFallback(overlay)) {
    overlay.hidePopover();
    return;
  }
  refreshOverlayExit(overlay);
  const manageInert = !overlay.inert;
  function restore() {
    pendingExits.delete(overlay);
    overlay.removeAttribute('data-neoverse-overlay-exit');
    if (manageInert) overlay.inert = false;
  }
  pendingExits.set(overlay, restore);
  overlay.setAttribute('data-neoverse-overlay-exit', '');
  if (manageInert) overlay.inert = true;
  finishAfterFade(overlay, restore, () => {
    if (overlay.matches(':popover-open')) overlay.hidePopover();
  });
}

function onBeforeToggle(event: Event) {
  if ((event as ToggleEvent).newState !== 'closed') return;
  const overlay = event.currentTarget as HTMLElement;
  if (pendingExits.has(overlay)) return;
  refreshOverlayExit(overlay);
  if (overlay.localName !== 'dialog' || !needsExitFallback(overlay)) return;

  // A nonmodal dialog closes synchronously. Preserve its layout across the
  // native open-attribute removal without delaying focus return.
  const restore = retainDisplay(overlay);
  queueMicrotask(() => {
    if (pendingExits.get(overlay) === restore) finishAfterFade(overlay, restore);
  });
}

/** Reposition without replaying presence. Retarget an active slide from its painted position. */
export function moveOverlayToPoint(
  overlay: HTMLElement,
  point: OverlayPoint,
  position: () => void,
): void {
  const previous = sources.get(overlay);
  if (
    previous === undefined ||
    'getBoundingClientRect' in previous ||
    (previous.x === point.x && previous.y === point.y)
  ) {
    position();
    return;
  }

  sources.set(overlay, point);
  const view = overlay.ownerDocument.defaultView;
  if (!view) {
    position();
    return;
  }
  const style = view.getComputedStyle(overlay);
  const time = style.getPropertyValue('--neoverse-motion-spatial-duration').trim();
  const duration = Number.parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
  const animate =
    Number.isFinite(duration) &&
    duration > 1 &&
    typeof overlay.animate === 'function' &&
    !view.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const from = animate ? overlay.getBoundingClientRect() : undefined;
  slides.get(overlay)?.cancel();
  slides.delete(overlay);
  position();
  if (from === undefined) return;

  const to = overlay.getBoundingClientRect();
  const zoom = resolveEffectiveScale(overlay);
  const x = (from.left - to.left) / zoom;
  const y = (from.top - to.top) / zoom;
  if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) return;
  slides.set(
    overlay,
    overlay.animate([{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], {
      composite: 'add',
      duration,
      easing: style.getPropertyValue('--neoverse-motion-spatial-easing').trim() || 'ease-out',
    }),
  );
}

/** Reveal and position the real panel, then start presence from the source rectangle. */
export function openOverlayWithMotion(
  overlay: HTMLElement,
  source: MotionSource | null | undefined,
  reveal: () => void,
  replay = false,
): void {
  slides.get(overlay)?.cancel();
  slides.delete(overlay);
  const rect =
    source != null &&
    overlay.classList.contains('nv-presence') &&
    !overlay.closest('[data-neoverse-motion-fallback="fade-only"]') &&
    !overlay.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? readSource(overlay, source)
      : undefined;
  if (rect === undefined || source == null) {
    if (overlay.localName === 'dialog') overlay.addEventListener('beforetoggle', onBeforeToggle);
    if (sources.has(overlay)) clearMotion(overlay);
    pendingExits.get(overlay)?.();
    reveal();
    return;
  }

  // A panel still departing already has a rendered frame to reverse from.
  const seed = replay || overlay.getClientRects().length === 0;
  // Repositioning an already settled submenu should not install a new clip.
  if (!seed && !overlay.dataset.neoverseOverlayMotion && sources.get(overlay) === source) {
    reveal();
    return;
  }
  overlay.dataset.neoverseOverlayMotion = seed ? 'prepare' : 'shared';
  pendingExits.get(overlay)?.();
  reveal();
  if (!setEndpoint(overlay, rect)) {
    clearMotion(overlay);
    return;
  }
  if (seed) {
    // Placement can force style resolution before the endpoint is known. Commit
    // the measured start frame without transitions before releasing it to CSS.
    void overlay.ownerDocument.defaultView?.getComputedStyle(overlay).clipPath;
    overlay.dataset.neoverseOverlayMotion = 'shared';
  }
  sources.set(overlay, source);
  overlay.addEventListener('beforetoggle', onBeforeToggle);
  overlay.addEventListener('transitionend', releaseReveal);
}
