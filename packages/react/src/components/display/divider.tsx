import type { HTMLAttributes, ReactNode } from 'react';
import { mergeClassNames } from '../../internal.js';

export type DividerOrientation = 'horizontal' | 'vertical';
export type DividerVariant = 'solid' | 'dashed' | 'dotted' | 'strong' | 'double' | 'fade' | 'dots';
export type DividerAlign = 'start' | 'center' | 'end';

export interface UiDividerProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: DividerOrientation;
  variant?: DividerVariant;
  align?: DividerAlign;
  label?: string;
  decorative?: boolean;
  children?: ReactNode;
}

const variantClasses: Record<Exclude<DividerVariant, 'solid'>, string> = {
  dashed: 'ui-divider--dashed',
  dotted: 'ui-divider--dotted',
  strong: 'ui-divider--strong',
  double: 'ui-divider--double',
  fade: 'ui-divider--fade',
  dots: 'ui-divider--dots',
};

const alignClasses: Record<DividerAlign, string> = {
  start: 'ui-divider--start',
  center: '',
  end: 'ui-divider--end',
};

export function UiDivider({
  orientation = 'horizontal',
  variant = 'solid',
  align = 'center',
  label,
  decorative = false,
  className = '',
  children,
  ...rest
}: UiDividerProps) {
  const hasLabel = Boolean(label) || (children !== undefined && children !== null);
  const separatorProps = decorative
    ? {}
    : { 'aria-orientation': orientation as 'horizontal' | 'vertical' };
  return (
    <div
      data-neoverse-size-motion=""
      {...rest}
      className={mergeClassNames(
        'ui-divider',
        orientation === 'vertical' && 'ui-divider--vertical',
        variant !== 'solid' && variantClasses[variant],
        hasLabel && 'ui-divider--label',
        hasLabel && alignClasses[align],
        className,
      )}
      {...separatorProps}
      role={decorative ? undefined : 'separator'}
      aria-hidden={decorative || undefined}
    >
      {hasLabel ? (
        <span data-neoverse-size-motion-label="flow">
          <span>{children ?? label}</span>
        </span>
      ) : null}
    </div>
  );
}
