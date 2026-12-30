import {
  type AnchoredOverlayOptions,
  hideAnchoredOverlay,
  showAnchoredOverlay,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiIconButton } from '../actions/icon-button.js';
import { useUiPresence } from '../motion/presence.js';
import { resolveAriaInvalid } from './form-control.js';
import { UiInput, type UiInputProps } from './input.js';
import { UiInputGroup } from './input-group.js';

const panelClass = getSurfaceClass('auto', 'overlay');

/** Native search input attributes and independently composed filter controls */
export interface UiSearchBoxProps
  extends Omit<
    UiInputProps,
    | 'type'
    | 'value'
    | 'defaultValue'
    | 'onChange'
    | 'children'
    | 'incrementLabel'
    | 'decrementLabel'
  > {
  value?: string;
  onValueChange?: (value: string) => void;
  clearLabel?: string;
  filterLabel?: string;
  filters?: ReactNode;
}

/** Compose a controlled query and optional filters without owning search results */
export function UiSearchBox({
  value = '',
  onValueChange,
  clearLabel = 'Clear search',
  filterLabel = 'Filters',
  filters,
  disabled = false,
  readOnly = false,
  radius,
  validation = 'none',
  onClick,
  onKeyDown,
  className,
  style,
  'aria-invalid': ariaInvalid,
  'data-neoverse-material': material,
  'data-neoverse-glass-edge-pass': edgePass,
  ...inputProps
}: UiSearchBoxProps) {
  const root = useRef<HTMLDivElement>(null);
  const canClear = Boolean(value && !disabled && !readOnly);
  const clear = useUiPresence(canClear);
  const panel = useRef<HTMLFieldSetElement>(null);
  const panelId = `${useId()}-filters`;
  const [opener, setOpener] = useState<HTMLElement | null>(null);
  const hasFilters = filters != null && typeof filters !== 'boolean';

  useLayoutEffect(() => {
    if (opener === null) return;
    if (!hasFilters || !root.current || !panel.current) {
      setOpener(null);
      return;
    }
    const options: AnchoredOverlayOptions = {
      trigger: root.current,
      focusReturn: opener,
      overlay: panel.current,
      topLayer: false,
      manual: true,
      matchTriggerWidth: true,
      gapVariable: '--neoverse-overlay-gap',
      leftVariable: '--neoverse-overlay-left',
      topVariable: '--neoverse-overlay-top',
      inlineSizeVariable: '--neoverse-overlay-inline-size',
      fallbackOpenClass: 'ui-overlay-panel--fallback-open',
      onDismiss: () => setOpener(null),
    };
    showAnchoredOverlay(options);
    return () => hideAnchoredOverlay(options);
  }, [opener, hasFilters]);

  function clearQuery() {
    root.current
      ?.querySelector<HTMLInputElement>('.ui-search-box__input')
      ?.focus({ preventScroll: true });
    onValueChange?.('');
  }

  return (
    <div
      ref={root}
      className={mergeClassNames('ui-search-box', className)}
      style={style}
      data-neoverse-material={material}
      data-neoverse-glass-edge-pass={edgePass}
      data-neoverse-size-motion=""
    >
      <UiInputGroup
        className="ui-search-box__query"
        radius={radius}
        disabled={disabled}
        validation={validation}
        prefix={
          <svg className="ui-search-box__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="6" />
            <path d="m16 16 4 4" />
          </svg>
        }
        suffix={
          clear.mounted || hasFilters ? (
            <>
              {clear.mounted && (
                <UiIconButton
                  ref={clear.ref}
                  className={clear.leaving ? 'nv-vanish' : 'nv-appear'}
                  data-neoverse-motion="fade"
                  label={clearLabel}
                  size="sm"
                  variant="ghost"
                  surface="none"
                  onClick={clearQuery}
                >
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="m6 6 12 12M18 6 6 18" />
                  </svg>
                </UiIconButton>
              )}
              {hasFilters && (
                <UiIconButton
                  label={filterLabel}
                  aria-controls={panelId}
                  aria-expanded={opener !== null}
                  size="sm"
                  variant="ghost"
                  surface="none"
                  onClick={(event) => setOpener(opener === null ? event.currentTarget : null)}
                >
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M4 6h16l-6 7v4l-4 2v-6L4 6Z" />
                  </svg>
                </UiIconButton>
              )}
            </>
          ) : null
        }
      >
        <UiInput
          {...inputProps}
          className="ui-search-box__input"
          type="search"
          value={value}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={resolveAriaInvalid(ariaInvalid, validation)}
          onChange={(event) => onValueChange?.(event.currentTarget.value)}
          onClick={(event) => {
            onClick?.(event);
            if (hasFilters && opener === null && !event.defaultPrevented) {
              setOpener(event.currentTarget);
            }
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || event.nativeEvent.isComposing) return;
            if (event.key === 'ArrowDown' && hasFilters) {
              event.preventDefault();
              if (opener === null) setOpener(event.currentTarget);
            } else if (event.key === 'Escape' && opener === null && canClear) {
              event.preventDefault();
              event.stopPropagation();
              clearQuery();
            }
          }}
        />
      </UiInputGroup>
      {hasFilters && (
        <fieldset
          ref={panel}
          id={panelId}
          className={`ui-overlay-panel ui-search-box__filters nv-presence ${panelClass}`}
          data-surface="auto"
          aria-label={filterLabel}
        >
          {filters}
        </fieldset>
      )}
    </div>
  );
}
