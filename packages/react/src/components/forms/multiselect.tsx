import { attachLayoutReflow } from '@neoverse-ui/motion';
import {
  type AnchoredOverlayOptions,
  focusElement,
  hideAnchoredOverlay,
  markPointerModality,
  showAnchoredOverlay,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import {
  type ComponentPropsWithRef,
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiTag } from '../display/tag.js';
import type { UiComboboxOption } from './combobox.js';
import {
  type FormControlValidation,
  type FormControlValue,
  resolveAriaInvalid,
} from './form-control.js';
import { FormOverlayPortal } from './form-overlay-portal.js';
import { useFormOverlayPortal } from './use-form-overlay-portal.js';

export interface UiMultiSelectProps
  extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'onChange' | 'children' | 'size'> {
  value?: readonly FormControlValue[];
  options: readonly UiComboboxOption[];
  placeholder?: string;
  emptyLabel?: string;
  maxSelected?: number;
  validation?: FormControlValidation;
  ariaLabel?: string;
  clearLabel?: string;
  removeLabel?: string;
  toggleLabel?: string;
  onValueChange?: (value: FormControlValue[]) => void;
}

type ExitingTag = { option: UiComboboxOption; index: number };
type TagSlot =
  | { kind: 'selected'; option: UiComboboxOption }
  | { kind: 'exiting'; entry: ExitingTag };

export function UiMultiSelect({
  value = [],
  options,
  placeholder = '',
  emptyLabel = 'No results',
  maxSelected = 0,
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
  ...props
}: UiMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [exiting, setExiting] = useState<ExitingTag[]>([]);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const restoringInputFocus = useRef(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const { portalTarget, portalHost, bind, release } = useFormOverlayPortal(popoverRef);
  const listboxId = `${useId()}-listbox`;
  const blocked = disabled || readOnly;
  const selectedOptions = value
    .map((entry) => options.find((option) => String(option.value) === String(entry)))
    .filter((option): option is UiComboboxOption => option !== undefined);
  const atLimit = maxSelected > 0 && value.length >= maxSelected;
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (term === '') return [...options];
    return options.filter((option) =>
      [option.label, option.description ?? '', ...(option.keywords ?? [])]
        .join(' ')
        .toLocaleLowerCase()
        .includes(term),
    );
  }, [options, query]);
  const activeId = activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined;

  const isSelected = (entry: FormControlValue) =>
    value.some((current) => String(current) === String(entry));
  const optionDisabled = (option: UiComboboxOption) =>
    Boolean(option.disabled) || (atLimit && !isSelected(option.value));
  const firstEnabled = () => filtered.findIndex((option) => !optionDisabled(option));

  // biome-ignore lint/correctness/useExhaustiveDependencies: tag changes resize the trigger and require a reposition.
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
    if (open && !blocked) {
      showAnchoredOverlay(overlayOptions);
      bind(trigger);
    } else {
      release();
      hideAnchoredOverlay(overlayOptions);
    }
  }, [open, blocked, value]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: The binding is released once on unmount.
  useEffect(
    () => () => {
      release();
      if (popoverRef.current === null) return;
      hideAnchoredOverlay({
        overlay: popoverRef.current,
        gapVariable: '--neoverse-combobox-popover-gap',
        leftVariable: '--neoverse-combobox-popover-left',
        topVariable: '--neoverse-combobox-popover-top',
        fallbackOpenClass: 'ui-overlay-panel--fallback-open',
      });
    },
    [],
  );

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
    setActiveIndex(firstEnabled());
  }

  function focusInput() {
    restoringInputFocus.current = true;
    focusElement(inputRef.current);
    restoringInputFocus.current = false;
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
      const key = String(option.value);
      setExiting((current) => current.filter((entry) => String(entry.option.value) !== key));
    }
    setQuery('');
    setActiveIndex(firstEnabled());
    focusInput();
  }

  function animateExit(optionsToExit: UiComboboxOption[]) {
    if (optionsToExit.length === 0) return;
    setExiting((current) => [
      ...current.filter(
        (entry) => !optionsToExit.some((next) => String(next.value) === String(entry.option.value)),
      ),
      ...optionsToExit.map((option) => ({
        option,
        index: Math.max(
          0,
          selectedOptions.findIndex((selected) => String(selected.value) === String(option.value)),
        ),
      })),
    ]);
  }

  function removeValue(entry: FormControlValue) {
    if (blocked) return;
    const option = selectedOptions.find((selected) => String(selected.value) === String(entry));
    if (option !== undefined) animateExit([option]);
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

  const tagSlots: TagSlot[] = selectedOptions.map((option) => ({ kind: 'selected', option }));
  for (const entry of exiting
    .filter((current) => !isSelected(current.option.value))
    .sort((left, right) => left.index - right.index)) {
    tagSlots.splice(Math.min(entry.index, tagSlots.length), 0, { kind: 'exiting', entry });
  }

  return (
    <div className={mergeClassNames('ui-multiselect', className)}>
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
        {tagSlots.map((slot) =>
          slot.kind === 'selected' ? (
            <UiTag
              key={String(slot.option.value)}
              className="ui-multiselect__tag nv-appear"
              data-neoverse-motion="fade"
              size="sm"
              variant="neutral"
              removable
              removeLabel={`${removeLabel}: ${slot.option.label}`}
              onRemove={() => removeValue(slot.option.value)}
            >
              {slot.option.label}
            </UiTag>
          ) : (
            <UiTag
              key={`exit-${String(slot.entry.option.value)}`}
              className="ui-multiselect__tag nv-vanish"
              data-neoverse-motion="fade"
              size="sm"
              variant="neutral"
              removable
              inert
              onAnimationEnd={(event) => {
                if (event.target !== event.currentTarget) return;
                setExiting((current) => current.filter((entry) => entry !== slot.entry));
              }}
            >
              {slot.entry.option.label}
            </UiTag>
          ),
        )}
        <input
          {...props}
          ref={inputRef}
          id={id}
          className="ui-multiselect__input"
          type="text"
          role="combobox"
          autoComplete="off"
          value={query}
          placeholder={selectedOptions.length === 0 ? placeholder : ''}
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
            setActiveIndex(firstEnabled());
          }}
          onKeyDown={onKeyDown}
        />
        {value.length > 0 && !blocked ? (
          <button
            className="ui-multiselect__clear"
            type="button"
            aria-label={clearLabel}
            title={clearLabel}
            onClick={(event) => {
              event.stopPropagation();
              animateExit(selectedOptions);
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
          data-neoverse-overlay-motion="local"
        >
          {filtered.map((option, index) => (
            <button
              key={`${String(option.value)}-${option.label}`}
              id={`${listboxId}-option-${index}`}
              className="ui-combobox__option"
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
              {isSelected(option.value) ? (
                <svg className="ui-combobox__check" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m5 12 4 4L19 6" />
                </svg>
              ) : null}
            </button>
          ))}
          {filtered.length === 0 ? <p className="ui-combobox__empty">{emptyLabel}</p> : null}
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
