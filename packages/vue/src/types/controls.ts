import type { ControlRadius, ControlSurfacePreset, SurfacePreset } from '@neoverse-ui/tokens';
import type { Component } from 'vue';

export type ButtonVariant =
  'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'warning' | 'accent';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonType = 'button' | 'submit' | 'reset';

export type { ControlSurfacePreset, SurfacePreset } from '@neoverse-ui/tokens';
export type GlassNestingMode = 'inherit' | 'local';
export type SurfaceOverflowMode = 'clip' | 'visible';

export interface SurfaceProps {
  radius?: ControlRadius | undefined;
  as?: string | Component;
  surface?: SurfacePreset;
  glassNesting?: GlassNestingMode;
  contentOverflow?: SurfaceOverflowMode;
}

export interface ButtonProps {
  radius?: ControlRadius;
  variant?: ButtonVariant;
  size?: ButtonSize;
  type?: ButtonType;
  disabled?: boolean;
  loading?: boolean;
  stretch?: boolean;
  surface?: ControlSurfacePreset;
}

export type ActionSize = 'sm' | 'md' | 'lg';
export type ActionScale = 'md' | 'lg';

export interface ActionProps {
  radius?: ControlRadius | undefined;
  as?: string | Component;
  href?: string;
  variant?: ButtonVariant;
  size?: ActionSize;
  scale?: ActionScale;
  type?: ButtonType;
  disabled?: boolean;
  stretch?: boolean;
  surface?: ControlSurfacePreset;
}

export type NavigationIndicatorPlacement = 'bottom' | 'start';

export interface NavigationItemProps {
  radius?: ControlRadius;
  as?: string | Component;
  href?: string;
  label: string;
  size?: ActionSize;
  active?: boolean;
  compact?: boolean;
  wrapLabel?: boolean;
  disabled?: boolean;
  stretch?: boolean;
  surface?: ControlSurfacePreset;
  indicatorPlacement?: NavigationIndicatorPlacement;
}

export interface BreadcrumbItem {
  id?: string;
  label: string;
  href?: string;
  current?: boolean;
}

export interface BreadcrumbProps {
  items: readonly BreadcrumbItem[];
  ariaLabel?: string;
  separator?: string;
}

export interface IconButtonProps {
  radius?: ControlRadius;
  as?: string | Component;
  href?: string;
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  type?: ButtonType;
  disabled?: boolean;
  loading?: boolean;
  stretch?: boolean;
  surface?: ControlSurfacePreset;
}

export type BadgeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps {
  radius?: ControlRadius;
  variant?: BadgeVariant;
  size?: BadgeSize;
}

export type SurfaceHoverMode = 'auto' | 'static';
export type SurfaceEdgeMode = 'auto' | 'local';
export type ControlSurfaceScale = 'md' | 'lg';

export interface ControlSurfaceProps {
  /** Move one indicator between content-sized navigation items. */
  navigationIndicator?: boolean;
  as?: string | Component;
  surface?: SurfacePreset;
  radius?: ControlRadius | undefined;
  hoverMode?: SurfaceHoverMode;
  edgeMode?: SurfaceEdgeMode;
  /** Uniformly scale the whole grouped control while preserving internal proportions. */
  scale?: ControlSurfaceScale;
}

export interface DockProps {
  as?: string | Component;
  /** Stack each icon above its label while keeping destinations in one row. */
  layout?: 'inline' | 'stacked';
  surface?: SurfacePreset;
  hoverMode?: SurfaceHoverMode;
  edgeMode?: SurfaceEdgeMode;
  scale?: ControlSurfaceScale;
  compact?: boolean;
  shape?: 'rounded' | 'pill';
  radius?: ControlRadius;
  navigationIndicator?: boolean;
  /** Change with the labels to animate noncompact inline navigation widths */
  widthMotionKey?: string | number;
}

export interface CardProps {
  radius?: ControlRadius;
  as?: string | Component;
  surface?: SurfacePreset;
}

export interface SegmentOption {
  value: string;
  label: string;
  disabled?: boolean;
  ariaLabel?: string;
  icon?: Component;
}

export type SegmentedControlSize = 'sm';
export type SegmentedControlShape = 'pill' | 'rounded';
/** Use `icon-label` to show labels beside icons while the group has room */
export type SegmentedControlVariant = 'text' | 'icon' | 'icon-label' | 'language';

export interface SegmentedControlProps {
  options: readonly SegmentOption[];
  modelValue?: string;
  defaultValue?: string;
  size?: SegmentedControlSize;
  shape?: SegmentedControlShape;
  radius?: ControlRadius;
  variant?: SegmentedControlVariant;
  /** Fill the available width with equal-width options */
  stretch?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  surface?: ControlSurfacePreset;
}
