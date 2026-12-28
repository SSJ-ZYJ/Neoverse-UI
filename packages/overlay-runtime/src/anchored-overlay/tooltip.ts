import { bridgePortalMaterialScope } from '../material-scope.js';
import { isOverlayOpen, supportsPopover } from './popover-state.js';
import { positionAnchoredOverlay } from './positioning.js';
import { startOverlayTracking, stopOverlayTracking } from './tracking.js';
import type { AnchoredOverlayOptions } from './types.js';

const fallbackOpenClass = 'ui-tooltip-surface--open';
type Trigger = HTMLElement | null;

/** Share one noninteractive tooltip across any number of focusable triggers */
export function createAnchoredTooltip(
  id: string,
  setTrigger: (update: (current: Trigger) => Trigger) => void,
) {
  function show(event: { currentTarget: EventTarget | null; pointerType?: string }) {
    const trigger = event.currentTarget as HTMLElement;
    if (event.pointerType === 'touch' || trigger.matches(':disabled')) return;
    setTrigger(() => trigger);
  }

  function leave(event: Pick<Event, 'currentTarget'>) {
    const trigger = event.currentTarget as HTMLElement;
    if (trigger.ownerDocument.activeElement !== trigger) blur(event);
  }

  function blur(event: Pick<Event, 'currentTarget'>) {
    const trigger = event.currentTarget;
    setTrigger((current) => (current === trigger ? null : current));
  }

  function dismiss() {
    setTrigger(() => null);
  }

  function mount(trigger: HTMLElement) {
    const document = trigger.ownerDocument;
    const view = document.defaultView;
    const overlay = document.getElementById(id);
    if (!view || !overlay || !trigger.isConnected) {
      dismiss();
      return;
    }

    // Keep the native ancestry by default. A body portal is useful when the
    // fixed-position fallback would otherwise be clipped by a transformed host.
    const stopBridge =
      overlay.parentElement === document.body && bridgePortalMaterialScope(trigger, overlay);
    const native = supportsPopover(overlay);
    if (native) overlay.showPopover();
    else overlay.classList.add(fallbackOpenClass);

    const description = trigger.getAttribute('aria-describedby');
    const ownsDescription = !description?.split(/\s+/).includes(id);
    if (ownsDescription) {
      trigger.setAttribute('aria-describedby', description ? `${description} ${id}` : id);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
      event.preventDefault();
      dismiss();
    }
    view.addEventListener('keydown', onKeyDown, true);

    const options: AnchoredOverlayOptions = {
      overlay,
      trigger,
      fallbackOpenClass,
      leftVariable: '--neoverse-overlay-left',
      topVariable: '--neoverse-overlay-top',
      gapVariable: '--neoverse-overlay-gap',
      tooltip: { onHidden: dismiss },
    };
    positionAnchoredOverlay(options);
    startOverlayTracking(options);
    return () => {
      view.removeEventListener('keydown', onKeyDown, true);
      stopOverlayTracking(overlay);
      if (stopBridge) stopBridge();
      if (native) {
        if (isOverlayOpen(overlay, fallbackOpenClass)) overlay.hidePopover();
      } else overlay.classList.remove(fallbackOpenClass);
      if (!ownsDescription) return;
      const remaining = trigger
        .getAttribute('aria-describedby')
        ?.split(/\s+/)
        .filter((value) => value !== id);
      if (remaining?.length) trigger.setAttribute('aria-describedby', remaining.join(' '));
      else trigger.removeAttribute('aria-describedby');
    };
  }

  return {
    show,
    leave,
    blur,
    dismiss,
    mount,
    tooltipProps: {
      id,
      role: 'tooltip',
      popover: 'manual',
      'data-neoverse-anchored-tooltip': '',
      // Keep a single contour when the pointer flips or the browser promotes the plate.
      'data-neoverse-glass-edge-pass': 'css',
    } as const,
  };
}
