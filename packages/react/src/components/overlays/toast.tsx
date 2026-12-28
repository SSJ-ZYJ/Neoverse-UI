import {
  presenceAppearClassName,
  presenceDataAttribute,
  presenceVanishClassName,
} from '@neoverse-ui/motion';
import { bridgePortalMaterialScope } from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import {
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import type { NoticeVariant } from '../display/notice.js';
import { useUiPresence } from '../motion/presence.js';

export interface UiToastProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  open: boolean;
  message: string;
  dismissLabel?: string;
  variant?: NoticeVariant;
  /** Use action-only to turn the message into a single button that calls onAction */
  presentation?: 'compact' | 'action' | 'notification' | 'action-only';
  /** Auto-dismiss after this many milliseconds; default to zero for notification and action-only, otherwise 4000 */
  duration?: number;
  /** Change for each announcement to restart dismissal even when the message repeats */
  resetKey?: string | number;
  action?: ReactNode;
  onAction?: () => void;
  onOpenChange: (open: boolean) => void;
}

export function UiToast({
  open,
  message,
  dismissLabel = 'Dismiss',
  variant = 'neutral',
  presentation: requestedPresentation,
  duration: requestedDuration,
  resetKey,
  action,
  onAction,
  onOpenChange,
  className,
  children,
  ...rest
}: UiToastProps) {
  const hasAction = action !== undefined && action !== null && typeof action !== 'boolean';
  const presentation = requestedPresentation ?? (hasAction ? 'action' : 'compact');
  const actionOnly = presentation === 'action-only';
  const duration = requestedDuration ?? (presentation === 'notification' || actionOnly ? 0 : 4000);
  const [mounted, setMounted] = useState(false);
  const presence = useUiPresence(open);
  const materialSource = useRef<HTMLSpanElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const lastMessage = useRef(message);
  const callback = useRef(onOpenChange);
  const currentKey = useRef(resetKey);
  const hovered = useRef(false);
  const focused = useRef(false);

  useEffect(() => setMounted(true), []);
  useLayoutEffect(() => {
    callback.current = onOpenChange;
    currentKey.current = resetKey;
    if (open) lastMessage.current = message;
  }, [open, message, onOpenChange, resetKey]);
  useLayoutEffect(() => {
    const node = frame.current;
    if (!mounted || !open || !node) {
      hovered.current = false;
      focused.current = false;
      return;
    }
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (duration > 0 && !hovered.current && !focused.current) {
        timer = window.setTimeout(() => {
          if (Object.is(resetKey, currentKey.current)) callback.current(false);
        }, duration);
      }
    };
    const handlePointer = (event: PointerEvent) => {
      hovered.current = event.type === 'pointerenter';
      schedule();
    };
    const handleFocus = (event: FocusEvent) => {
      focused.current = event.type === 'focusin';
      schedule();
    };
    schedule();
    node.addEventListener('pointerenter', handlePointer);
    node.addEventListener('pointerleave', handlePointer);
    node.addEventListener('focusin', handleFocus);
    node.addEventListener('focusout', handleFocus);
    return () => {
      window.clearTimeout(timer);
      node.removeEventListener('pointerenter', handlePointer);
      node.removeEventListener('pointerleave', handlePointer);
      node.removeEventListener('focusin', handleFocus);
      node.removeEventListener('focusout', handleFocus);
    };
  }, [mounted, open, duration, resetKey]);
  useLayoutEffect(() => {
    // Keep the invocation scope while mounted so the exit animation never
    // repaints from Solid back to the Glass tier.
    if (mounted && materialSource.current && host.current) {
      return bridgePortalMaterialScope(materialSource.current, host.current);
    }
  }, [mounted]);

  if (!mounted) return null;
  const visibleMessage = open ? message : lastMessage.current;
  const motionClassName = [presenceAppearClassName, presence.leaving ? presenceVanishClassName : '']
    .filter(Boolean)
    .join(' ');
  const motionProps = { [presenceDataAttribute]: 'rise' } as const;
  const portal = createPortal(
    <div ref={host} className="ui-toast-container">
      {presence.mounted && (
        <div
          {...rest}
          ref={frame}
          className={['ui-toast', `ui-toast--${variant}`, className].filter(Boolean).join(' ')}
          data-presentation={presentation}
          role={variant === 'danger' ? 'alert' : 'status'}
        >
          <div
            {...motionProps}
            ref={presence.ref}
            className={`ui-toast__surface ${getSurfaceClass('auto', 'overlay')} ${motionClassName}`}
            data-surface="auto"
            data-neoverse-glass-occluder="topmost"
            data-neoverse-surface-overflow="visible"
            data-neoverse-surface-hover="static"
          >
            {actionOnly ? (
              <button
                type="button"
                className="ui-toast__single-action"
                onClick={() => onAction?.()}
              >
                {visibleMessage}
              </button>
            ) : (
              <>
                <span className="ui-toast__indicator" aria-hidden="true" />
                <div className="ui-toast__message">{children ?? visibleMessage}</div>
                {hasAction && <div className="ui-toast__action">{action}</div>}
              </>
            )}
          </div>
          {!actionOnly && (
            <button
              {...motionProps}
              className={`ui-toast__dismiss ${getSurfaceClass('auto', 'overlay')} ${motionClassName}`}
              type="button"
              data-surface="auto"
              data-neoverse-glass-occluder="topmost"
              data-neoverse-surface-overflow="visible"
              data-neoverse-surface-hover="static"
              aria-label={dismissLabel}
              onClick={() => onOpenChange(false)}
            >
              <span className="ui-toast__dismiss-wash" aria-hidden="true" />
              <svg
                className="ui-toast__dismiss-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
  return (
    <>
      <span hidden ref={materialSource} />
      {portal}
    </>
  );
}
