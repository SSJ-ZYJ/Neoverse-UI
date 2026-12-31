import { getSurfaceClass } from '@neoverse-ui/tokens';
import type { HTMLAttributes, ReactNode } from 'react';

const groupMaterial = getSurfaceClass('auto', 'group');

export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  time?: string;
  dateTime?: string;
}

export interface UiTimelineProps extends HTMLAttributes<HTMLOListElement> {
  items: readonly TimelineItem[];
  ariaLabel?: string;
  renderItem?: (state: { item: TimelineItem; index: number }) => ReactNode;
}

export function UiTimeline({
  items,
  ariaLabel,
  renderItem,
  className = '',
  ...rest
}: UiTimelineProps) {
  return (
    <ol
      data-neoverse-size-motion=""
      {...rest}
      aria-label={ariaLabel ?? rest['aria-label']}
      className={`ui-timeline ${className}`}
    >
      {items.map((item, index) => (
        <li key={item.id} className="ui-timeline__item">
          <span
            data-surface="auto"
            className={`ui-surface ui-timeline__node ${groupMaterial}`}
            aria-hidden="true"
          >
            <span className="ui-timeline__dot" />
          </span>
          <div
            data-surface="auto"
            data-neoverse-size-motion=""
            className={`ui-surface ui-timeline__content ${groupMaterial}`}
          >
            {renderItem ? (
              renderItem({ item, index })
            ) : (
              <>
                {item.time ? (
                  <time
                    className="ui-timeline__time"
                    dateTime={item.dateTime || undefined}
                    data-neoverse-size-motion-label="flow"
                  >
                    {item.time}
                  </time>
                ) : null}
                <p className="ui-timeline__title" data-neoverse-size-motion-label="flow">
                  {item.title}
                </p>
                {item.description ? (
                  <p className="ui-timeline__description" data-neoverse-size-motion-label="flow">
                    {item.description}
                  </p>
                ) : null}
              </>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
