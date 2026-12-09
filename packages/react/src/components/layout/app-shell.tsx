import {
  type AppShellPlacement,
  appShellLayoutStyle,
  type LayoutResponsiveTarget,
  normalizeAppShellPlacement,
  type SpaceToken,
} from '@neoverse-ui/tokens';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { mergeClassNames } from '../../internal.js';

export type UiAppShellProps = ComponentPropsWithRef<'div'> & {
  gap?: SpaceToken;
  sidebarPlacement?: AppShellPlacement;
  asidePlacement?: AppShellPlacement;
  responsiveTo?: LayoutResponsiveTarget;
  stickyHeader?: boolean;
  header?: ReactNode;
  sidebar?: ReactNode;
  aside?: ReactNode;
  footer?: ReactNode;
};

function isSupplied(content: ReactNode): boolean {
  return content != null && typeof content !== 'boolean';
}

export function UiAppShell({
  gap,
  header,
  sidebar,
  sidebarPlacement,
  children,
  aside,
  asidePlacement,
  responsiveTo,
  stickyHeader,
  footer,
  className,
  style,
  ...rest
}: UiAppShellProps) {
  const sidebarMode = normalizeAppShellPlacement(sidebarPlacement);
  const asideMode = normalizeAppShellPlacement(asidePlacement);
  return (
    <div
      {...rest}
      className={mergeClassNames('ui-app-shell', className)}
      data-nv-layout-responsive={responsiveTo === 'container' ? 'container' : undefined}
      data-nv-shell-sticky-header={stickyHeader ? '' : undefined}
      style={{ ...appShellLayoutStyle(gap), ...style }}
    >
      {isSupplied(header) && <div className="ui-app-shell__header">{header}</div>}
      <div className="ui-app-shell__body">
        {isSupplied(sidebar) && (
          <div
            className="ui-app-shell__sidebar"
            data-nv-shell-placement-lg={sidebarMode.lg === 'auto' ? undefined : sidebarMode.lg}
            data-nv-shell-placement-xl={sidebarMode.xl === 'auto' ? undefined : sidebarMode.xl}
          >
            {sidebar}
          </div>
        )}
        <div className="ui-app-shell__content">{children}</div>
        {isSupplied(aside) && (
          <div
            className="ui-app-shell__aside"
            data-nv-shell-placement-lg={asideMode.lg === 'auto' ? undefined : asideMode.lg}
            data-nv-shell-placement-xl={asideMode.xl === 'auto' ? undefined : asideMode.xl}
          >
            {aside}
          </div>
        )}
      </div>
      {isSupplied(footer) && <div className="ui-app-shell__footer">{footer}</div>}
    </div>
  );
}
