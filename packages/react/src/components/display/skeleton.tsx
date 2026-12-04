import type { CSSProperties, HTMLAttributes } from 'react';

export type SkeletonVariant = 'text' | 'title' | 'avatar' | 'circle' | 'rect';
export type SkeletonEffect = 'shimmer' | 'pulse' | 'none';

export interface UiSkeletonProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  variant?: SkeletonVariant;
  effect?: SkeletonEffect;
  width?: string | number;
  height?: string | number;
  radius?: string;
  lines?: number;
}

export function UiSkeleton({
  variant = 'text',
  effect = 'shimmer',
  width,
  height,
  radius,
  lines,
  style,
  className = '',
  ...rest
}: UiSkeletonProps) {
  const barClass = `ui-skeleton skeleton-surface ui-skeleton--${variant} ui-skeleton--${effect === 'none' ? 'static' : effect}`;
  const lineCount = typeof lines === 'number' && Number.isFinite(lines) ? Math.floor(lines) : 0;

  if (lineCount === 1) {
    return (
      <span
        {...rest}
        aria-hidden="true"
        className={className ? `ui-skeleton-line ${className}` : 'ui-skeleton-line'}
        style={style}
      >
        <span
          data-effect={effect}
          className={barClass}
          style={width === undefined ? undefined : ({ width } as CSSProperties)}
        />
      </span>
    );
  }

  if (lineCount > 1) {
    const lineKeys = Array.from(
      { length: lineCount },
      (_, offset) => `skeleton-line-${offset + 1}`,
    );
    return (
      <span
        {...rest}
        aria-hidden="true"
        className={className ? `ui-skeleton-lines ${className}` : 'ui-skeleton-lines'}
        style={
          {
            ...style,
            ...(width === undefined ? {} : { width }),
          } as CSSProperties
        }
      >
        {lineKeys.map((lineKey) => (
          <span key={lineKey} className="ui-skeleton-line">
            <span data-effect={effect} className={barClass} />
          </span>
        ))}
      </span>
    );
  }

  return (
    <span
      {...rest}
      aria-hidden="true"
      data-effect={effect}
      className={className ? `${barClass} ${className}` : barClass}
      style={
        {
          ...style,
          ...(width === undefined ? {} : { width }),
          ...(height === undefined ? {} : { height }),
          ...(variant === 'rect' && radius !== undefined ? { '--ui-skeleton-radius': radius } : {}),
        } as CSSProperties
      }
    />
  );
}
