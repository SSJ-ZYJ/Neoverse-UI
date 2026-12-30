import { attachLayoutReflow } from '@neoverse-ui/motion';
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
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { InputEditor } from '../motion/input-editor.js';
import {
  type FormControlMaterialScope,
  type FormControlValidation,
  type FormControlValue,
  resolveAriaInvalid,
} from './form-control.js';
import { FormOverlayPortal } from './form-overlay-portal.js';
import { useFormOverlayPortal } from './use-form-overlay-portal.js';

export interface UiComboboxOption {
  value: FormControlValue;
  label: string;
  description?: string;
  keywords?: readonly string[];
  disabled?: boolean;
}

export interface UiComboboxProps
  extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'onChange' | 'children' | 'size'>,
    FormControlMaterialScope {
  value?: FormControlValue | null;
  options: readonly UiComboboxOption[];
  filterOption?: (option: UiComboboxOption, query: string) => boolean;
  placeholder?: string;
  emptyLabel?: string;
  allowCustom?: boolean;
  radius?: ControlRadius;
  validation?: FormControlValidation;
  ariaLabel?: string;
  toggleLabel?: string;
  onValueChange?: (value: FormControlValue | null) => void;
}

export function UiCombobox({
  value = null,
  options,
  filterOption,
  placeholder = '',
  emptyLabel = 'No results',
  allowCustom = false,
  radius,
  validation = 'none',
  ariaLabel,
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
  ...props
}: UiComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeOverride, setActiveIndex] = useState<number | null>(-1);
  const controlRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const restoringInputFocus = useRef(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const { portalTarget, portalHost, bind, release } = useFormOverlayPortal(popoverRef);
  const listboxId = `${useId()}-listbox`;
  const blocked = disabled || readOnly;
  const selectedIndex = options.findIndex((option) => String(option.value) === String(value ?? ''));
  const selected = options[selectedIndex];
  const { matches: filtered, customOption } = useMemo(
    () => filterComboboxOptions(options, query, allowCustom, filterOption),
    [options, query, allowCustom, filterOption],
  );
  const activeIndex = activeOverride ?? filtered.findIndex((option) => !option.disabled);
  const activeId = activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined;

  // biome-ignore lint/correctness/useExhaustiveDependencies: The portal binding follows the open state.
  useEffect(() => {
    const trigger = controlRef.current;
    const overlay = popoverRef.current;
    const focusReturn = inputRef.current;
    if (trigger === null || overlay === null || focusReturn === null) return;
    const options: AnchoredOverlayOptions = {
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
      showAnchoredOverlay(options);
      bind(trigger);
      return attachLayoutReflow(overlay, overlay, '.nv-appear');
    }
    release();
    hideAnchoredOverlay(options);
  }, [open, blocked]);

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

  useEffect(() => {
    if (blocked) setOpen(false);
  }, [blocked]);

  function openList() {
    if (blocked || open) return;
    setOpen(true);
    setQuery('');
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : null);
  }

  function focusInput() {
    restoringInputFocus.current = true;
    focusElement(inputRef.current);
    restoringInputFocus.current = false;
  }

  function close(focus = false) {
    setOpen(false);
    setActiveIndex(-1);
    if (focus) focusInput();
  }

  function commit(option: UiComboboxOption) {
    if (blocked || option.disabled) return;
    onValueChange?.(option.value);
    close(true);
  }

  function moveActive(direction: 1 | -1) {
    if (filtered.length === 0) return;
    let index = activeIndex;
    for (let step = 0; step < filtered.length; step += 1) {
      index = (index + direction + filtered.length) % filtered.length;
      if (!filtered[index]?.disabled) {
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
      if (option !== undefined && !option.disabled) {
        event.preventDefault();
        commit(option);
      } else if (customOption !== undefined) {
        event.preventDefault();
        commit(customOption);
      }
      return;
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === 'Home' && open) {
      event.preventDefault();
      setActiveIndex(null);
      return;
    }
    if (event.key === 'End' && open) {
      event.preventDefault();
      for (let index = filtered.length - 1; index >= 0; index -= 1) {
        if (!filtered[index]?.disabled) {
          setActiveIndex(index);
          return;
        }
      }
      return;
    }
    if (event.key === 'Tab') {
      queueMicrotask(() => close());
    }
  }

  return (
    <div className={mergeClassNames('ui-combobox', className)} data-neoverse-material={material}>
      <div ref={controlRef} className="ui-combobox__control" data-ui-radius={radius}>
        <InputEditor>
          <input
            {...props}
            ref={inputRef}
            id={id}
            data-neoverse-size-motion=""
            className={mergeClassNames(
              'ui-input ui-combobox__input',
              getSurfaceClass('auto', 'field'),
            )}
            type="text"
            role="combobox"
            autoComplete="off"
            value={open ? query : (selected?.label ?? '')}
            placeholder={placeholder}
            disabled={disabled}
            readOnly={readOnly}
            aria-label={ariaLabel}
            aria-expanded={open}
            aria-controls={listboxId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            aria-invalid={resolveAriaInvalid(ariaInvalid, validation)}
            data-validation={validation}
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
        <button
          className="ui-combobox__toggle"
          type="button"
          tabIndex={-1}
          aria-label={toggleLabel}
          disabled={blocked}
          onPointerDown={(event) => markPointerModality(event.currentTarget.ownerDocument)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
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
        >
          {filtered.map((option, index) => (
            <button
              key={`${String(option.value)}-${option.label}`}
              id={`${listboxId}-option-${index}`}
              className="ui-combobox__option nv-appear"
              type="button"
              tabIndex={-1}
              role="option"
              disabled={option.disabled}
              aria-selected={String(option.value) === String(value ?? '')}
              data-active={index === activeIndex ? '' : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => commit(option)}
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

      {name ? <input type="hidden" name={name} value={value ?? ''} /> : null}
    </div>
  );
}
