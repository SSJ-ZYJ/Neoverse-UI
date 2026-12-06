import type {
  AppShellPlacement,
  LayoutDirection,
  LayoutElement,
  LayoutResponsiveTarget,
  LayoutWidth,
  ResponsiveValue,
  SpaceToken,
} from '@neoverse-ui/tokens';
export interface GridProps {
  as?: LayoutElement;
  columns?: ResponsiveValue<number>;
  minColumnWidth?: `${number}rem`;
  responsiveTo?: LayoutResponsiveTarget;
  gap?: ResponsiveValue<SpaceToken>;
}
export interface StackProps {
  as?: LayoutElement;
  direction?: ResponsiveValue<LayoutDirection>;
  responsiveTo?: LayoutResponsiveTarget;
  gap?: ResponsiveValue<SpaceToken>;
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
}
