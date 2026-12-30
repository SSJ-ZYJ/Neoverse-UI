import { type ReactNode, useState } from 'react';
import { UiScrollbar } from '../surfaces/scrollbar.js';

export function TerminalScrollRow({
  viewportClass,
  children,
}: {
  viewportClass: string;
  children: ReactNode;
}) {
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  return (
    <div className="ui-terminal-scroll-row">
      <div ref={setViewport} className={viewportClass}>
        {children}
      </div>
      <UiScrollbar target={viewport} orientation="horizontal" />
    </div>
  );
}
