import type { DetailListAlign, DetailListVariant } from '@neoverse-ui/tokens';
import type { ComponentPropsWithRef } from 'react';
import { mergeClassNames } from '../../internal.js';

/** Present native description groups without changing their markup */
export interface UiDetailListProps extends ComponentPropsWithRef<'dl'> {
  variant?: DetailListVariant;
  align?: DetailListAlign;
  inset?: boolean;
}

/** Keep terms, values and nested controls in the consumer's document order */
export function UiDetailList({
  variant = 'rows',
  align = 'baseline',
  inset = false,
  className,
  children,
  ...rest
}: UiDetailListProps) {
  return (
    <dl
      data-neoverse-size-motion=""
      {...rest}
      className={mergeClassNames('ui-detail-list', className)}
      data-variant={variant}
      data-align={align}
      data-inset={inset ? '' : undefined}
    >
      {children}
    </dl>
  );
}
