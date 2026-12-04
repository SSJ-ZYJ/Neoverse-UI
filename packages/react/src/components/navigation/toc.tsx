import { attachSelectionPlate } from '@neoverse-ui/motion';
import type { TableOfContentsAppearance } from '@neoverse-ui/tokens';
import {
  type CSSProperties,
  type HTMLAttributes,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiNavigationItem } from './navigation-item.js';

export type TableOfContentsItem = {
  id: string;
  label: string;
  level?: number;
};

export interface UiTableOfContentsProps extends HTMLAttributes<HTMLElement> {
  items: readonly TableOfContentsItem[];
  activeId?: string;
  ariaLabel: string;
  /** Select the outline style without changing the links or their scroll tracking. */
  appearance?: TableOfContentsAppearance;
  offset?: number;
  maxLevel?: number;
  onActiveChange?: (id: string) => void;
}

export function UiTableOfContents({
  items,
  activeId,
  ariaLabel,
  appearance = 'rail',
  offset = 96,
  maxLevel = 6,
  onActiveChange,
  className = '',
  ...rest
}: UiTableOfContentsProps) {
  const visibleItems = useMemo(
    () => items.filter((item) => (item.level ?? 1) <= maxLevel),
    [items, maxLevel],
  );
  const [internalActive, setInternalActive] = useState(activeId ?? visibleItems[0]?.id ?? '');
  const active = activeId ?? internalActive;
  const activeRef = useRef(active);
  activeRef.current = active;
  const frame = useRef(0);
  const nav = useRef<HTMLElement | null>(null);
  const indicator = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!nav.current || !indicator.current) return;
    return attachSelectionPlate(nav.current, indicator.current, '.ui-navigation-item--active');
  }, []);

  const updateActive = useCallback(
    (id: string) => {
      if (id === '' || id === activeRef.current) return;
      setInternalActive(id);
      onActiveChange?.(id);
    },
    [onActiveChange],
  );

  useEffect(() => {
    if (activeId !== undefined) setInternalActive(activeId);
  }, [activeId]);

  useEffect(() => {
    const measure = () => {
      let current = visibleItems[0]?.id ?? '';
      for (const item of visibleItems) {
        const element = document.getElementById(item.id);
        if (element === null) continue;
        if (element.getBoundingClientRect().top <= offset) current = item.id;
      }
      if (current !== '') updateActive(current);
    };
    const schedule = () => {
      if (frame.current !== 0) return;
      frame.current = window.requestAnimationFrame(() => {
        frame.current = 0;
        measure();
      });
    };
    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', schedule, { passive: true });
    schedule();
    return () => {
      window.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      if (frame.current !== 0) window.cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [visibleItems, offset, updateActive]);

  useEffect(() => {
    setInternalActive((current) =>
      visibleItems.some((item) => item.id === current) ? current : (visibleItems[0]?.id ?? ''),
    );
  }, [visibleItems]);

  return (
    <nav
      {...rest}
      ref={nav}
      className={mergeClassNames(
        'ui-toc ui-navigation-selection-track',
        `ui-toc--${appearance}`,
        className,
      )}
      aria-label={ariaLabel}
      data-neoverse-size-motion=""
    >
      <span
        className="ui-navigation-selection"
        ref={indicator}
        aria-hidden="true"
        data-ready="false"
      />
      <ol className="ui-toc__list">
        {visibleItems.map((item, index) => (
          <li key={item.id}>
            <UiNavigationItem
              className={mergeClassNames(
                'ui-toc__link',
                (item.level ?? 1) <= 1 && 'ui-toc__link--root',
              )}
              href={`#${item.id}`}
              label={item.label}
              active={item.id === active}
              indicatorPlacement="start"
              icon={
                appearance === 'bulleted' ? (
                  <span className="ui-toc__bullet" />
                ) : appearance === 'numbered' ? (
                  <span className="ui-toc__number">{index + 1}</span>
                ) : undefined
              }
              aria-current={item.id === active ? 'location' : undefined}
              style={
                {
                  '--ui-toc-level': Math.max(0, (item.level ?? 1) - 1),
                } as CSSProperties
              }
              onClick={() => {
                // Scroll tracking owns existing targets so smooth jumps do not briefly select ahead.
                if (!document.getElementById(item.id)) updateActive(item.id);
              }}
            />
          </li>
        ))}
      </ol>
    </nav>
  );
}
