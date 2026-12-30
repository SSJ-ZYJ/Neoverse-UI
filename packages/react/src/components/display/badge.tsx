import type { ControlRadius } from '@neoverse-ui/tokens';
import type { HTMLAttributes } from 'react';

export type BadgeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type BadgeSize = 'sm' | 'md' | 'lg';

export interface UiBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  radius?: ControlRadius;
  variant?: BadgeVariant;
  size?: BadgeSize;
}

export function UiBadge({
  radius,
  variant = 'neutral',
  size = 'sm',
  className = '',
  children,
  ...rest
}: UiBadgeProps) {
  const spacing = { sm: 'px-2 py-1', md: 'px-3 py-1', lg: 'px-4 py-2' }[size];
  return (
    <span
      {...rest}
      data-neoverse-size-motion=""
      data-ui-radius={radius}
      className={`ui-badge inline-flex items-center ui-badge--${variant} ui-badge--${size} ${spacing} ${className}`}
    >
      <span className="ui-badge__label" data-neoverse-size-motion-label>
        {children}
      </span>
    </span>
  );
}
