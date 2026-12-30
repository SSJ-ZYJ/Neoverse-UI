import { attachLayoutReflow, observePresenceExit } from '@neoverse-ui/motion';
import {
  type AnchoredOverlayOptions,
  filterComboboxOptions,
  focusElement,
  hideAnchoredOverlay,
  markPointerModality,
  showAnchoredOverlay,
} from '@neoverse-ui/overlay-runtime';
import { type ControlRadius, getSurfaceClass } from '@neoverse-ui/tokens';
import {
  type ComponentPropsWithRef,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiTag } from '../display/tag.js';
import { InputEditor } from '../motion/input-editor.js';
import { useUiPresence } from '../motion/presence.js';
import type { UiComboboxOption } from './combobox.js';
import {
  type FormControlMaterialScope,
  type FormControlValidation,
  type FormControlValue,
  resolveAriaInvalid,
} from './form-control.js';
import { FormOverlayPortal } from './form-overlay-portal.js';
import { useFormOverlayPortal } from './use-form-overlay-portal.js';

export interface UiMultiSelectProps
  extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'onChange' | 'children' | 'size'>,
    FormControlMaterialScope {
  value?: readonly FormControlValue[];
  options: readonly UiComboboxOption[];
  placeholder?: string;
  emptyLabel?: string;
  maxSelected?: number;
  radius?: ControlRadius;
  validation?: FormControlValidation;
  ariaLabel?: string;
  clearLabel?: string;
  removeLabel?: string;
  toggleLabel?: string;
  onValueChange?: (value: FormControlValue[]) => void;
}

const emptySelection: readonly FormControlValue[] = [];

export function UiMultiSelect({
  value = emptySelection,
  options,
  placeholder = '',
  emptyLabel = 'No results',
  maxSelected = 0,
  radius,
  validation = 'none',
  ariaLabel,
  clearLabel = 'Clear selection',
  removeLabel = 'Remove',
  toggleLabel = 'Toggle options',
  onValueChange,
  className = '',
  disabled = false,
  readOnly = false,
  name,
  id,
  onBlur,
  onFocus,
  onPointerDown,
  'aria-invalid': ariaInvalid,
  'data-neoverse-material': material,
  'data-neoverse-glass-edge-pass': edgePass,
  ...props
}: UiMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeOverride, setActiveIndex] = useState<number | null>(null);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const restoringInputFocus = useRef(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const { portalTarget, portalHost, bind, release } = useFormOverlayPortal(popoverRef);
  const listboxId = `${useId()}-listbox`;
  const blocked = disabled || readOnly;
  const clear = useUiPresence(value.length > 0 && !blocked);
  const selected = useMemo(() => {
    const ordered = new Map<string, UiComboboxOption>();
    for (const entry of value) {
      const key = String(entry);
      const option = options.find((option) => String(option.value) === key);
      if (option) ordered.set(key, option);
    }
    return ordered;
  }, [options, value]);
  const atLimit = maxSelected > 0 && value.length >= maxSelected;
  const filtered = useMemo(
    () => filterComboboxOptions(options, query, false).matches,
    [options, query],
  );
  const isSelected = (entry: FormControlValue) => selected.has(String(entry));
  const optionDisabled = (option: UiComboboxOption) =>
    Boolean(option.disabled) || (atLimit && !isSelected(option.value));
  const activeIndex = open
    ? (activeOverride ?? filtered.findIndex((option) => !optionDisabled(option)))
    : -1;
  const activeId = activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined;

  const focusInput = useCallback(() => {
    restoringInputFocus.current = true;
    focusElement(inputRef.current);
    restoringInputFocus.current = false;
  }, []);

  // Reconcile the controlled selection before committing the row. Keep removed
  // chips in their actual slots, including any exits still in progress.
  const [tags, setTags] = useState(() => ({ selected, slots: [...selected.values()] }));
  if (tags.selected !== selected) {
    const slots = [...selected.values()];
    tags.slots.forEach((option, index) => {
      if (!isSelected(option.value)) slots.splice(index, 0, option);
    });
    setTags({ selected, slots });
  }

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field || tags.slots.length === tags.selected.size) return;
    const cleanups = tags.slots.map((option, index) => {
      const key = String(option.value);
      if (tags.selected.has(key)) return undefined;
      const chip = field.children.item(index);
      if (chip?.contains(field.ownerDocument.activeElement)) focusInput();
      return observePresenceExit(chip, () => {
        setTags((current) =>
          current.selected.has(key)
            ? current
            : { ...current, slots: current.slots.filter((slot) => slot !== option) },
        );
      });
    });
    return () => {
      for (const cleanup of cleanups) cleanup?.();
    };
  }, [tags, focusInput]);

  // The overlay tracker follows field resizing; keep the results observer
  // attached while selecting a filtered item restores the full list.
  // biome-ignore lint/correctness/useExhaustiveDependencies: The portal binding follows the open state.
  useEffect(() => {
    const trigger = fieldRef.current;
    const overlay = popoverRef.current;
    const focusReturn = inputRef.current;
    if (trigger === null || overlay === null || focusReturn === null) return;
    const overlayOptions: AnchoredOverlayOptions = {
      trigger,
      focusReturn,
      overlay,
      gapVariable: '--neoverse-combobox-popover-gap',
      leftVariable: '--neoverse-combobox-popover-left',
      topVariable: '--neoverse-combobox-popover-top',
      inlineSizeVariable: '--neoverse-combobox-popover-inline-size',
      matchTriggerWidth: true,
      placement: 'bottom-start',
      fallbackOpenClass: 'ui-overlay-panel--fallback-open',
      manual: true,
      topLayer: false,
      onDismiss: () => setOpen(false),
    };
    if (!open || blocked) return;
    showAnchoredOverlay(overlayOptions);
    bind(trigger);
    const stopReflow = attachLayoutReflow(overlay, overlay, '.nv-appear');
    return () => {
      stopReflow();
      release();
      hideAnchoredOverlay(overlayOptions);
    };
  }, [open, blocked]);

  // Retained tags and the input glide to their new slots instead of jumping when
  // the selection changes; the shared reflow runtime also animates field height.
  useEffect(() => {
    const field = fieldRef.current;
    if (field === null) return;
    return attachLayoutReflow(field, field, '.ui-multiselect__tag');
  }, []);

  useEffect(() => {
    if (blocked) setOpen(false);
  }, [blocked]);

  function openList() {
    if (blocked || open) return;
    setOpen(true);
    setQuery('');
    setActiveIndex(null);
  }

  function close(focus = false) {
    setOpen(false);
    setQuery('');
    setActiveIndex(-1);
    if (focus) focusInput();
  }

  function commitSelection(next: FormControlValue[]) {
    onValueChange?.(next);
  }

  function toggleValue(option: UiComboboxOption) {
    if (blocked || optionDisabled(option)) return;
    if (isSelected(option.value)) {
      removeValue(option.value);
    } else {
      commitSelection([...value, option.value]);
    }
    setQuery('');
    setActiveIndex(null);
    focusInput();
  }

  function removeValue(entry: FormControlValue) {
    if (blocked) return;
    if (fieldRef.current?.contains(fieldRef.current.ownerDocument.activeElement)) focusInput();
    commitSelection(value.filter((current) => String(current) !== String(entry)));
  }

  function moveActive(direction: 1 | -1) {
    if (filtered.length === 0) return;
    let index = activeIndex;
    for (let step = 0; step < filtered.length; step += 1) {
      index = (index + direction + filtered.length) % filtered.length;
      if (!optionDisabled(filtered[index] as UiComboboxOption)) {
        setActiveIndex(index);
        requestAnimationFrame(() =>
          document.getElementById(`${listboxId}-option-${index}`)?.scrollIntoView({
            block: 'nearest',
          }),
        );
        return;
      }
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (blocked) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      moveActive(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (event.key === 'Enter') {
      if (!open) {
        event.preventDefault();
        openList();
        return;
      }
      const option = filtered[activeIndex];
      if (option !== undefined) {
        event.preventDefault();
        toggleValue(option);
      }
      return;
    }
    if (event.key === 'Backspace' && query === '' && value.length > 0) {
      event.preventDefault();
      const last = value[value.length - 1];
      if (last !== undefined) removeValue(last);
      return;
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === 'Tab') {
      queueMicrotask(() => close());
    }
  }

  return (
    <div
      className={mergeClassNames('ui-multiselect', className)}
      data-ui-radius={radius}
      data-neoverse-material={material}
      data-neoverse-glass-edge-pass={edgePass}
    >
      <div
        ref={fieldRef}
        className={mergeClassNames(
          'ui-input ui-multiselect__field',
          getSurfaceClass('auto', 'field'),
        )}
        data-disabled={disabled ? '' : undefined}
        data-readonly={readOnly ? '' : undefined}
        data-validation={validation}
      >
        {tags.slots.map((option) => (
          <UiTag
            key={String(option.value)}
            className={mergeClassNames(
              'ui-multiselect__tag',
              isSelected(option.value) ? 'nv-appear' : 'nv-vanish',
            )}
            data-neoverse-managed-exit=""
            data-neoverse-motion="fade"
            size="sm"
            variant="neutral"
            removable
            removeLabel={`${removeLabel}: ${option.label}`}
            onRemove={() => removeValue(option.value)}
          >
            {option.label}
          </UiTag>
        ))}
        <InputEditor>
          <input
            {...props}
            ref={inputRef}
            id={id}
            className="ui-multiselect__input"
            type="text"
            role="combobox"
            autoComplete="off"
            value={query}
            placeholder={selected.size === 0 ? placeholder : ''}
            disabled={disabled}
            readOnly={readOnly}
            aria-label={ariaLabel}
            aria-expanded={open}
            aria-controls={listboxId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            aria-invalid={resolveAriaInvalid(ariaInvalid, validation)}
            onFocus={(event) => {
              onFocus?.(event);
              if (!restoringInputFocus.current) openList();
            }}
            onBlur={(event) => {
              delete event.currentTarget.dataset.neoverseFocusOrigin;
              onBlur?.(event);
            }}
            onPointerDown={(event) => {
              event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
              markPointerModality(event.currentTarget.ownerDocument);
              onPointerDown?.(event);
            }}
            onInput={(event) => {
              setQuery(event.currentTarget.value);
              if (!open) setOpen(true);
              setActiveIndex(null);
            }}
            onKeyDown={onKeyDown}
          />
        </InputEditor>
        {clear.mounted ? (
          <button
            ref={clear.ref}
            className={mergeClassNames(
              'ui-multiselect__clear',
              clear.leaving ? 'nv-vanish' : 'nv-appear',
            )}
            data-neoverse-motion="fade"
            type="button"
            aria-label={clearLabel}
            title={clearLabel}
            onClick={(event) => {
              event.stopPropagation();
              if (event.currentTarget === event.currentTarget.ownerDocument.activeElement) {
                focusInput();
              }
              commitSelection([]);
            }}
          >
            <svg className="ui-multiselect__clear-glyph" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        ) : null}
        <button
          className="ui-combobox__toggle"
          type="button"
          tabIndex={-1}
          aria-label={toggleLabel}
          disabled={blocked}
          onPointerDown={(event) => markPointerModality(event.currentTarget.ownerDocument)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.stopPropagation();
            if (open) close(true);
            else {
              openList();
              focusInput();
            }
          }}
        >
          <svg className="ui-combobox__toggle-glyph" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>

      <FormOverlayPortal target={portalTarget} hostRef={portalHost}>
        <div
          ref={popoverRef}
          id={listboxId}
          className={mergeClassNames(
            'ui-overlay-panel ui-combobox__popover nv-presence',
            getSurfaceClass('auto', 'overlay'),
          )}
          data-surface="auto"
          role="listbox"
          aria-multiselectable="true"
        >
          {filtered.map((option, index) => (
            <button
              key={String(option.value)}
              id={`${listboxId}-option-${index}`}
              className="ui-combobox__option nv-appear"
              type="button"
              tabIndex={-1}
              role="option"
              disabled={optionDisabled(option)}
              aria-selected={isSelected(option.value)}
              data-active={index === activeIndex ? '' : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => toggleValue(option)}
            >
              <span className="ui-combobox__option-copy">
                <span>{option.label}</span>
                {option.description ? (
                  <span className="ui-combobox__option-description">{option.description}</span>
                ) : null}
              </span>
              <svg className="ui-combobox__check" viewBox="0 0 24 24" aria-hidden="true">
                <path pathLength="1" d="m5 12 4 4L19 6" />
              </svg>
            </button>
          ))}
          {filtered.length === 0 ? (
            <p className="ui-combobox__empty nv-appear">{emptyLabel}</p>
          ) : null}
        </div>
      </FormOverlayPortal>

      {name
        ? value.map((entry) => (
            <input key={String(entry)} type="hidden" name={name} value={entry} />
          ))
        : null}
    </div>
  );
}
