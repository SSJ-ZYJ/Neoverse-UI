import { type ControlRadius, getSurfaceClass, type SurfacePreset } from '@neoverse-ui/tokens';
import { createElement, type ElementType, type HTMLAttributes } from 'react';
import { mergeClassNames } from '../../internal.js';

export interface UiSurfaceProps extends HTMLAttributes<HTMLElement> {
  radius?: ControlRadius | undefined;
  as?: ElementType;
  surface?: SurfacePreset;
  glassNesting?: 'inherit' | 'local';
  contentOverflow?: 'clip' | 'visible';
}

export function UiSurface({
  radius,
  as = 'div',
  surface = 'none',
  glassNesting = 'local',
  contentOverflow,
  className,
  children,
  ...rest
}: UiSurfaceProps) {
  return createElement(
    as,
    {
      'data-neoverse-size-motion': surface !== 'none' ? '' : undefined,
      ...rest,
      className: mergeClassNames('ui-surface', getSurfaceClass(surface, 'panel'), className),
      'data-surface': surface,
      'data-ui-radius': radius,
      'data-neoverse-glass-nesting': glassNesting,
      'data-neoverse-surface-overflow': contentOverflow,
    },
    children,
  );
}
