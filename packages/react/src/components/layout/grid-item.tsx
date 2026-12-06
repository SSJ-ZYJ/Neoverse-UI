import {
  type GridRowSpan,
  type GridSpan,
  gridItemLayoutStyle,
  type LayoutAlign,
  type LayoutElement,
  type LayoutGridJustify,
  type LayoutResponsiveTarget,
  type ResponsiveValue,
} from '@neoverse-ui/tokens';
import { type ComponentPropsWithRef, createElement } from 'react';
import { mergeClassNames } from '../../internal.js';

export type UiGridItemProps<T extends LayoutElement = 'div'> = {
  as?: T;
  colSpan?: ResponsiveValue<GridSpan>;
  rowSpan?: ResponsiveValue<GridRowSpan>;
  colStart?: ResponsiveValue<number | 'auto'>;
  align?: ResponsiveValue<LayoutAlign>;
  justify?: ResponsiveValue<LayoutGridJustify>;
  responsiveTo?: LayoutResponsiveTarget;
} & Omit<
  ComponentPropsWithRef<T>,
  'as' | 'colSpan' | 'rowSpan' | 'colStart' | 'align' | 'justify' | 'responsiveTo'
>;

export function UiGridItem<T extends LayoutElement = 'div'>(props: UiGridItemProps<T>) {
  const {
    as,
    colSpan,
    rowSpan,
    colStart,
    align,
    justify,
    responsiveTo,
    style,
    className,
    ...rest
  } = props;
  return createElement(as ?? 'div', {
    ...rest,
    className: mergeClassNames('ui-layout-grid-item', className),
    'data-nv-layout-responsive': responsiveTo,
    style: {
      ...gridItemLayoutStyle({ colSpan, rowSpan, colStart, align, justify }),
      ...style,
    },
  });
}
