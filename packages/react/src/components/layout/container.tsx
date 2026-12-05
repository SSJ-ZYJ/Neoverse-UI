import { containerLayoutStyle, type LayoutElement, type LayoutWidth } from '@neoverse-ui/tokens';
import { type ComponentPropsWithRef, createElement } from 'react';
import { mergeClassNames } from '../../internal.js';

export type UiContainerProps<T extends LayoutElement = 'div'> = {
  as?: T;
  width?: LayoutWidth;
  padded?: boolean;
  queryScope?: boolean;
} & Omit<ComponentPropsWithRef<T>, 'as' | 'width' | 'padded' | 'queryScope'>;

export function UiContainer<T extends LayoutElement = 'div'>(props: UiContainerProps<T>) {
  const { as, width, padded, queryScope, style, className, ...rest } = props;
  return createElement(as ?? 'div', {
    ...rest,
    className: mergeClassNames(
      'ui-layout-container',
      queryScope && 'ui-layout-query-scope',
      className,
    ),
    style: { ...containerLayoutStyle({ width, padded }), ...style },
  });
}
