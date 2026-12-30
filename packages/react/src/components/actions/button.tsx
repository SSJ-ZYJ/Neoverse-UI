import { markControlPointerFocus } from '@neoverse-ui/overlay-runtime';
import {
  type ControlRadius,
  type ControlSurfacePreset,
  getSurfaceClass,
} from '@neoverse-ui/tokens';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { mergeClassNames } from '../../internal.js';
import { useUiPresence } from '../motion/presence.js';
import type { ActionSize } from './action-size.js';
import { type ButtonVariant, buttonVariantClasses } from './button-variants.js';
import { loadingIndicatorClass } from './loading-indicator.js';

const buttonSizeClasses: Record<ActionSize, string> = {
  sm: 'ui-button--sm',
  md: 'ui-button--md',
  lg: 'ui-button--lg',
};

const buttonStretchSizeClasses: Record<ActionSize, string> = {
  sm: 'ui-button--sm ui-button--stretch',
  md: 'ui-button--md ui-button--stretch',
  lg: 'ui-button--lg ui-button--stretch',
};

export interface UiButtonProps extends ComponentPropsWithRef<'button'> {
  radius?: ControlRadius;
  variant?: ButtonVariant;
  size?: ActionSize;
  loading?: boolean;
  stretch?: boolean;
  surface?: ControlSurfacePreset;
  leading?: ReactNode;
  trailing?: ReactNode;
}

/** Native React 19 refs and attributes stay on the button, including form semantics.
 * `loading` uses the native disabled state to block repeat activation. */
export function UiButton({
  radius,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  stretch = false,
  surface = 'auto',
  type = 'button',
  leading,
  trailing,
  children,
  className,
  onPointerDown,
  ...rest
}: UiButtonProps) {
  const spinner = useUiPresence(loading);
  return (
    <button
      {...rest}
      data-neoverse-size-motion=""
      onPointerDown={(event) => {
        markControlPointerFocus(event);
        onPointerDown?.(event);
      }}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading ? true : rest['aria-busy']}
      data-loading={loading && !disabled ? '' : undefined}
      data-surface={surface}
      data-ui-radius={radius}
      className={mergeClassNames(
        'ui-button',
        buttonVariantClasses[variant],
        stretch ? buttonStretchSizeClasses[size] : buttonSizeClasses[size],
        getSurfaceClass(surface, 'control'),
        className,
      )}
    >
      {leading || spinner.mounted ? (
        <span className="ui-button__leading">
          {spinner.mounted && (
            <span
              ref={spinner.ref}
              className={`ui-button__spinner ${spinner.leaving ? 'nv-vanish' : 'nv-appear'}`}
              data-neoverse-motion="pop"
              aria-hidden="true"
            >
              <svg
                className={loadingIndicatorClass}
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="8"
                  cy="8"
                  r="6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="28 10"
                />
              </svg>
            </span>
          )}
          {leading ? (
            <span className="ui-button__leading-placeholder" aria-hidden={loading || undefined}>
              {leading}
            </span>
          ) : null}
        </span>
      ) : null}
      <span className="ui-button__content" data-neoverse-size-motion-label>
        {children}
      </span>
      {trailing ? <span className="ui-button__trailing">{trailing}</span> : null}
    </button>
  );
}
