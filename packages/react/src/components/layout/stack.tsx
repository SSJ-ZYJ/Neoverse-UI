import {
  type LayoutDirection,
  type LayoutElement,
  type LayoutResponsiveTarget,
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
  responsiveTo?: LayoutResponsiveTarget;
} & Omit<ComponentPropsWithRef<T>, 'as' | 'direction' | 'gap' | 'responsiveTo'>;

export function UiStack<T extends LayoutElement = 'div'>(props: UiStackProps<T>) {
  const { as, direction, gap, responsiveTo, style, className, ...rest } = props;
  return createElement(as ?? 'div', {
    ...rest,
    className: mergeClassNames('ui-layout-stack', className),
    'data-nv-layout-responsive': responsiveTo === 'container' ? 'container' : undefined,
    style: { ...stackLayoutStyle({ direction, gap }), ...style },
  });
}
