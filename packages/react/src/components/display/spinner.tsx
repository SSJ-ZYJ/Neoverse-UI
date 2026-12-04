import type { HTMLAttributes } from 'react';
import { mergeClassNames } from '../../internal.js';

export type SpinnerSize = 'sm' | 'md' | 'lg';

export interface UiSpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  size?: SpinnerSize;
  label?: string;
  ariaLabel?: string;
  block?: boolean;
}

export function UiSpinner({
  size = 'md',
  label,
  ariaLabel,
  block = false,
  className = '',
  ...rest
}: UiSpinnerProps) {
  const accessibleLabel = ariaLabel ?? label ?? 'Loading';
  return (
    <span
      data-neoverse-size-motion=""
      {...rest}
      className={mergeClassNames(
        'ui-spinner',
        `ui-spinner--${size}`,
        block && 'ui-spinner--block',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <svg className="ui-spinner__glyph" viewBox="0 0 24 24" aria-hidden="true">
        <circle className="ui-spinner__track" cx="12" cy="12" r="9" fill="none" />
        <circle className="ui-spinner__arc" cx="12" cy="12" r="9" />
      </svg>
      {label ? (
        <span className="ui-spinner__label" data-neoverse-size-motion-label="">
          {label}
        </span>
      ) : (
        <span className="ui-spinner__label--hidden">{accessibleLabel}</span>
      )}
    </span>
  );
}
