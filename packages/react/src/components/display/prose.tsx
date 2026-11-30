import type { ElementType, HTMLAttributes } from 'react';
import { mergeClassNames } from '../../internal.js';

export type ProseMeasure = 'reading' | 'wide' | 'none';

export interface UiProseProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  measure?: ProseMeasure;
}

export function UiProse({
  as: Component = 'div',
  measure = 'reading',
  className = '',
  ...rest
}: UiProseProps) {
  return (
    <Component
      {...rest}
      className={mergeClassNames(
        'neoverse-prose ui-prose',
        measure !== 'none' && `ui-prose--${measure}`,
        className,
      )}
    />
  );
}
