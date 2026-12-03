import {
  type AnchoredOverlayOptions,
  focusElement,
  hideAnchoredOverlay,
  markPointerModality,
  resolveCalendarWeekStart,
  showAnchoredOverlay,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import { mergeClassNames } from '../../internal.js';
import { type FormControlValidation, resolveAriaInvalid } from './form-control.js';
import { FormOverlayPortal } from './form-overlay-portal.js';
import { useFormOverlayPortal } from './use-form-overlay-portal.js';

export interface UiDatePickerProps {
  value?: string | null;
  min?: string;
  max?: string;
  name?: string;
  placeholder?: string;
  ariaLabel?: string;
  /** Sunday = 0; when omitted, use the locale's first weekday. */
  firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  previousMonthLabel?: string;
  nextMonthLabel?: string;
  todayLabel?: string;
  clearLabel?: string;
  locale?: string;
  disabled?: boolean;
  readOnly?: boolean;
  validation?: FormControlValidation;
  className?: string;
  onValueChange?: (value: string | null) => void;
}

interface DateParts {
  year: number;
  month: number;
  day: number;
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function toIso(parts: DateParts) {
  return `${parts.year}-${pad(parts.month + 1)}-${pad(parts.day)}`;
}

function parseIso(value: string | null | undefined): DateParts | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match === null) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
    return null;
  }
  return { year, month, day };
}

function partsFromDate(date: Date): DateParts {
  return { year: date.getFullYear(), month: date.getMonth(), day: date.getDate() };
}

export function UiDatePicker({
  value = null,
  min,
  max,
  name,
  placeholder = 'Select a date',
  ariaLabel,
  firstDayOfWeek,
  previousMonthLabel = 'Previous month',
  nextMonthLabel = 'Next month',
  todayLabel = 'Today',
  clearLabel = 'Clear date',
  locale,
  disabled = false,
  readOnly = false,
  validation = 'none',
  className = '',
  onValueChange,
}: UiDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [activeIso, setActiveIso] = useState('');
  const [view, setViewState] = useState(() => {
    const parts = parseIso(value) ?? partsFromDate(new Date());
    return { year: parts.year, month: parts.month };
  });
  const fieldRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const { portalTarget, portalHost, bind, release } = useFormOverlayPortal(popoverRef);
  const dialogId = `${useId()}-date-picker`;
  const blocked = disabled || readOnly;
  const selectedParts = parseIso(value);
  const todayIso = toIso(partsFromDate(new Date()));
  const weekStart = useMemo(
    () => resolveCalendarWeekStart(firstDayOfWeek, locale),
    [firstDayOfWeek, locale],
  );
  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(view.year, view.month, 1));
  const fieldLabel = selectedParts
    ? new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(selectedParts.year, selectedParts.month, selectedParts.day))
    : '';
  const weekdayFormatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const weekdayLabels = Array.from({ length: 7 }, (_, index) => {
    const day = (index + weekStart) % 7;
    return weekdayFormatter.format(new Date(2024, 0, 7 + day));
  });
  const cells = useMemo(() => {
    const first = new Date(view.year, view.month, 1);
    const offset = (first.getDay() - weekStart + 7) % 7;
    const start = new Date(view.year, view.month, 1 - offset);
    const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      const parts = partsFromDate(date);
      const iso = toIso(parts);
      return {
        iso,
        day: parts.day,
        outside: parts.month !== view.month,
        disabled: (min !== undefined && iso < min) || (max !== undefined && iso > max),
        today: iso === todayIso,
        selected: iso === value,
        label: dateFormatter.format(date),
      };
    });
  }, [view, min, max, value, todayIso, locale, weekStart]);
  const todayDisabled =
    (min !== undefined && todayIso < min) || (max !== undefined && todayIso > max);

  // biome-ignore lint/correctness/useExhaustiveDependencies: opening only re-syncs the anchored overlay.
  useEffect(() => {
    const trigger = fieldRef.current;
    const overlay = popoverRef.current;
    if (trigger === null || overlay === null) return;
    const options: AnchoredOverlayOptions = {
      trigger,
      overlay,
      gapVariable: '--neoverse-date-picker-popover-gap',
      leftVariable: '--neoverse-date-picker-popover-left',
      topVariable: '--neoverse-date-picker-popover-top',
      placement: 'bottom-start',
      fallbackOpenClass: 'ui-overlay-panel--fallback-open',
      manual: true,
      topLayer: false,
      onDismiss: () => close(false),
    };
    if (open) {
      showAnchoredOverlay(options);
      bind(trigger, true, () => close());
    } else {
      release();
      hideAnchoredOverlay(options);
    }
  }, [open]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: The binding is released once on unmount.
  useEffect(
    () => () => {
      release();
      if (popoverRef.current === null) return;
      hideAnchoredOverlay({
        overlay: popoverRef.current,
        gapVariable: '--neoverse-date-picker-popover-gap',
        leftVariable: '--neoverse-date-picker-popover-left',
        topVariable: '--neoverse-date-picker-popover-top',
        fallbackOpenClass: 'ui-overlay-panel--fallback-open',
      });
    },
    [],
  );

  useEffect(() => {
    const parts = parseIso(value);
    if (parts !== null && !open) setViewState({ year: parts.year, month: parts.month });
  }, [value, open]);

  function focusDay(iso: string) {
    requestAnimationFrame(() => {
      focusElement(document.getElementById(`${dialogId}-day-${iso}`));
    });
  }

  function openCalendar() {
    if (disabled || open) return;
    const base = selectedParts ?? partsFromDate(new Date());
    setViewState({ year: base.year, month: base.month });
    setActiveIso(toIso(base));
    setOpen(true);
    focusDay(toIso(base));
  }

  function close(focusField = true) {
    setOpen(false);
    if (focusField) focusElement(fieldRef.current);
  }

  function select(iso: string) {
    if (blocked) return;
    if (value !== iso) onValueChange?.(iso);
    close();
  }

  function setView(parts: DateParts) {
    setViewState({ year: parts.year, month: parts.month });
    setActiveIso(toIso(parts));
    focusDay(toIso(parts));
  }

  function addDays(iso: string, days: number): DateParts {
    const parts = parseIso(iso) ?? partsFromDate(new Date());
    return partsFromDate(new Date(parts.year, parts.month, parts.day + days));
  }

  function onGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (activeIso !== '') select(activeIso);
      return;
    }
    const parts = parseIso(activeIso) ?? partsFromDate(new Date());
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setView(addDays(activeIso, -1));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setView(addDays(activeIso, 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setView(addDays(activeIso, -7));
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setView(addDays(activeIso, 7));
    } else if (event.key === 'Home') {
      event.preventDefault();
      const offset = (new Date(parts.year, parts.month, parts.day).getDay() - weekStart + 7) % 7;
      setView(addDays(activeIso, -offset));
    } else if (event.key === 'End') {
      event.preventDefault();
      const offset = (new Date(parts.year, parts.month, parts.day).getDay() - weekStart + 7) % 7;
      setView(addDays(activeIso, 6 - offset));
    } else if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      const delta = event.key === 'PageUp' ? -1 : 1;
      setView(partsFromDate(new Date(parts.year, parts.month + delta, 1)));
    }
  }

  function changeMonth(delta: number) {
    setView(partsFromDate(new Date(view.year, view.month + delta, 1)));
  }

  function clear() {
    if (blocked) return;
    onValueChange?.(null);
    close();
  }

  return (
    <div className={mergeClassNames('ui-date-picker', className)}>
      <button
        ref={fieldRef}
        data-neoverse-size-motion=""
        className={mergeClassNames(
          'ui-input ui-date-picker__field',
          getSurfaceClass('auto', 'field'),
        )}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        aria-label={ariaLabel}
        aria-invalid={resolveAriaInvalid(undefined, validation)}
        data-validation={validation}
        disabled={disabled}
        onPointerDown={(event) => {
          event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
          markPointerModality(event.currentTarget.ownerDocument);
        }}
        onBlur={(event) => {
          delete event.currentTarget.dataset.neoverseFocusOrigin;
        }}
        onClick={() => {
          if (open) close();
          else openCalendar();
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openCalendar();
          }
        }}
      >
        <span
          className={mergeClassNames(
            'ui-date-picker__value',
            !fieldLabel && 'ui-date-picker__value--placeholder',
          )}
        >
          {fieldLabel || placeholder}
        </span>
        <svg className="ui-date-picker__indicator" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M8 3v4M16 3v4M3 10h18" />
        </svg>
      </button>

      <FormOverlayPortal target={portalTarget} hostRef={portalHost}>
        <div
          ref={popoverRef}
          id={dialogId}
          className={mergeClassNames(
            'ui-overlay-panel ui-date-picker__popover nv-presence',
            getSurfaceClass('auto', 'overlay'),
          )}
          data-surface="auto"
          role="dialog"
          aria-label={monthLabel}
        >
          <div className="ui-date-picker__header">
            <button
              className="ui-date-picker__nav"
              type="button"
              aria-label={previousMonthLabel}
              title={previousMonthLabel}
              onClick={() => changeMonth(-1)}
            >
              <svg className="ui-date-picker__nav-glyph" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
            <span className="ui-date-picker__month" aria-live="polite">
              {monthLabel}
            </span>
            <button
              className="ui-date-picker__nav"
              type="button"
              aria-label={nextMonthLabel}
              title={nextMonthLabel}
              onClick={() => changeMonth(1)}
            >
              <svg className="ui-date-picker__nav-glyph" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </div>

          <table className="ui-date-picker__grid" onKeyDown={onGridKeyDown}>
            <thead>
              <tr>
                {weekdayLabels.map((label) => (
                  <th key={label} className="ui-date-picker__weekday" scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }, (_, week) => (
                <tr key={cells[week * 7]?.iso ?? week}>
                  {cells.slice(week * 7, week * 7 + 7).map((cell) => (
                    <td key={cell.iso}>
                      <button
                        id={`${dialogId}-day-${cell.iso}`}
                        className="ui-date-picker__day"
                        type="button"
                        tabIndex={cell.iso === activeIso ? 0 : -1}
                        aria-label={cell.label}
                        aria-pressed={cell.selected}
                        aria-current={cell.today ? 'date' : undefined}
                        data-outside={cell.outside ? '' : undefined}
                        data-today={cell.today ? '' : undefined}
                        data-selected={cell.selected ? '' : undefined}
                        disabled={cell.disabled}
                        onClick={() => select(cell.iso)}
                        onFocus={() => setActiveIso(cell.iso)}
                      >
                        {cell.day}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ui-date-picker__footer">
            <button
              className="ui-date-picker__action"
              type="button"
              disabled={todayDisabled}
              onClick={() => select(todayIso)}
            >
              {todayLabel}
            </button>
            {value ? (
              <button
                className="ui-date-picker__action ui-date-picker__action--muted"
                type="button"
                aria-label={clearLabel}
                title={clearLabel}
                onClick={clear}
              >
                {clearLabel}
              </button>
            ) : null}
          </div>
        </div>
      </FormOverlayPortal>

      {name ? <input type="hidden" name={name} value={value ?? ''} /> : null}
    </div>
  );
}
