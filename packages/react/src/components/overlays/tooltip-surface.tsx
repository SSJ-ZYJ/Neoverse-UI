import { getSurfaceClass } from '@neoverse-ui/tokens';
import { createElement, type ElementType, type HTMLAttributes } from 'react';

export type TooltipSurfaceVariant = 'neutral' | 'accent';

export interface UiTooltipSurfaceProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  variant?: TooltipSurfaceVariant;
}

export function UiTooltipSurface({
  as = 'div',
  variant = 'neutral',
  className = '',
  children,
  ...rest
}: UiTooltipSurfaceProps) {
  return createElement(
    as,
    {
      'data-neoverse-size-motion': '',
      ...rest,
      className: `ui-tooltip-surface ${getSurfaceClass('auto', 'compactOverlay')} ui-tooltip-surface--${variant} ${className}`,
      'data-surface': 'auto',
      'data-neoverse-surface-hover': 'static',
      'data-neoverse-surface-overflow': 'visible',
      'data-neoverse-tooltip-surface': '',
    },
    <span className="ui-tooltip-surface__content" data-neoverse-size-motion-label="flow">
      <span>{children}</span>
    </span>,
  );
}
