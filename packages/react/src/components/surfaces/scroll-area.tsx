import {
  type CSSProperties,
  type ReactNode,
  type UIEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';

export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';

export interface UiScrollAreaProps {
  orientation?: ScrollAreaOrientation;
  maxHeight?: string;
  ariaLabel?: string;
  header?: ReactNode;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  onScroll?: (event: UIEvent<HTMLElement>) => void;
}

export function UiScrollArea({
  orientation = 'vertical',
  maxHeight,
  ariaLabel,
  header,
  children,
  className = '',
  style,
  onScroll,
}: UiScrollAreaProps) {
  const viewportRef = useRef<HTMLElement | null>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  function update() {
    const viewport = viewportRef.current;
    if (viewport === null) return;
    setAtStart(viewport.scrollTop <= 0 && viewport.scrollLeft <= 0);
    setAtEnd(
      viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 1 &&
        viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 1,
    );
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: the observer re-attaches only for the mounted viewport.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (viewport === null || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    if (viewport.firstElementChild !== null) observer.observe(viewport.firstElementChild);
    update();
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={mergeClassNames('ui-scroll-area', className)}
      style={style}
      data-orientation={orientation}
      data-at-start={atStart ? 'true' : 'false'}
      data-at-end={atEnd ? 'true' : 'false'}
    >
      <section
        ref={viewportRef}
        className="ui-scroll-area__viewport"
        aria-label={ariaLabel}
        style={maxHeight ? { maxBlockSize: maxHeight } : undefined}
        onScroll={(event) => {
          update();
          onScroll?.(event);
        }}
      >
        {header ? <div className="ui-scroll-area__header">{header}</div> : null}
        <div className="ui-scroll-area__content">{children}</div>
      </section>
      <span className="ui-scroll-area__shadow ui-scroll-area__shadow--start" aria-hidden="true" />
      <span className="ui-scroll-area__shadow ui-scroll-area__shadow--end" aria-hidden="true" />
    </div>
  );
}
