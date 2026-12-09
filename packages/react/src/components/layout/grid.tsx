import {
  gridLayoutStyle,
  type LayoutAlign,
  type LayoutElement,
  type LayoutGridFlow,
  type LayoutGridJustify,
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
  rowGap?: ResponsiveValue<SpaceToken>;
  columnGap?: ResponsiveValue<SpaceToken>;
  align?: ResponsiveValue<LayoutAlign>;
  justify?: ResponsiveValue<LayoutGridJustify>;
  flow?: LayoutGridFlow;
  responsiveTo?: LayoutResponsiveTarget;
} & Omit<
  ComponentPropsWithRef<T>,
  | 'as'
  | 'columns'
  | 'minColumnWidth'
  | 'gap'
  | 'rowGap'
  | 'columnGap'
  | 'align'
  | 'justify'
  | 'flow'
  | 'responsiveTo'
>;

export function UiGrid<T extends LayoutElement = 'div'>(props: UiGridProps<T>) {
  const {
    as,
    columns,
    minColumnWidth,
    gap,
    rowGap,
    columnGap,
    align,
    justify,
    flow,
    responsiveTo,
    style,
    className,
    ...rest
  } = props;
  return createElement(as ?? 'div', {
    ...rest,
    className: mergeClassNames('ui-layout-grid', className),
    'data-nv-layout-responsive': responsiveTo === 'container' ? 'container' : undefined,
    style: {
      ...gridLayoutStyle({ columns, minColumnWidth, gap, rowGap, columnGap, align, justify, flow }),
      ...style,
    },
  });
}
