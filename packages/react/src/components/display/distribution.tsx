import {
  type DistributionItem,
  type DistributionVariant,
  resolveDistribution,
} from '@neoverse-ui/tokens';
import type { ComponentPropsWithRef, CSSProperties } from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiProgress } from './progress.js';

/** Provide an ordered distribution and a caption for its total */
export interface UiDistributionProps extends Omit<ComponentPropsWithRef<'dl'>, 'children'> {
  items: readonly DistributionItem[];
  label: string;
  variant?: DistributionVariant;
}

/** Render a labeled count list with proportional segments or independent bars */
export function UiDistribution({
  items,
  label,
  variant = 'ring',
  className,
  ...rest
}: UiDistributionProps) {
  const { entries, total, maximum } = resolveDistribution(items, variant);
  return (
    <dl
      aria-label={label}
      data-neoverse-size-motion=""
      {...rest}
      className={mergeClassNames('ui-distribution', `ui-distribution--${variant}`, className)}
    >
      {variant === 'ring' && (
        <div
          className="ui-distribution__total"
          style={
            {
              '--ui-distribution-rows': items.length || 1,
              '--ui-distribution-digits': String(total).length,
            } as CSSProperties
          }
        >
          <dt data-neoverse-size-motion-label="flow">{label}</dt>
          <dd>
            {total}
            <svg
              className="ui-distribution__ring"
              viewBox="0 0 100 100"
              fill="none"
              strokeWidth="10"
              aria-hidden="true"
            >
              {total === 0 ? (
                <circle className="ui-distribution__track" cx="50" cy="50" r="45" />
              ) : (
                entries.map((entry) =>
                  entry.value > 0 ? (
                    <circle
                      key={entry.id}
                      className="ui-distribution__segment"
                      data-tone={entry.tone}
                      cx="50"
                      cy="50"
                      r="45"
                      pathLength={total}
                      strokeDasharray={`${entry.value} ${total}`}
                      strokeDashoffset={-entry.offset}
                    />
                  ) : null,
                )
              )}
            </svg>
          </dd>
        </div>
      )}
      {entries.map((entry) => (
        <div key={entry.id} className="ui-distribution__item" data-tone={entry.tone}>
          <dt data-neoverse-size-motion-label="flow">{entry.label}</dt>
          <dd>
            {variant === 'bars' && (
              <UiProgress
                className="ui-distribution__bar"
                aria-hidden="true"
                size="lg"
                value={entry.value}
                max={maximum}
              />
            )}
            {entry.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
