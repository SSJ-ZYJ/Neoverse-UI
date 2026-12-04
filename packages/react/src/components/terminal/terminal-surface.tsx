import { attachLayoutSizeMotion } from '@neoverse-ui/motion';
import type { SurfacePreset } from '@neoverse-ui/tokens';
import { type HTMLAttributes, type ReactNode, useEffect, useRef, useState } from 'react';
import { UiIconButton } from '../actions/icon-button.js';
import { UiSurface } from '../surfaces/surface.js';
import {
  resolveTerminalTitlebar,
  type TerminalTitlebar,
  type TerminalWindowAction,
  useTerminalNavigatorHints,
} from './terminal-environment.js';
import { TerminalSegmentIconGlyph } from './terminal-segment-icon-glyph.js';
import { TerminalWindowControls } from './terminal-window-controls.js';

export interface UiTerminalSurfaceProps extends HTMLAttributes<HTMLElement> {
  title: string;
  ariaLabel?: string;
  density?: 'compact' | 'expanded';
  surface?: SurfacePreset;
  titlebar?: TerminalTitlebar;
  maximized?: boolean;
  showExpand?: boolean;
  maximizeLabel?: string;
  restoreLabel?: string;
  header?: ReactNode;
  status?: ReactNode;
  actions?: ReactNode;
  onWindowAction?: (action: TerminalWindowAction) => void;
}

export function UiTerminalSurface({
  title,
  ariaLabel,
  density = 'compact',
  surface = 'auto',
  titlebar = 'default',
  maximized,
  showExpand = true,
  maximizeLabel = 'Expand terminal',
  restoreLabel = 'Restore terminal',
  header,
  status,
  actions,
  onWindowAction,
  className = '',
  children,
  ...rest
}: UiTerminalSurfaceProps) {
  const hints = useTerminalNavigatorHints();
  const activeTitlebar = resolveTerminalTitlebar(titlebar, hints);
  const [internalMaximized, setInternalMaximized] = useState(false);
  const expanded = maximized ?? internalMaximized;
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = body.current?.parentElement;
    if (!root) return;
    return attachLayoutSizeMotion(root, {
      targets: ':scope > .ui-terminal-surface__body',
      attributes: ['data-maximized'],
      rootAttributesOnly: true,
      singleLineLabels: false,
    });
  }, []);
  const toggleExpansion = () => {
    if (maximized === undefined) setInternalMaximized(!expanded);
    onWindowAction?.('maximize');
  };
  const defaultChrome = (
    <>
      {activeTitlebar === 'macos' ? <TerminalWindowControls /> : null}
      <div className="ui-terminal-surface__title-group">
        {activeTitlebar !== 'macos' ? (
          <span className="ui-terminal-surface__app-icon" aria-hidden="true">
            <TerminalSegmentIconGlyph name="terminal" />
          </span>
        ) : null}
        <span className="ui-terminal-surface__title">{title}</span>
        {status != null ? <div className="ui-terminal-surface__status">{status}</div> : null}
      </div>
      {actions != null || showExpand ? (
        <div
          className="ui-terminal-surface__actions"
          role="toolbar"
          aria-label={`${title} actions`}
        >
          {actions}
          {showExpand ? (
            <UiIconButton
              variant="ghost"
              size="sm"
              label={expanded ? restoreLabel : maximizeLabel}
              title={expanded ? restoreLabel : maximizeLabel}
              aria-expanded={expanded}
              data-window-action="maximize"
              onClick={toggleExpansion}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path
                  d={
                    expanded
                      ? 'M8 3v5H3m18 0h-5V3M3 16h5v5m8 0v-5h5'
                      : 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5'
                  }
                />
              </svg>
            </UiIconButton>
          ) : null}
        </div>
      ) : null}
    </>
  );

  return (
    <UiSurface
      {...rest}
      as="section"
      surface={surface}
      aria-label={ariaLabel ?? rest['aria-label'] ?? title}
      data-density={density}
      data-titlebar={activeTitlebar}
      data-maximized={expanded ? 'true' : undefined}
      data-neoverse-size-motion={undefined}
      className={`ui-terminal-surface ${className}`}
    >
      <header className="ui-terminal-surface__header">{header ?? defaultChrome}</header>
      <div ref={body} className="ui-terminal-surface__body">
        {children}
      </div>
    </UiSurface>
  );
}
