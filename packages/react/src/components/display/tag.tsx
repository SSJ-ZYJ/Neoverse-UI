import { observePresenceExit, presenceVanishClassName } from '@neoverse-ui/motion';
import type { ControlRadius } from '@neoverse-ui/tokens';
import { type HTMLAttributes, type ReactNode, useLayoutEffect, useState } from 'react';
import { mergeClassNames } from '../../internal.js';

export type TagVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type TagSize = 'sm' | 'md' | 'lg';

export interface UiTagProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onSelect'> {
  radius?: ControlRadius;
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
  radius,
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
  const [leaving, setLeaving] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (!leaving) return;
    if (!removable || disabled) {
      setLeaving(null);
      return;
    }
    return observePresenceExit(leaving, () => {
      setLeaving(null);
      onRemove?.();
    });
  }, [leaving, removable, disabled, onRemove]);

  return (
    <span
      data-neoverse-size-motion=""
      {...rest}
      className={mergeClassNames('ui-tag', leaving ? presenceVanishClassName : '', className)}
      data-variant={variant}
      data-ui-radius={radius}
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
            if (!onRemove || leaving) return;
            const tag = event.currentTarget.parentElement;
            // An entrance preset (including Stagger) does not own removal.
            if (!tag || tag.hasAttribute('data-neoverse-managed-exit')) onRemove();
            else setLeaving(tag);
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
