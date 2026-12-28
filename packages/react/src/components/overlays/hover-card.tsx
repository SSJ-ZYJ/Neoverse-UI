import {
  type AnchoredOverlayOptions,
  bridgeAnchoredPortalScope,
  hideAnchoredOverlay,
  installAnchoredPortalTabOrder,
  isOverlayOpen,
  showAnchoredOverlay,
  stopOverlayTracking,
} from '@neoverse-ui/overlay-runtime';
import { cssVariables, getSurfaceClass } from '@neoverse-ui/tokens';
import {
  type PointerEvent,
  type ReactNode,
  type SyntheticEvent,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { mergeClassNames } from '../../internal.js';

const fallbackOpenClass = 'ui-overlay-panel--fallback-open';
const inheritedProperties = [
  ...Object.values(cssVariables.components.hoverCard),
  ...Object.values(cssVariables.components.overlay),
];

/** The card renders in the document overlay layer; higher floating chrome stays above it. */
export interface UiHoverCardProps {
  open?: boolean;
  defaultOpen?: boolean;
  openDelay?: number;
  closeDelay?: number;
  disabled?: boolean;
  placement?: AnchoredOverlayOptions['placement'];
  ariaLabel?: string;
  trigger: ReactNode;
  children?: ReactNode;
  className?: string;
  onOpenChange?: (open: boolean) => void;
}

export function UiHoverCard({
  open,
  defaultOpen = false,
  openDelay = 300,
  closeDelay = 160,
  disabled = false,
  placement = 'auto',
  ariaLabel,
  trigger,
  children,
  className = '',
  onOpenChange,
}: UiHoverCardProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [syncRevision, setSyncRevision] = useState(0);
  const resolvedOpen = open ?? internalOpen;
  const expandedOpen = resolvedOpen && !disabled;
  const panelId = `${useId()}-hover-card`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const portalHost = useRef<HTMLDivElement | null>(null);
  const closing = useRef(false);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setOpen = useCallback(
    (value: boolean) => {
      if (open === undefined) setInternalOpen(value);
      else setSyncRevision((revision) => revision + 1);
      onOpenChange?.(value);
    },
    [open, onOpenChange],
  );

  const clearTimers = useCallback(() => {
    if (openTimer.current !== null) clearTimeout(openTimer.current);
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
  }, []);

  function openNow() {
    clearTimers();
    if (!disabled && !resolvedOpen && !closing.current) setOpen(true);
  }

  const dismiss = useCallback(() => {
    clearTimers();
    setOpen(false);
  }, [clearTimers, setOpen]);

  function scheduleOpen(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType === 'touch') return;
    clearTimers();
    if (disabled || resolvedOpen) return;
    if (openDelay <= 0) openNow();
    else openTimer.current = setTimeout(openNow, openDelay);
  }

  function scheduleClose(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch') return;
    const panel = panelRef.current;
    const next = event.relatedTarget;
    if (next instanceof Node && (panel?.contains(next) || triggerRef.current?.contains(next)))
      return;
    if (panel?.contains(panel.ownerDocument.activeElement)) return;
    clearTimers();
    if (!expandedOpen) return;
    if (closeDelay <= 0) dismiss();
    else closeTimer.current = setTimeout(dismiss, closeDelay);
  }

  function onPanelToggle(event: SyntheticEvent<HTMLDivElement>) {
    const panel = event.currentTarget;
    const newState = (event.nativeEvent as Event & { newState?: 'open' | 'closed' }).newState;
    if (newState === 'closed' && expandedOpen && !isOverlayOpen(panel, fallbackOpenClass))
      dismiss();
  }

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (panel) setPortalTarget(panel.ownerDocument.body);
  }, []);

  useLayoutEffect(() => {
    void syncRevision; // Controlled dismissal may leave the authoritative value unchanged.
    const triggerElement = triggerRef.current;
    const panel = panelRef.current;
    if (triggerElement === null || panel === null) return;
    const options: AnchoredOverlayOptions = {
      trigger: triggerElement,
      overlay: panel,
      gapVariable: '--neoverse-overlay-gap',
      leftVariable: '--neoverse-overlay-left',
      topVariable: '--neoverse-overlay-top',
      fallbackOpenClass,
      placement,
      manual: true,
      topLayer: false,
      onDismiss: dismiss,
    };
    if (!expandedOpen) {
      closing.current = true;
      hideAnchoredOverlay(options);
      closing.current = false;
      return;
    }
    const host = portalTarget && portalHost.current;
    const stopBridging =
      host && bridgeAnchoredPortalScope(triggerElement, host, inheritedProperties);
    showAnchoredOverlay(options);
    const stopTabOrder =
      host &&
      installAnchoredPortalTabOrder(triggerElement, panel, () => {
        hideAnchoredOverlay(options);
        dismiss();
      });
    return () => {
      stopBridging?.();
      stopTabOrder?.();
      stopOverlayTracking(panel);
    };
  }, [expandedOpen, placement, dismiss, portalTarget, syncRevision]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: retrigger cleanup when the controlled state changes.
  useLayoutEffect(() => clearTimers, [clearTimers, disabled, expandedOpen]);

  const panel = (
    <div
      ref={panelRef}
      id={panelId}
      className={mergeClassNames(
        'ui-overlay-panel ui-hover-card nv-presence',
        getSurfaceClass('auto', 'overlay'),
        className,
      )}
      data-surface="auto"
      role="dialog"
      aria-label={ariaLabel}
      inert={!expandedOpen}
      data-neoverse-motion="fade"
      data-neoverse-motion-origin="top"
      onPointerEnter={clearTimers}
      onPointerLeave={scheduleClose}
      onFocus={clearTimers}
      onToggle={onPanelToggle}
    >
      <div className="ui-hover-card__content">{children}</div>
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        className="ui-hover-card__trigger"
        type="button"
        data-neoverse-size-motion=""
        disabled={disabled}
        aria-controls={panelId}
        aria-expanded={expandedOpen}
        aria-haspopup="dialog"
        aria-describedby={expandedOpen ? panelId : undefined}
        onPointerEnter={scheduleOpen}
        onPointerLeave={scheduleClose}
        onFocus={openNow}
        onClick={openNow}
      >
        <span className="ui-overlay-trigger__content" data-neoverse-size-motion-label="flow">
          <span>{trigger}</span>
        </span>
      </button>

      {portalTarget === null
        ? panel
        : createPortal(
            <div ref={portalHost} className="ui-overlay-portal">
              {panel}
            </div>,
            portalTarget,
          )}
    </>
  );
}
