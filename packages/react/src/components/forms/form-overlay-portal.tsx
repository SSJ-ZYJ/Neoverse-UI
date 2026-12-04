import type { ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';

/** Moves a form panel to the document layer once the host is mounted. */
export function FormOverlayPortal({
  target,
  hostRef,
  children,
}: {
  target: HTMLElement | null;
  hostRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  if (target === null) return <>{children}</>;
  return createPortal(
    <div ref={hostRef} className="ui-overlay-portal">
      {children}
    </div>,
    target,
  );
}
