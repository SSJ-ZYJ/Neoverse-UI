import type { KeyboardEvent } from 'react';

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
  weekdayLabels: readonly string[];
  cells: readonly CalendarDayCell[];
  onGridKeyDown: (event: KeyboardEvent<HTMLTableElement>) => void;
  onSelect: (iso: string) => void;
  onFocusDay: (iso: string) => void;
}

export function DatePickerGrid({
  dialogId,
  activeIso,
  weekdayLabels,
  cells,
  onGridKeyDown,
  onSelect,
  onFocusDay,
}: DatePickerGridProps) {
  return (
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
  );
}
