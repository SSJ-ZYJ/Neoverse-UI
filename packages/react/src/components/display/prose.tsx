import { bindProseScrollbars } from '@neoverse-ui/overlay-runtime';
import { type ElementType, type HTMLAttributes, useLayoutEffect, useState } from 'react';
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
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (root?.nodeType === 1) return bindProseScrollbars(root);
  }, [root]);

  return (
    <Component
      {...rest}
      ref={setRoot}
      className={mergeClassNames(
        'neoverse-prose ui-prose',
        measure !== 'none' && `ui-prose--${measure}`,
        className,
      )}
    />
  );
}
