import type { HTMLAttributes } from 'react';
import { mergeClassNames } from '../../internal.js';

export type ProgressVariant = 'linear' | 'circular';
export type ProgressTone = 'accent' | 'success' | 'warning' | 'danger';
export type ProgressSize = 'sm' | 'md' | 'lg';

export interface UiProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  value?: number;
  max?: number;
  variant?: ProgressVariant;
  tone?: ProgressTone;
  size?: ProgressSize;
  indeterminate?: boolean;
  showValue?: boolean;
  label?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

const radius = 20;
const circumference = 2 * Math.PI * radius;

const toneClasses: Record<ProgressTone, string> = {
  accent: '',
  success: 'ui-progress--success',
  warning: 'ui-progress--warning',
  danger: 'ui-progress--danger',
};

export function UiProgress({
  value = 0,
  max = 100,
  variant = 'linear',
  tone = 'accent',
  size = 'md',
  indeterminate = false,
  showValue = false,
  label,
  ariaLabel,
  disabled = false,
  className = '',
  ...rest
}: UiProgressProps) {
  const maximum = Number.isFinite(max) && max > 0 ? max : 100;
  const current = Math.min(maximum, Math.max(0, Number.isFinite(value) ? value : 0));
  const percentage = (current / maximum) * 100;
  const valueText = `${Math.round(percentage)}%`;
  const accessibleLabel = ariaLabel ?? label ?? 'Progress';

  return (
    <div
      data-neoverse-size-motion=""
      {...rest}
      className={mergeClassNames(
        'ui-progress',
        `ui-progress--${variant}`,
        `ui-progress--${size}`,
        toneClasses[tone],
        indeterminate && 'ui-progress--indeterminate',
        className,
      )}
      data-disabled={disabled ? '' : undefined}
      role="progressbar"
      aria-label={accessibleLabel}
      aria-valuemin={0}
      aria-valuemax={maximum}
      aria-valuenow={indeterminate ? undefined : current}
      aria-valuetext={indeterminate ? undefined : valueText}
    >
      {variant === 'linear' ? (
        <>
          {(label || showValue) && (
            <div className="ui-progress__header">
              {label ? <span className="ui-progress__label">{label}</span> : null}
              {showValue && !indeterminate ? (
                <span className="ui-progress__readout">{valueText}</span>
              ) : null}
            </div>
          )}
          <div className="ui-progress__track">
            <div
              className="ui-progress__fill"
              style={indeterminate ? undefined : { inlineSize: `${percentage}%` }}
            />
          </div>
        </>
      ) : (
        <>
          <svg className="ui-progress__circular" viewBox="0 0 48 48" aria-hidden="true">
            <circle className="ui-progress__circular-track" cx="24" cy="24" r={radius} />
            <circle
              className="ui-progress__circular-fill"
              cx="24"
              cy="24"
              r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={indeterminate ? undefined : circumference * (1 - percentage / 100)}
            />
          </svg>
          {showValue && !indeterminate ? (
            <span className="ui-progress__value">{valueText}</span>
          ) : null}
        </>
      )}
    </div>
  );
}
