import type { HTMLAttributes } from 'react';
import { mergeClassNames } from '../../internal.js';

export type SpinnerSize = 'sm' | 'md' | 'lg';
export type SpinnerVariant = 'ring' | 'dots' | 'bars' | 'ripple' | 'orbit';

export interface UiSpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: SpinnerVariant;
  color?: string;
  labelColor?: string;
  /** Animation cycle in milliseconds. */
  duration?: number;
  size?: SpinnerSize;
  label?: string;
  ariaLabel?: string;
  block?: boolean;
}

function spinnerGlyph(variant: SpinnerVariant) {
  switch (variant) {
    case 'dots':
      return (
        <g className="ui-spinner__dots">
          <circle cx="4" cy="12" r="3" />
          <circle cx="12" cy="12" r="3" />
          <circle cx="20" cy="12" r="3" />
        </g>
      );
    case 'bars':
      return (
        <g className="ui-spinner__bars">
          <rect x="3" y="3" width="4" height="18" rx="2" />
          <rect x="10" y="3" width="4" height="18" rx="2" />
          <rect x="17" y="3" width="4" height="18" rx="2" />
        </g>
      );
    case 'ripple':
      return (
        <>
          <circle cx="12" cy="12" r="3" />
          <circle className="ui-spinner__ripple" cx="12" cy="12" r="10" fill="none" />
        </>
      );
    case 'orbit':
      return (
        <g className="ui-spinner__orbit" fill="none">
          <path d="M9.25 3a9.41 9.41 0 0 0 0 18" />
          <path d="M14.75 3a9.41 9.41 0 0 1 0 18" />
        </g>
      );
    default:
      return (
        <>
          <circle className="ui-spinner__track" cx="12" cy="12" r="9" fill="none" />
          <circle className="ui-spinner__arc" cx="12" cy="12" r="9" />
        </>
      );
  }
}

export function UiSpinner({
  variant = 'ring',
  color,
  labelColor,
  duration,
  style,
  size = 'md',
  label,
  ariaLabel,
  block = false,
  className = '',
  ...rest
}: UiSpinnerProps) {
  const accessibleLabel = ariaLabel ?? label ?? 'Loading';
  const spinnerStyle =
    color || duration
      ? {
          color,
          '--neoverse-spinner-duration': duration && duration > 0 ? `${duration}ms` : undefined,
          ...style,
        }
      : style;
  return (
    <span
      data-neoverse-size-motion=""
      {...rest}
      style={spinnerStyle}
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
        {spinnerGlyph(variant)}
      </svg>
      {label ? (
        <span
          className="ui-spinner__label"
          style={labelColor ? { color: labelColor } : undefined}
          data-neoverse-size-motion-label=""
        >
          {label}
        </span>
      ) : (
        <span className="ui-spinner__label--hidden">{accessibleLabel}</span>
      )}
    </span>
  );
}
