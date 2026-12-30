import { attachSelectionPlate } from '@neoverse-ui/motion';
import { bindElementScrollbars, focusElement } from '@neoverse-ui/overlay-runtime';
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { mergeClassNames } from '../../internal.js';

export interface UiSidebarProps {
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  /** Move one selected navigation background between active items. */
  navigationIndicator?: boolean;
  ariaLabel?: string;
  expandLabel?: string;
  collapseLabel?: string;
  header?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
  onCollapsedChange?: (collapsed: boolean) => void;
}

export function UiSidebar({
  collapsed,
  defaultCollapsed = false,
  navigationIndicator = true,
  ariaLabel = 'Sidebar',
  expandLabel = 'Expand sidebar',
  collapseLabel = 'Collapse sidebar',
  header,
  footer,
  children,
  className = '',
  onCollapsedChange,
}: UiSidebarProps) {
  const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed);
  const resolved = collapsed ?? internalCollapsed;
  const sidebar = useRef<HTMLElement | null>(null);
  const nav = useRef<HTMLDivElement | null>(null);
  const indicator = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    if (nav.current) return bindElementScrollbars(nav.current, 'vertical');
  }, []);

  useEffect(() => {
    if (!sidebar.current || !nav.current) return;
    return attachSelectionPlate(nav.current, indicator.current, '.ui-navigation-item--active', {
      draggable: navigationIndicator,
      revealSelected: true,
      focusOnRelease: focusElement,
      groupSelector: '[data-neoverse-selection-group]',
      layoutOwner: sidebar.current,
    });
  }, [navigationIndicator]);

  function toggle() {
    const next = !resolved;
    if (collapsed === undefined) setInternalCollapsed(next);
    onCollapsedChange?.(next);
  }

  return (
    <aside
      ref={sidebar}
      className={mergeClassNames('ui-sidebar', className)}
      data-collapsed={resolved ? '' : undefined}
      aria-label={ariaLabel}
    >
      <div className="ui-sidebar__header">
        <div className="ui-sidebar__brand">{header}</div>
        <button
          className="ui-sidebar__toggle"
          type="button"
          aria-expanded={!resolved}
          aria-label={resolved ? expandLabel : collapseLabel}
          title={resolved ? expandLabel : collapseLabel}
          onClick={toggle}
        >
          <svg className="ui-sidebar__toggle-glyph" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 6-6 6 6 6" />
          </svg>
        </button>
      </div>

      <div ref={nav} className="ui-sidebar__nav ui-navigation-selection-track">
        {navigationIndicator ? (
          <span
            className="ui-navigation-selection"
            ref={indicator}
            aria-hidden="true"
            data-ready="false"
          />
        ) : null}
        {children}
      </div>

      {footer ? <div className="ui-sidebar__footer">{footer}</div> : null}
    </aside>
  );
}
