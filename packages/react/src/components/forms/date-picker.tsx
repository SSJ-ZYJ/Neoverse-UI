import {
  attachLayoutSizeMotion,
  captureDepthTransition,
  stopDepthTransition,
} from '@neoverse-ui/motion';
import {
  type AnchoredOverlayOptions,
  type CalendarDateParts,
  type CalendarPickerPart,
  calendarDateBounds,
  calendarPeriodOptions,
  changeCalendarPeriod,
  clampCalendarDate,
  focusElement,
  hideAnchoredOverlay,
  markPointerModality,
  parseCalendarDate as parseIso,
  calendarDateParts as partsFromDate,
  resolveCalendarWeekStart,
  showAnchoredOverlay,
  calendarDateString as toIso,
} from '@neoverse-ui/overlay-runtime';
import { type ControlRadius, getSurfaceClass } from '@neoverse-ui/tokens';
import {
  type KeyboardEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { DatePickerChoices } from './date-picker-choices.js';
import { DatePickerGrid } from './date-picker-grid.js';
import { DatePickerPeriod } from './date-picker-period.js';
import {
  type FormControlMaterialScope,
  type FormControlValidation,
  resolveAriaInvalid,
} from './form-control.js';
import { FormOverlayPortal } from './form-overlay-portal.js';
import { useFormOverlayPortal } from './use-form-overlay-portal.js';

export interface UiDatePickerProps extends FormControlMaterialScope {
  id?: string;
  'aria-describedby'?: string;
  yearLabel?: string;
  monthLabel?: string;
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
  radius?: ControlRadius;
  validation?: FormControlValidation;
  className?: string;
  onValueChange?: (value: string | null) => void;
}

export function UiDatePicker({
  id,
  'aria-describedby': describedBy,
  'data-neoverse-material': material,
  'data-neoverse-glass-edge-pass': edgePass,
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
  yearLabel = 'Year',
  monthLabel: monthControlLabel = 'Month',
  locale,
  disabled = false,
  readOnly = false,
  radius,
  validation = 'none',
  className = '',
  onValueChange,
}: UiDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [part, setPart] = useState<CalendarPickerPart | null>(null);
  const journey = useRef<(() => void) | undefined>(undefined);
  const viewRef = useRef<HTMLDivElement>(null);
  const depthLayer = useRef<HTMLDivElement>(null);
  const pendingDayFocus = useRef<string | null>(null);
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
  const bounds = useMemo(() => calendarDateBounds(min, max), [min, max]);
  const period = useMemo(
    () => calendarPeriodOptions(view.year, min, max, locale),
    [view.year, min, max, locale],
  );
  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    calendar: 'gregory',
  }).format(new Date(view.year, view.month, 1));
  const fieldLabel = selectedParts
    ? new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        calendar: 'gregory',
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
    const dateFormatter = new Intl.DateTimeFormat(locale, {
      dateStyle: 'full',
      calendar: 'gregory',
    });
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      const parts = partsFromDate(date);
      const iso = toIso(parts);
      return {
        iso,
        day: parts.day,
        outside: parts.month !== view.month,
        disabled: iso < bounds.min || iso > bounds.max,
        today: iso === todayIso,
        selected: iso === value,
        label: dateFormatter.format(date),
      };
    });
  }, [view, bounds, value, todayIso, locale, weekStart]);
  const todayDisabled = todayIso < bounds.min || todayIso > bounds.max;

  // biome-ignore lint/correctness/useExhaustiveDependencies: opening only re-syncs the anchored overlay.
  useLayoutEffect(() => {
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
      const layer = depthLayer.current;
      const stopSize = attachLayoutSizeMotion(overlay, {
        targets: '.ui-date-picker__body',
        attributes: ['data-calendar-part'],
        rootAttributesOnly: true,
        singleLineLabels: false,
      });
      return () => {
        stopSize();
        stopDepthTransition(layer);
      };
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

  useLayoutEffect(() => {
    if (open) journey.current?.();
    journey.current = undefined;
    const iso = pendingDayFocus.current;
    if (!open || iso === null) return;
    pendingDayFocus.current = null;
    focusElement(fieldRef.current?.ownerDocument.getElementById(`${dialogId}-day-${iso}`));
  });

  function openCalendar() {
    if (blocked || open) return;
    const base = clampCalendarDate(selectedParts ?? partsFromDate(new Date()), min, max);
    setViewState({ year: base.year, month: base.month });
    setActiveIso(toIso(base));
    setPart(null);
    setOpen(true);
    pendingDayFocus.current = toIso(base);
  }

  function close(focusField = true) {
    stopDepthTransition(depthLayer.current);
    setOpen(false);
    if (focusField) focusElement(fieldRef.current);
  }

  function select(iso: string) {
    if (blocked || iso < bounds.min || iso > bounds.max) return;
    if (value !== iso) onValueChange?.(iso);
    close();
  }

  function setView(parts: CalendarDateParts, focus = true) {
    parts = clampCalendarDate(parts, min, max);
    if (view.year !== parts.year || view.month !== parts.month) {
      if (part === null) stopDepthTransition(depthLayer.current);
      setViewState({ year: parts.year, month: parts.month });
    }
    setActiveIso(toIso(parts));
    if (focus) pendingDayFocus.current = toIso(parts);
  }

  function addDays(iso: string, days: number): CalendarDateParts {
    const parts = parseIso(iso) ?? partsFromDate(new Date());
    return partsFromDate(new Date(parts.year, parts.month, parts.day + days));
  }

  function onGridKeyDown(event: KeyboardEvent<HTMLTableElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (activeIso) select(activeIso);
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
    if (part) journey.current = captureDepthTransition(viewRef.current, depthLayer.current);
    setView(partsFromDate(new Date(view.year, view.month + delta, 1)));
    setPart(null);
  }

  const choice = {
    year: { label: yearLabel, value: view.year, options: period.years },
    month: { label: monthControlLabel, value: view.month, options: period.months },
  };

  function togglePart(next: CalendarPickerPart) {
    const target = part === next ? null : next;
    const rank = (view: CalendarPickerPart | null) =>
      view === 'year' ? 0 : view === 'month' ? 1 : 2;
    journey.current = captureDepthTransition(viewRef.current, depthLayer.current, {
      direction: rank(target) > rank(part) ? 'forward' : 'backward',
    });
    setPart(target);
  }

  function choosePart(value: number, source: HTMLButtonElement) {
    if (part === null) return;
    journey.current = captureDepthTransition(viewRef.current, depthLayer.current, {
      origin: source,
    });
    const base = parseIso(activeIso) ?? partsFromDate(new Date());
    const year = part === 'year' ? value : view.year;
    const month = part === 'month' ? value : view.month;
    setView(changeCalendarPeriod(base, year, month, min, max), part === 'month');
    setPart(part === 'year' ? 'month' : null);
  }

  function selectToday() {
    if (blocked || todayDisabled) return;
    select(todayIso);
  }

  function clear() {
    if (blocked) return;
    onValueChange?.(null);
    close();
  }

  return (
    <div
      className={mergeClassNames('ui-date-picker', className)}
      data-ui-radius={radius}
      data-neoverse-material={material}
      data-neoverse-glass-edge-pass={edgePass}
    >
      <button
        ref={fieldRef}
        data-neoverse-size-motion=""
        className={mergeClassNames(
          'ui-input ui-date-picker__field',
          getSurfaceClass('auto', 'field'),
        )}
        type="button"
        id={id}
        aria-describedby={describedBy}
        aria-disabled={readOnly || undefined}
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
          data-calendar-part={part}
          role="dialog"
          aria-label={monthLabel}
        >
          <DatePickerPeriod
            year={
              period.years.find((option) => option.value === view.year)?.label ?? String(view.year)
            }
            month={period.months[view.month]?.label ?? ''}
            part={part}
            previousDisabled={toIso({ ...view, day: 1 }).slice(0, 7) <= bounds.min.slice(0, 7)}
            nextDisabled={toIso({ ...view, day: 1 }).slice(0, 7) >= bounds.max.slice(0, 7)}
            controls={`${dialogId}-body`}
            previousMonthLabel={previousMonthLabel}
            nextMonthLabel={nextMonthLabel}
            yearLabel={yearLabel}
            monthControlLabel={monthControlLabel}
            onPartChange={togglePart}
            onMonthStep={changeMonth}
          />

          <div id={`${dialogId}-body`} className="ui-date-picker__body">
            <div ref={viewRef}>
              {part ? (
                <DatePickerChoices part={part} key={part} {...choice[part]} onChoice={choosePart} />
              ) : (
                <DatePickerGrid
                  dialogId={dialogId}
                  activeIso={activeIso}
                  open={open}
                  monthIndex={view.year * 12 + view.month}
                  weekdayLabels={weekdayLabels}
                  cells={cells}
                  onGridKeyDown={onGridKeyDown}
                  onSelect={select}
                  onFocusDay={setActiveIso}
                />
              )}
            </div>
            <div ref={depthLayer} className="ui-date-picker__depth-layer" aria-hidden="true" />
          </div>

          <div className="ui-date-picker__footer">
            <button
              className="ui-date-picker__action"
              type="button"
              disabled={todayDisabled}
              onClick={selectToday}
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
