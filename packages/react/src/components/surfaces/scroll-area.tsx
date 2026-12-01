// biome-ignore-all lint/a11y/noNoninteractiveTabindex: Scroll viewports must be keyboard focusable and labeled.
import {
  type CSSProperties,
  type ReactNode,
  type UIEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiSurface } from './surface.js';

export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';

export interface UiScrollAreaProps {
  orientation?: ScrollAreaOrientation;
  maxHeight?: string;
  /** Override the visible header or generic fallback as the scroll region's accessible name. */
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
  const headerId = useId();
  const label = ariaLabel?.trim();
  const viewportRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [atBlockStart, setAtBlockStart] = useState(true);
  const [atBlockEnd, setAtBlockEnd] = useState(true);
  const [atInlineStart, setAtInlineStart] = useState(true);
  const [atInlineEnd, setAtInlineEnd] = useState(true);

  const update = useCallback(() => {
    const viewport = viewportRef.current;
    if (viewport === null) return;
    setAtBlockStart(orientation === 'horizontal' || viewport.scrollTop <= 1);
    setAtBlockEnd(
      orientation === 'horizontal' ||
        viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <= 1,
    );
    if (orientation === 'vertical') {
      setAtInlineStart(true);
      setAtInlineEnd(true);
    } else {
      // RTL scroll offsets are negative when moving away from inline-start.
      const rtl = getComputedStyle(viewport).direction === 'rtl';
      const offset = rtl ? -viewport.scrollLeft : viewport.scrollLeft;
      setAtInlineStart(offset <= 1);
      setAtInlineEnd(viewport.scrollWidth - viewport.clientWidth - offset <= 1);
    }
  }, [orientation]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (viewport === null || content === null) return;
    const updateLayout = () => {
      viewport.style.setProperty(
        '--ui-scroll-edge-vertical-rail',
        `${viewport.offsetWidth - viewport.clientWidth}px`,
      );
      viewport.style.setProperty(
        '--ui-scroll-edge-horizontal-rail',
        `${viewport.offsetHeight - viewport.clientHeight}px`,
      );
      update();
    };
    updateLayout();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateLayout);
    observer.observe(viewport);
    observer.observe(content);
    return () => observer.disconnect();
  }, [update]);

  return (
    <UiSurface
      className={mergeClassNames('ui-scroll-area', className)}
      surface="auto"
      style={maxHeight ? { maxBlockSize: maxHeight, ...style } : style}
      data-orientation={orientation}
      data-at-block-start={atBlockStart ? 'true' : 'false'}
      data-at-block-end={atBlockEnd ? 'true' : 'false'}
      data-at-inline-start={atInlineStart ? 'true' : 'false'}
      data-at-inline-end={atInlineEnd ? 'true' : 'false'}
    >
      {header ? (
        <div id={headerId} className="ui-scroll-area__header">
          {header}
        </div>
      ) : null}
      <section
        ref={viewportRef}
        className="ui-scroll-area__viewport scrollbar-immersive"
        tabIndex={0}
        aria-label={label || 'Scroll area'}
        aria-labelledby={!label && header ? headerId : undefined}
        onScroll={(event) => {
          update();
          onScroll?.(event);
        }}
      >
        <div ref={contentRef} className="ui-scroll-area__body">
          <div className="ui-scroll-area__content">{children}</div>
          <span
            className="ui-scroll-area__shadow ui-scroll-area__shadow--block-start"
            aria-hidden="true"
          />
          <span
            className="ui-scroll-area__shadow ui-scroll-area__shadow--block-end"
            aria-hidden="true"
          />
          <span
            className="ui-scroll-area__shadow ui-scroll-area__shadow--inline-start"
            aria-hidden="true"
          />
          <span
            className="ui-scroll-area__shadow ui-scroll-area__shadow--inline-end"
            aria-hidden="true"
          />
        </div>
      </section>
    </UiSurface>
  );
}
