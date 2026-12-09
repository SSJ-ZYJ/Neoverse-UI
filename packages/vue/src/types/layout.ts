import type {
  AppShellPlacement,
  GridRowSpan,
  GridSpan,
  LayoutAlign,
  LayoutBreakpoint,
  LayoutDirection,
  LayoutElement,
  LayoutGridFlow,
  LayoutGridJustify,
  LayoutJustify,
  LayoutResponsiveTarget,
  LayoutWidth,
  LayoutWrap,
  ResponsiveValue,
  SpaceToken,
  SplitPaneOrientation,
} from '@neoverse-ui/tokens';

export interface GridProps {
  as?: LayoutElement;
  columns?: ResponsiveValue<number>;
  minColumnWidth?: `${number}rem`;
  responsiveTo?: LayoutResponsiveTarget;
  gap?: ResponsiveValue<SpaceToken>;
  rowGap?: ResponsiveValue<SpaceToken>;
  columnGap?: ResponsiveValue<SpaceToken>;
  align?: ResponsiveValue<LayoutAlign>;
  justify?: ResponsiveValue<LayoutGridJustify>;
  flow?: LayoutGridFlow;
}

export interface GridItemProps {
  as?: LayoutElement;
  colSpan?: ResponsiveValue<GridSpan>;
  rowSpan?: ResponsiveValue<GridRowSpan>;
  colStart?: ResponsiveValue<number | 'auto'>;
  align?: ResponsiveValue<LayoutAlign>;
  justify?: ResponsiveValue<LayoutGridJustify>;
  responsiveTo?: LayoutResponsiveTarget;
}

export interface StackProps {
  as?: LayoutElement;
  direction?: ResponsiveValue<LayoutDirection>;
  responsiveTo?: LayoutResponsiveTarget;
  gap?: ResponsiveValue<SpaceToken>;
  align?: ResponsiveValue<LayoutAlign>;
  justify?: ResponsiveValue<LayoutJustify>;
  wrap?: ResponsiveValue<LayoutWrap>;
}

export interface ContainerProps {
  as?: LayoutElement;
  width?: LayoutWidth;
  padded?: boolean;
  queryScope?: boolean;
}

export interface AppShellProps {
  gap?: SpaceToken;
  sidebarPlacement?: AppShellPlacement;
  asidePlacement?: AppShellPlacement;
  responsiveTo?: LayoutResponsiveTarget;
  stickyHeader?: boolean;
}

export interface SplitPaneProps {
  modelValue?: number;
  defaultSize?: number;
  minPrimary?: number;
  minSecondary?: number;
  step?: number;
  orientation?: SplitPaneOrientation;
  stackBelow?: LayoutBreakpoint | undefined;
  responsiveTo?: LayoutResponsiveTarget | undefined;
  disabled?: boolean;
  ariaLabel?: string;
}
