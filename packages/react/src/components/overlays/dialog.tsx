import {
  bindElementScrollbars,
  bridgeDialogMaterialScope,
  focusElement,
  installFocusModality,
  openOverlayWithMotion,
  ownsDocumentModalKeyboard,
  trapModalTabKey,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import {
  type ComponentPropsWithRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { mergeClassNames } from '../../internal.js';
import { UiIconButton } from '../actions/icon-button.js';

const dialogSurfaceClass = getSurfaceClass('auto', 'overlay');

export type DialogSize = 'sm' | 'md' | 'lg';
export type DialogRole = 'dialog' | 'alertdialog';

export interface UiDialogProps
  extends Omit<
    ComponentPropsWithRef<'dialog'>,
    'title' | 'open' | 'role' | 'onCancel' | 'onClose'
  > {
  open: boolean;
  title: string;
  description?: string;
  size?: DialogSize;
  role?: DialogRole;
  /** Class on the portal shared by the panel and backdrop */
  portalClassName?: string;
  /** Show a title-row close button with this accessible name */
  closeLabel?: string;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  /** Visual source at open time; omitted uses the focused element, null disables the morph. */
  motionSource?: HTMLElement | null;
  footer?: ReactNode;
  onOpenChange: (open: boolean) => void;
}

function showDialogNode(dialog: HTMLDialogElement) {
  if (typeof dialog.show === 'function') dialog.show();
  else dialog.setAttribute('open', '');
}

function closeDialogNode(dialog: HTMLDialogElement) {
  if (typeof dialog.close === 'function') dialog.close();
  else if (dialog.hasAttribute('open')) {
    dialog.removeAttribute('open');
    dialog.dispatchEvent(new Event('close'));
  }
}

function restoreFocus(focusReturn: RefObject<HTMLElement | null>) {
  const target = focusReturn.current;
  focusReturn.current = null;
  focusElement(target);
}

export function UiDialog({
  open,
  title,
  description,
  size = 'md',
  role = 'dialog',
  portalClassName,
  closeLabel,
  closeOnEscape = true,
  closeOnBackdrop = false,
  motionSource,
  footer,
  onOpenChange,
  children,
  className,
  ...rest
}: UiDialogProps) {
  const [mounted, setMounted] = useState(false);
  const element = useRef<HTMLDialogElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const materialSource = useRef<HTMLSpanElement | null>(null);
  const focusReturn = useRef<HTMLElement | null>(null);
  const id = useId();

  useEffect(() => {
    setMounted(true);
    installFocusModality(document);
  }, []);

  // Keep the invocation material scope mirrored while mounted so opening frames
  // and exit animations both resolve the active scope without flashing.
  useLayoutEffect(() => {
    if (!mounted || !materialSource.current || !element.current) return;
    return bridgeDialogMaterialScope(materialSource.current, element.current);
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    const dialog = element.current;
    if (!dialog) return;
    installFocusModality(dialog.ownerDocument);
    if (open && !dialog.open) {
      focusReturn.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      openOverlayWithMotion(
        dialog,
        motionSource === undefined ? focusReturn.current : motionSource,
        () => showDialogNode(dialog),
      );
      focusElement(dialog, { preventScroll: true });
    } else if (!open && dialog.open) {
      closeDialogNode(dialog);
      // The queued native close event must not take focus back from the next action.
      restoreFocus(focusReturn);
    }
  }, [open, mounted, motionSource]);

  useLayoutEffect(() => {
    if (mounted && open && body.current) return bindElementScrollbars(body.current);
  }, [mounted, open]);

  useLayoutEffect(() => {
    if (mounted && open && closeLabel && heading.current) {
      return bindElementScrollbars(heading.current);
    }
  }, [mounted, open, closeLabel]);

  useEffect(() => {
    if (!mounted || !open) return;
    const onDocumentKeyDown = (event: KeyboardEvent) => {
      const dialog = element.current;
      if (!dialog?.open || event.defaultPrevented) return;
      if (!ownsDocumentModalKeyboard(dialog)) return;

      if (event.key === 'Escape') {
        if (event.isComposing) return;
        event.preventDefault();
        if (closeOnEscape) onOpenChange(false);
        return;
      }

      if (event.key === 'Tab') {
        trapModalTabKey(event, dialog);
      }
    };
    document.addEventListener('keydown', onDocumentKeyDown);
    return () => document.removeEventListener('keydown', onDocumentKeyDown);
  }, [closeOnEscape, mounted, onOpenChange, open]);

  useEffect(
    () => () => {
      if (element.current?.open) closeDialogNode(element.current);
      restoreFocus(focusReturn);
    },
    [],
  );

  return (
    <>
      {mounted && <span hidden ref={materialSource} />}
      {mounted &&
        createPortal(
          <div className={mergeClassNames('ui-overlay-portal', portalClassName)}>
            <div
              className="ui-dialog__backdrop"
              data-neoverse-glass-occluder="topmost"
              data-open={open ? 'true' : undefined}
              aria-hidden="true"
              onClick={() => {
                if (closeOnBackdrop) onOpenChange(false);
              }}
            />
            <dialog
              {...rest}
              ref={element}
              tabIndex={-1}
              role={role}
              data-size={size}
              className={mergeClassNames(
                `ui-overlay-panel ui-dialog ${dialogSurfaceClass} nv-presence`,
                className,
              )}
              data-neoverse-motion="pop"
              data-surface="auto"
              data-neoverse-glass-occluder="topmost"
              data-neoverse-glass-edge-pass="css"
              aria-modal="true"
              aria-labelledby={`${id}-title`}
              aria-describedby={description ? `${id}-description` : undefined}
              onCancel={(event) => {
                event.preventDefault();
                if (closeOnEscape) onOpenChange(false);
              }}
              onClose={(event) => {
                if (event.currentTarget.open) return;
                if (open) onOpenChange(false);
                restoreFocus(focusReturn);
              }}
            >
              <header className="ui-dialog__header">
                <h2 ref={heading} className="ui-dialog__title" id={`${id}-title`}>
                  {title}
                </h2>
                {closeLabel && (
                  <UiIconButton
                    className="ui-dialog__close"
                    variant="ghost"
                    label={closeLabel}
                    onClick={() => onOpenChange(false)}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="m6 6 12 12M18 6 6 18" />
                    </svg>
                  </UiIconButton>
                )}
                {description && (
                  <p className="ui-dialog__description" id={`${id}-description`}>
                    {description}
                  </p>
                )}
              </header>
              <div ref={body} className="ui-dialog__body">
                {children}
              </div>
              {footer && <footer className="ui-dialog__footer">{footer}</footer>}
            </dialog>
          </div>,
          document.body,
        )}
    </>
  );
}
