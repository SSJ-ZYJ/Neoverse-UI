import type { ControlRadius, SurfacePreset } from '@neoverse-ui/tokens';
import type { HTMLAttributes, ReactNode } from 'react';
import { mergeClassNames } from '../../internal.js';
import {
  type ControlSurfaceScale,
  type SurfaceEdgeMode,
  type SurfaceHoverMode,
  UiControlSurface,
  type UiControlSurfaceProps,
} from '../surfaces/control-surface.js';

export interface UiDockProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** Native tag or React component that forwards the Dock's attributes and children */
  as?: NonNullable<UiControlSurfaceProps['as']>;
  /** Stack each icon above its label while keeping destinations in one row. */
  layout?: 'inline' | 'stacked';
  surface?: SurfacePreset;
  scale?: ControlSurfaceScale;
  compact?: boolean;
  hoverMode?: SurfaceHoverMode;
  edgeMode?: SurfaceEdgeMode;
  shape?: 'rounded' | 'pill';
  radius?: ControlRadius;
  navigationIndicator?: boolean;
  /** Change with the labels to animate noncompact inline navigation widths */
  widthMotionKey?: string | number;
  trailing?: ReactNode;
  children?: ReactNode;
}

/** Reusable Dock shell. Product routing, navigation semantics, and trailing controls stay caller-owned. */
export function UiDock({
  as = 'nav',
  layout = 'inline',
  surface = 'auto',
  scale = 'lg',
  compact = false,
  hoverMode = 'static',
  edgeMode = 'auto',
  shape: requestedShape = 'rounded',
  navigationIndicator = true,
  widthMotionKey,
  trailing,
  children,
  className,
  ...rest
}: UiDockProps) {
  const shape =
    rest.radius === undefined ? requestedShape : rest.radius === 'pill' ? 'pill' : 'rounded';
  return (
    <UiControlSurface
      {...rest}
      as={as}
      surface={surface}
      surfaceRole="panel"
      scale={scale}
      hoverMode={hoverMode}
      edgeMode={edgeMode}
      data-shape={shape}
      navigationIndicator={navigationIndicator}
      navigationWidthKey={layout === 'stacked' ? undefined : compact || (widthMotionKey ?? false)}
      navigationSelection
      trailing={trailing}
      className={mergeClassNames(
        'ui-dock',
        compact && 'ui-dock--compact',
        layout === 'stacked' && 'ui-dock--stacked',
        className,
      )}
    >
      {children}
    </UiControlSurface>
  );
}
