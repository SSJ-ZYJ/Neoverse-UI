import type { HTMLAttributes, ReactNode } from 'react';
import { mergeClassNames } from '../../internal.js';

export type TagVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type TagSize = 'sm' | 'md' | 'lg';

export interface UiTagProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onSelect'> {
  variant?: TagVariant;
  size?: TagSize;
  selected?: boolean;
  interactive?: boolean;
  removable?: boolean;
  disabled?: boolean;
  removeLabel?: string;
  onSelectedChange?: (selected: boolean) => void;
  onRemove?: () => void;
  children?: ReactNode;
}

export function UiTag({
  variant = 'neutral',
  size = 'md',
  selected = false,
  interactive = false,
  removable = false,
  disabled = false,
  removeLabel = 'Remove',
  onSelectedChange,
  onRemove,
  className = '',
  children,
  ...rest
}: UiTagProps) {
  return (
    <span
      data-neoverse-size-motion=""
      {...rest}
      className={mergeClassNames('ui-tag', className)}
      data-variant={variant}
      data-size={size}
      data-selected={selected ? 'true' : undefined}
      data-interactive={interactive ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
    >
      {interactive ? (
        <button
          className="ui-tag__action"
          type="button"
          disabled={disabled}
          aria-pressed={selected}
          onClick={() => {
            if (!disabled) onSelectedChange?.(!selected);
          }}
        >
          <span className="ui-tag__label" data-neoverse-size-motion-label="">
            {children}
          </span>
        </button>
      ) : (
        <span className="ui-tag__label" data-neoverse-size-motion-label="">
          {children}
        </span>
      )}
      {removable ? (
        <button
          className="ui-tag__remove"
          type="button"
          disabled={disabled}
          aria-label={removeLabel}
          title={removeLabel}
          onClick={(event) => {
            event.stopPropagation();
            onRemove?.();
          }}
        >
          <svg className="ui-tag__remove-glyph" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      ) : null}
    </span>
  );
}
