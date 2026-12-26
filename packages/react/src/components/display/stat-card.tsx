import type { SurfacePreset } from '@neoverse-ui/tokens';
import type { HTMLAttributes, ReactNode } from 'react';
import { UiSurface } from '../surfaces/surface.js';

export interface UiStatCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  label: ReactNode;
  value: ReactNode;
  unit?: string;
  trend?: ReactNode;
  footnote?: ReactNode;
  surface?: SurfacePreset;
}

export function UiStatCard({
  label,
  value,
  unit,
  trend,
  footnote,
  surface = 'auto',
  className = '',
  ...rest
}: UiStatCardProps) {
  return (
    <UiSurface
      data-neoverse-size-motion=""
      {...rest}
      surface={surface}
      className={`ui-stat-card ${className}`}
    >
      <dl className="ui-stat-card__metric" data-neoverse-size-motion-label="flow">
        <dt className="ui-stat-card__label">{label}</dt>
        <dd className="ui-stat-card__value">
          {value}
          {unit ? <span className="ui-stat-card__unit">{unit}</span> : null}
        </dd>
      </dl>
      {trend != null ? (
        <p className="ui-stat-card__trend" data-neoverse-size-motion-label="flow">
          <span>{trend}</span>
        </p>
      ) : null}
      {footnote != null ? (
        <p className="ui-stat-card__footnote" data-neoverse-size-motion-label="flow">
          <span>{footnote}</span>
        </p>
      ) : null}
    </UiSurface>
  );
}
