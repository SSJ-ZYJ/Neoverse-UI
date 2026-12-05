import {
  gridLayoutStyle,
  type LayoutElement,
  type LayoutResponsiveTarget,
  type ResponsiveValue,
  type SpaceToken,
} from '@neoverse-ui/tokens';
import { type ComponentPropsWithRef, createElement } from 'react';
import { mergeClassNames } from '../../internal.js';

export type UiGridProps<T extends LayoutElement = 'div'> = {
  as?: T;
  columns?: ResponsiveValue<number>;
  minColumnWidth?: `${number}rem`;
  gap?: ResponsiveValue<SpaceToken>;
  responsiveTo?: LayoutResponsiveTarget;
} & Omit<ComponentPropsWithRef<T>, 'as' | 'columns' | 'minColumnWidth' | 'gap' | 'responsiveTo'>;

export function UiGrid<T extends LayoutElement = 'div'>(props: UiGridProps<T>) {
  const { as, columns, minColumnWidth, gap, responsiveTo, style, className, ...rest } = props;
  return createElement(as ?? 'div', {
    ...rest,
    className: mergeClassNames('ui-layout-grid', className),
    'data-nv-layout-responsive': responsiveTo === 'container' ? 'container' : undefined,
    style: { ...gridLayoutStyle({ columns, minColumnWidth, gap }), ...style },
  });
}
