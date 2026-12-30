import { type ControlRadius, getSurfaceClass, type SurfacePreset } from '@neoverse-ui/tokens';
import { type ComponentPropsWithRef, createElement, type ElementType } from 'react';
import { mergeClassNames } from '../../internal.js';

export type UiCardProps<T extends ElementType = 'div'> = {
  radius?: ControlRadius;
  as?: T;
  surface?: SurfacePreset;
  className?: string;
} & Omit<ComponentPropsWithRef<T>, 'as' | 'className' | 'radius' | 'surface'>;

/** Surface-backed card geometry; the consumer owns the native or routed root element. */
export function UiCard<T extends ElementType = 'div'>(props: UiCardProps<T>) {
  const { as, radius, surface = 'auto', className, ...rest } = props;

  return createElement(as ?? 'div', {
    'data-neoverse-size-motion': '',
    ...rest,
    className: mergeClassNames('ui-card', getSurfaceClass(surface, 'panel'), className),
    'data-surface': surface,
    'data-ui-radius': radius,
  });
}
