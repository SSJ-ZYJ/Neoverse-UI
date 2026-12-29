import type { HTMLAttributes } from 'react';
import { TerminalScrollRow } from './terminal-scroll-row.js';

export interface UiTerminalLineProps extends HTMLAttributes<HTMLDivElement> {
  kind?: 'command' | 'text' | 'status';
  tone?: 'normal' | 'muted' | 'success' | 'error';
  preformatted?: boolean;
  text?: string;
}

export function UiTerminalLine({
  kind = 'text',
  tone = 'normal',
  preformatted = false,
  text,
  className = '',
  children,
  ...rest
}: UiTerminalLineProps) {
  return (
    <div
      {...rest}
      className={`ui-terminal-line ${className}`}
      data-kind={kind}
      data-tone={tone}
      data-preformatted={preformatted ? 'true' : 'false'}
    >
      {preformatted ? (
        <TerminalScrollRow viewportClass="ui-terminal-line__content">
          {children ?? text}
        </TerminalScrollRow>
      ) : (
        (children ?? text)
      )}
    </div>
  );
}
