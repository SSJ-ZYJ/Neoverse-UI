import { attachLayoutReflow, attachSelectionIndicator } from '@neoverse-ui/motion';
import type { ControlRadius } from '@neoverse-ui/tokens';
import { type HTMLAttributes, useEffect, useRef } from 'react';

export interface UiPaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  page: number;
  radius?: ControlRadius;
  /** Omit for adjacent navigation when the final page is unknown. */
  totalPages?: number;
  /** Available adjacent pages when totalPages is omitted. */
  hasPrevious?: boolean;
  hasNext?: boolean;
  ariaLabel: string;
  previousLabel: string;
  nextLabel: string;
  pageLabel?: string;
  formatPageLabel?: (page: number) => string;
  onPageChange: (page: number) => void;
}

function numberedPages(current: number, count: number) {
  const pages: Array<number | 'leading-gap' | 'trailing-gap'> = [];
  if (count === 0) return pages;
  const picked = new Set([1, count]);
  const start = current <= 5 ? 1 : current >= count - 4 ? count - 4 : current - 2;
  const end = current <= 5 ? 5 : current >= count - 4 ? count : current + 2;
  for (let index = Math.max(1, start); index <= Math.min(count, end); index += 1) {
    picked.add(index);
  }
  let previous = 0;
  for (const number of [...picked].sort((a, b) => a - b)) {
    if (previous > 0 && number - previous === 2) pages.push(previous + 1);
    else if (previous > 0 && number - previous > 2) {
      pages.push(previous === 1 ? 'leading-gap' : 'trailing-gap');
    }
    pages.push(number);
    previous = number;
  }
  return pages;
}

export function UiPagination({
  page,
  radius,
  totalPages,
  hasPrevious,
  hasNext,
  ariaLabel,
  previousLabel,
  nextLabel,
  pageLabel = 'Page',
  formatPageLabel,
  onPageChange,
  className,
  ...rest
}: UiPaginationProps) {
  const numbered = totalPages !== undefined;
  const navigationRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!numbered) return;
    const navigation = navigationRef.current;
    const track = trackRef.current;
    const indicator = indicatorRef.current;
    if (!navigation || !track || !indicator) return;
    const disposeIndicator = attachSelectionIndicator(track, indicator, '[aria-current="page"]');
    const disposeLayout = attachLayoutReflow(navigation, track, 'button, .ui-pagination__ellipsis');
    return () => {
      disposeLayout();
      disposeIndicator();
    };
  }, [numbered]);
  const count = numbered && Number.isFinite(totalPages) ? Math.max(0, Math.floor(totalPages)) : 0;
  const requested = Math.max(1, Math.floor(page));
  const current = numbered ? Math.min(requested, count) : requested;
  const canGoBack = current > 1 && (numbered || hasPrevious);
  const canGoForward = numbered ? current < count : hasNext;
  const label = (value: number) => formatPageLabel?.(value) ?? `${pageLabel} ${value}`;
  const change = (next: number) => {
    if (next === current) return;
    if (next < current ? canGoBack : canGoForward) onPageChange(next);
  };
  return (
    <nav
      {...rest}
      ref={navigationRef}
      className={['ui-pagination', className].filter(Boolean).join(' ')}
      data-ui-radius={radius}
      aria-label={ariaLabel}
    >
      <button
        type="button"
        className="ui-pagination__button"
        aria-label={previousLabel}
        disabled={!canGoBack}
        onClick={() => change(current - 1)}
      >
        <span aria-hidden="true">‹</span>
      </button>
      {numbered ? (
        <div ref={trackRef} className="ui-pagination__pages">
          <span
            ref={indicatorRef}
            className="ui-pagination__indicator"
            aria-hidden="true"
            data-ready="false"
          />
          {numberedPages(current, count).map((entry) =>
            typeof entry === 'string' ? (
              <span
                key={entry}
                className="ui-pagination__ellipsis nv-appear"
                data-neoverse-motion="fade"
                aria-hidden="true"
              >
                {'…'}
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                data-neoverse-motion="fade"
                className={[
                  'ui-pagination__button nv-appear',
                  entry === current && 'ui-pagination__button--current',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-label={label(entry)}
                aria-current={entry === current ? 'page' : undefined}
                onClick={() => change(entry)}
              >
                {entry}
              </button>
            ),
          )}
        </div>
      ) : (
        <span className="ui-pagination__status" role="status" aria-current="page">
          {label(current)}
        </span>
      )}
      <button
        type="button"
        className="ui-pagination__button"
        aria-label={nextLabel}
        disabled={!canGoForward}
        onClick={() => change(current + 1)}
      >
        <span aria-hidden="true">›</span>
      </button>
    </nav>
  );
}
