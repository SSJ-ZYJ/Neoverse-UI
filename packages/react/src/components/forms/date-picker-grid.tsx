import { observePresenceExit, prefersReducedMotion } from '@neoverse-ui/motion';
import { type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react';

interface CalendarDayCell {
  iso: string;
  day: number;
  label: string;
  selected: boolean;
  today: boolean;
  disabled: boolean;
  outside: boolean;
}

interface DatePickerGridProps {
  dialogId: string;
  activeIso: string;
  open: boolean;
  monthIndex: number;
  weekdayLabels: readonly string[];
  cells: readonly CalendarDayCell[];
  onGridKeyDown: (event: KeyboardEvent<HTMLTableElement>) => void;
  onSelect: (iso: string) => void;
  onFocusDay: (iso: string) => void;
}

export function DatePickerGrid({
  dialogId,
  activeIso,
  open,
  monthIndex,
  weekdayLabels,
  cells,
  onGridKeyDown,
  onSelect,
  onFocusDay,
}: DatePickerGridProps) {
  const last = useRef({ open, monthIndex, cells });
  const [slide, setSlide] = useState<'slide-start' | 'slide-end'>();
  const [previous, setPrevious] = useState<readonly CalendarDayCell[]>();
  const departure = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { open, monthIndex, cells };
    if (!open || !before.open || prefersReducedMotion()) {
      setSlide(undefined);
      setPrevious(undefined);
    } else if (monthIndex !== before.monthIndex) {
      setSlide(monthIndex > before.monthIndex ? 'slide-start' : 'slide-end');
      setPrevious(before.cells);
    }
  }, [open, monthIndex, cells]);
  useLayoutEffect(() => {
    if (previous) return observePresenceExit(departure.current, () => setPrevious(undefined));
  }, [previous]);

  return (
    <>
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
        <tbody key={monthIndex} className={slide && 'nv-appear'} data-neoverse-motion={slide}>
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
                    onClick={() => onSelect(cell.iso)}
                    onFocus={() => onFocusDay(cell.iso)}
                  >
                    {cell.day}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {previous && (
        <div
          key={previous[0]?.iso}
          ref={departure}
          className="ui-date-picker__departure nv-vanish"
          data-neoverse-motion={slide === 'slide-start' ? 'slide-end' : 'slide-start'}
          aria-hidden="true"
          inert
        >
          {previous.map((cell) => (
            <span
              key={cell.iso}
              className="ui-date-picker__day"
              data-outside={cell.outside ? '' : undefined}
              data-today={cell.today ? '' : undefined}
              data-selected={cell.selected ? '' : undefined}
              data-disabled={cell.disabled ? '' : undefined}
            >
              {cell.day}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
