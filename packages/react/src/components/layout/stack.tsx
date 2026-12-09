import {
  type LayoutAlign,
  type LayoutDirection,
  type LayoutElement,
  type LayoutJustify,
  type LayoutResponsiveTarget,
  type LayoutWrap,
  type ResponsiveValue,
  type SpaceToken,
  stackLayoutStyle,
} from '@neoverse-ui/tokens';
import { type ComponentPropsWithRef, createElement } from 'react';
import { mergeClassNames } from '../../internal.js';

export type UiStackProps<T extends LayoutElement = 'div'> = {
  as?: T;
  direction?: ResponsiveValue<LayoutDirection>;
  gap?: ResponsiveValue<SpaceToken>;
  align?: ResponsiveValue<LayoutAlign>;
  justify?: ResponsiveValue<LayoutJustify>;
  wrap?: ResponsiveValue<LayoutWrap>;
  responsiveTo?: LayoutResponsiveTarget;
} & Omit<
  ComponentPropsWithRef<T>,
  'as' | 'direction' | 'gap' | 'align' | 'justify' | 'wrap' | 'responsiveTo'
>;

export function UiStack<T extends LayoutElement = 'div'>(props: UiStackProps<T>) {
  const { as, direction, gap, align, justify, wrap, responsiveTo, style, className, ...rest } =
    props;
  return createElement(as ?? 'div', {
    ...rest,
    className: mergeClassNames('ui-layout-stack', className),
    'data-nv-layout-responsive': responsiveTo === 'container' ? 'container' : undefined,
    style: { ...stackLayoutStyle({ direction, gap, align, justify, wrap }), ...style },
  });
}
