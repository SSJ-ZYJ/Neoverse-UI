import type { CalendarPickerPart } from '@neoverse-ui/overlay-runtime';
import { UiButton } from '../actions/button.js';

interface DatePickerPeriodProps {
  year: string;
  month: string;
  part: CalendarPickerPart | null;
  previousDisabled: boolean;
  nextDisabled: boolean;
  controls: string;
  previousMonthLabel: string;
  nextMonthLabel: string;
  yearLabel: string;
  monthControlLabel: string;
  onPartChange: (part: CalendarPickerPart) => void;
  onMonthStep: (delta: number) => void;
}

export function DatePickerPeriod({
  year,
  month,
  part,
  previousDisabled,
  nextDisabled,
  controls,
  previousMonthLabel,
  nextMonthLabel,
  yearLabel,
  monthControlLabel,
  onPartChange,
  onMonthStep,
}: DatePickerPeriodProps) {
  return (
    <div className="ui-date-picker__header">
      <button
        className="ui-date-picker__nav"
        type="button"
        aria-label={previousMonthLabel}
        title={previousMonthLabel}
        disabled={previousDisabled}
        onClick={() => onMonthStep(-1)}
      >
        <svg className="ui-date-picker__nav-glyph" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 6-6 6 6 6" />
        </svg>
      </button>
      <div className="ui-date-picker__period">
        <UiButton
          size="sm"
          variant={part === 'year' ? 'primary' : 'ghost'}
          aria-label={yearLabel}
          aria-expanded={part === 'year'}
          aria-controls={controls}
          onClick={() => onPartChange('year')}
        >
          <span key={year} className="nv-appear" data-neoverse-motion="fade">
            {year}
          </span>
        </UiButton>
        <UiButton
          size="sm"
          variant={part === 'month' ? 'primary' : 'ghost'}
          aria-label={monthControlLabel}
          aria-expanded={part === 'month'}
          aria-controls={controls}
          onClick={() => onPartChange('month')}
        >
          <span key={month} className="nv-appear" data-neoverse-motion="fade">
            {month}
          </span>
        </UiButton>
      </div>
      <button
        className="ui-date-picker__nav"
        type="button"
        aria-label={nextMonthLabel}
        title={nextMonthLabel}
        disabled={nextDisabled}
        onClick={() => onMonthStep(1)}
      >
        <svg className="ui-date-picker__nav-glyph" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}
