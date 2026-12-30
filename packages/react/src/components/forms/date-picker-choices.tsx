import {
  bindElementScrollbars,
  type CalendarChoice,
  type CalendarPickerPart,
  focusCalendarChoice,
  navigateCalendarChoices,
} from '@neoverse-ui/overlay-runtime';
import { useLayoutEffect, useRef } from 'react';
import { UiButton } from '../actions/button.js';

interface DatePickerChoicesProps {
  part: CalendarPickerPart;
  label: string;
  options: readonly CalendarChoice[];
  value: number;
  onChoice: (value: number, source: HTMLButtonElement) => void;
}

export function DatePickerChoices({
  part,
  label,
  options,
  value,
  onChoice,
}: DatePickerChoicesProps) {
  const list = useRef<HTMLElement | null>(null);
  const active = options.some((option) => !option.disabled && option.value === value)
    ? value
    : options.find((option) => !option.disabled)?.value;
  useLayoutEffect(() => {
    if (list.current) return bindElementScrollbars(list.current, 'vertical');
  }, []);
  useLayoutEffect(() => focusCalendarChoice(list.current), []);

  return (
    <section
      ref={list}
      className="ui-date-picker__choices"
      data-calendar-choices={part}
      aria-label={label}
      onKeyDown={(event) => navigateCalendarChoices(event.nativeEvent, event.currentTarget)}
    >
      {options.map((option) => (
        <UiButton
          key={option.value}
          size="sm"
          variant="ghost"
          aria-pressed={option.value === value}
          tabIndex={option.value === active ? 0 : -1}
          disabled={option.disabled}
          onClick={(event) => onChoice(option.value, event.currentTarget)}
        >
          {option.label}
        </UiButton>
      ))}
    </section>
  );
}
