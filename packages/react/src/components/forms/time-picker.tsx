import {
  bindTimeWheels,
  normalizeTimeInput,
  parseTimeInput,
  timeColumns,
} from '@neoverse-ui/overlay-runtime';
import type { ControlRadius } from '@neoverse-ui/tokens';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiButton } from '../actions/button.js';
import { UiPopover } from '../overlays/popover.js';
import type { FormControlMaterialScope, FormControlValidation } from './form-control.js';
import { UiInput } from './input.js';
import { UiInputGroup } from './input-group.js';

/** Controlled 24-hour time entry with a localized wheel dialog. */
export interface UiTimePickerProps extends FormControlMaterialScope {
  value?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  inputId?: string;
  placeholder?: string;
  ariaLabel?: string;
  adjustLabel?: string;
  hourLabel?: string;
  minuteLabel?: string;
  cancelLabel?: string;
  confirmLabel?: string;
  readOnly?: boolean;
  disabled?: boolean;
  radius?: ControlRadius;
  validation?: FormControlValidation;
  className?: string;
}

/** Edit a wall time directly or confirm a temporary hour and minute selection. */
export function UiTimePicker({
  value = '',
  onValueChange,
  name,
  inputId,
  placeholder = 'HH:mm',
  ariaLabel = 'Time',
  adjustLabel = `Adjust ${ariaLabel}`,
  hourLabel = 'Hour',
  minuteLabel = 'Minute',
  cancelLabel = 'Cancel',
  confirmLabel = 'Done',
  readOnly = false,
  disabled = false,
  radius,
  validation = 'none',
  className,
  'data-neoverse-material': material,
  'data-neoverse-glass-edge-pass': edgePass,
}: UiTimePickerProps) {
  const id = useId();
  const wheels = useRef<HTMLDivElement>(null);
  const icon = useRef<SVGSVGElement>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<
    ({ source: string } & NonNullable<ReturnType<typeof parseTimeInput>>) | null
  >(null);
  const locked = disabled || readOnly;
  const open = draft !== null && !locked;
  const state =
    editing && validation === 'error'
      ? 'none'
      : !editing && value && !parseTimeInput(value)
        ? 'error'
        : validation;

  useEffect(() => {
    setDraft((previous) => (locked || previous?.source !== value ? null : previous));
  }, [locked, value]);
  useLayoutEffect(() => {
    if (!open || !wheels.current) return;
    return bindTimeWheels(wheels.current, (unit, next) => {
      setDraft((previous) =>
        previous && previous[unit] !== next ? { ...previous, [unit]: next } : previous,
      );
    });
  }, [open]);

  function close() {
    icon.current?.closest('button')?.focus({ preventScroll: true });
    setDraft(null);
  }

  function confirm() {
    if (!draft || locked) return;
    onValueChange?.(
      `${String(draft.hour).padStart(2, '0')}:${String(draft.minute).padStart(2, '0')}`,
    );
    close();
  }

  return (
    <UiInputGroup
      className={mergeClassNames('ui-time-picker', className)}
      radius={radius}
      data-neoverse-material={material}
      data-neoverse-glass-edge-pass={edgePass}
      ariaLabel={ariaLabel}
      disabled={disabled}
      validation={state}
    >
      <UiInput
        id={inputId}
        name={name}
        value={value}
        disabled={disabled}
        readOnly={readOnly}
        validation={state}
        aria-label={ariaLabel}
        inputMode="numeric"
        autoComplete="off"
        maxLength={5}
        pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
        placeholder={placeholder}
        onFocus={(event) => {
          setEditing(true);
          event.currentTarget.select();
        }}
        onBlur={() => setEditing(false)}
        onChange={(event) => onValueChange?.(normalizeTimeInput(event.currentTarget.value))}
      />
      <UiPopover
        className="ui-time-picker__trigger"
        open={open}
        disabled={locked}
        ariaLabel={adjustLabel}
        placement="bottom-end"
        triggerSize="sm"
        triggerVariant="ghost"
        onOpenChange={(show) =>
          setDraft(
            show && !locked
              ? { source: value, ...(parseTimeInput(value) ?? { hour: 0, minute: 0 }) }
              : null,
          )
        }
        trigger={
          <svg
            ref={icon}
            role="img"
            aria-label={adjustLabel}
            className="ui-time-picker__icon"
            viewBox="0 0 24 24"
          >
            <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2" />
          </svg>
        }
      >
        {open && (
          <div className="ui-time-picker__panel">
            <div className="ui-time-picker__labels" aria-hidden="true">
              <span>{hourLabel}</span>
              <span>{minuteLabel}</span>
            </div>
            <div ref={wheels} className="ui-time-picker__wheels">
              {timeColumns.map(({ unit, rows }) => (
                <div
                  key={unit}
                  className="ui-time-picker__wheel"
                  role="listbox"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === 'Escape') {
                      event.preventDefault();
                      if (event.key === 'Enter') confirm();
                      else close();
                    }
                  }}
                  tabIndex={0}
                  data-time-unit={unit}
                  aria-label={unit === 'hour' ? hourLabel : minuteLabel}
                  aria-activedescendant={`${id}-${unit}-${draft[unit]}`}
                >
                  {rows.map(({ value: option, label, index, primary }) =>
                    primary ? (
                      <div
                        id={`${id}-${unit}-${option}`}
                        key={index}
                        className="ui-time-picker__option"
                        role="option"
                        tabIndex={-1}
                        aria-selected={draft[unit] === option}
                      >
                        {label}
                      </div>
                    ) : (
                      <div key={index} className="ui-time-picker__option" aria-hidden="true">
                        {label}
                      </div>
                    ),
                  )}
                </div>
              ))}
            </div>
            <div className="ui-time-picker__actions">
              <UiButton type="button" variant="ghost" size="sm" onClick={close}>
                {cancelLabel}
              </UiButton>
              <UiButton type="button" size="sm" onClick={confirm}>
                {confirmLabel}
              </UiButton>
            </div>
          </div>
        )}
      </UiPopover>
    </UiInputGroup>
  );
}
