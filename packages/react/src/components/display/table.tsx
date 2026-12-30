import { bindElementScrollbars } from '@neoverse-ui/overlay-runtime';
import { type ControlRadius, getSurfaceClass } from '@neoverse-ui/tokens';
import { type ComponentPropsWithRef, type ReactNode, useLayoutEffect, useRef } from 'react';
import { mergeClassNames } from '../../internal.js';

export interface UiTableProps extends Omit<ComponentPropsWithRef<'table'>, 'children'> {
  radius?: ControlRadius;
  caption?: ReactNode;
  /** Stack simple rows in narrow containers; supply localized data-label on each cell. */
  stacked?: boolean;
  /** Borrow an enclosing surface's backdrop and elevation with `inherit` */
  glassNesting?: 'inherit' | 'local';
  striped?: boolean;
  hoverable?: boolean;
  children?: ReactNode;
}

/** Native table semantics with a shared inset data surface and local horizontal overflow. */
export function UiTable({
  radius,
  caption,
  stacked,
  glassNesting = 'local',
  striped = true,
  hoverable = true,
  className,
  children,
  ...rest
}: UiTableProps) {
  const region = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (region.current) return bindElementScrollbars(region.current, 'horizontal');
  }, []);

  return (
    <div
      ref={region}
      className="ui-table-region"
      data-ui-radius={radius}
      data-ui-table-region=""
      data-neoverse-size-motion=""
    >
      <table
        {...rest}
        data-neoverse-glass-nesting={glassNesting}
        data-neoverse-size-motion-label="content"
        className={mergeClassNames(
          'ui-table',
          getSurfaceClass('auto', 'table'),
          stacked && 'ui-table--stacked',
          striped && 'ui-table--striped',
          hoverable && 'ui-table--hoverable',
          className,
        )}
      >
        {caption !== undefined && caption !== null ? (
          <caption className="ui-table__caption">{caption}</caption>
        ) : null}
        {children}
      </table>
    </div>
  );
}
