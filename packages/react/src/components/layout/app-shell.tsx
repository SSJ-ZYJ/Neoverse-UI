import { appShellLayoutStyle, type SpaceToken } from '@neoverse-ui/tokens';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { mergeClassNames } from '../../internal.js';

export type UiAppShellProps = ComponentPropsWithRef<'div'> & {
  gap?: SpaceToken;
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
  children,
  aside,
  footer,
  className,
  style,
  ...rest
}: UiAppShellProps) {
  return (
    <div
      {...rest}
      className={mergeClassNames('ui-app-shell', className)}
      style={{ ...appShellLayoutStyle(gap), ...style }}
    >
      {isSupplied(header) && <div className="ui-app-shell__header">{header}</div>}
      <div className="ui-app-shell__body">
        {isSupplied(sidebar) && <div className="ui-app-shell__sidebar">{sidebar}</div>}
        <div className="ui-app-shell__content">{children}</div>
        {isSupplied(aside) && <div className="ui-app-shell__aside">{aside}</div>}
      </div>
      {isSupplied(footer) && <div className="ui-app-shell__footer">{footer}</div>}
    </div>
  );
}
