import {
  installFocusModality,
  markPointerModality,
  type OverlayPlacement,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { type ComponentPropsWithRef, type ReactNode, useEffect } from 'react';
import { mergeClassNames } from '../../internal.js';
import type { ActionSize } from '../actions/action-size.js';
import {
  type ButtonVariant,
  buttonSizeClasses,
  buttonVariantClasses,
} from '../actions/button-variants.js';
import { useAnchoredOverlayController } from './anchored-overlay.js';

export interface UiPopoverProps extends Omit<ComponentPropsWithRef<'span'>, 'children' | 'ref'> {
  trigger: ReactNode;
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  disabled?: boolean;
  placement?: OverlayPlacement;
  matchTriggerWidth?: boolean;
  ariaLabel?: string;
  /** Button variant of the rendered trigger; ghost reuses the shared washes for chrome. */
  triggerVariant?: ButtonVariant;
  triggerSize?: ActionSize;
  onOpenChange?: (open: boolean) => void;
}

export function UiPopover({
  trigger,
  children,
  open,
  defaultOpen = false,
  disabled = false,
  placement = 'auto',
  matchTriggerWidth = false,
  ariaLabel,
  triggerVariant = 'secondary',
  triggerSize = 'md',
  onOpenChange,
  className,
  ...props
}: UiPopoverProps) {
  const controller = useAnchoredOverlayController({
    ...(open === undefined ? {} : { open }),
    defaultOpen,
    disabled,
    placement,
    matchTriggerWidth,
    ...(onOpenChange === undefined ? {} : { onOpenChange }),
  });

  useEffect(() => {
    installFocusModality(document);
  }, []);

  return (
    <span {...props} className={mergeClassNames('ui-popover', className)}>
      <button
        ref={controller.triggerRef}
        className={`ui-popover__trigger ui-button ${getSurfaceClass('auto', 'control')} ${buttonVariantClasses[triggerVariant]} ${buttonSizeClasses[triggerSize]}`}
        data-surface="auto"
        data-neoverse-size-motion=""
        type="button"
        disabled={disabled}
        aria-expanded={controller.expandedOpen}
        aria-controls={controller.panelId}
        onPointerDown={(event) => {
          event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
          markPointerModality(event.currentTarget.ownerDocument);
        }}
        onBlur={(event) => {
          delete event.currentTarget.dataset.neoverseFocusOrigin;
        }}
        onClick={controller.toggle}
      >
        {trigger}
      </button>
      <div
        ref={controller.panelRef}
        id={controller.panelId}
        className={`ui-overlay-panel ui-popover__content ${getSurfaceClass('auto', 'overlay')} nv-presence`}
        data-surface="auto"
        popover="auto"
        role="dialog"
        aria-label={ariaLabel}
        data-neoverse-motion="pop"
        data-neoverse-motion-origin="top"
        onToggle={controller.onPanelToggle}
      >
        {children}
      </div>
    </span>
  );
}
