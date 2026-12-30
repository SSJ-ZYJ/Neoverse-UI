import type { ControlRadius } from '@neoverse-ui/tokens';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { mergeClassNames } from '../../internal.js';

export interface UiDisclosureProps extends Omit<ComponentPropsWithRef<'details'>, 'children'> {
  radius?: ControlRadius;
  summary: ReactNode;
  children?: ReactNode;
}

/** Native details/summary semantics with the shared inset progressive-disclosure material. */
export function UiDisclosure({ radius, summary, className, children, ...rest }: UiDisclosureProps) {
  return (
    <details
      {...rest}
      data-neoverse-size-motion=""
      data-ui-radius={radius}
      className={mergeClassNames('ui-disclosure', className)}
    >
      <summary className="ui-disclosure__summary">
        <span data-neoverse-size-motion-label="flow">
          <span>{summary}</span>
        </span>
      </summary>
      <div className="ui-disclosure__content">{children}</div>
    </details>
  );
}
