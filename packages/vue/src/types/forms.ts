import type { ControlRadius } from '@neoverse-ui/tokens';

export type FormControlValue = string | number;

export type FormControlValidation = 'none' | 'error' | 'warning' | 'success';

export interface FormControlStateProps {
  validation?: FormControlValidation;
  disabled?: boolean;
  readonly?: boolean;
}

export interface InputProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: FormControlValue;
  incrementLabel?: string;
  decrementLabel?: string;
}

/** Controlled search input with a localized clear action */
export interface SearchBoxProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: string;
  clearLabel?: string;
  filterLabel?: string;
}

export type SliderValue = number | [number, number];
export type SliderOrientation = 'horizontal' | 'vertical';

export interface SliderProps extends FormControlStateProps {
  modelValue?: SliderValue;
  min?: number;
  max?: number;
  step?: number | 'any';
  orientation?: SliderOrientation;
  showTicks?: boolean;
  showValue?: boolean;
  label?: string;
  ariaLabel?: string;
  ariaValueText?: string;
  inputId?: string;
  rangeStartLabel?: string;
  rangeEndLabel?: string;
  name?: string;
}

export interface NumberInputProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: number | null;
  /** Control the exact text and receive null for invalid edits instead of clamping */
  draft?: string;
  /** Restrict the spelling or value of a finite, in-range controlled draft */
  validateDraft?: (raw: string, value: number) => boolean;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  placeholder?: string;
  ariaLabel?: string;
  incrementLabel?: string;
  decrementLabel?: string;
  name?: string;
}

export interface InputGroupProps {
  radius?: ControlRadius | undefined;
  disabled?: boolean;
  validation?: FormControlValidation;
  ariaLabel?: string;
}

export type OTPInputMode = 'numeric' | 'alphanumeric';

export interface OTPInputProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: string;
  length?: number;
  mode?: OTPInputMode;
  groupSize?: number;
  separator?: string;
  ariaLabel?: string;
  digitLabel?: string;
  name?: string;
}

export interface TextareaProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: string;
}

/** Controlled 24-hour time entry with a localized wheel dialog. */
export interface TimePickerProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: string;
  name?: string;
  inputId?: string;
  placeholder?: string;
  ariaLabel?: string;
  adjustLabel?: string;
  hourLabel?: string;
  minuteLabel?: string;
  cancelLabel?: string;
  confirmLabel?: string;
}

export interface DatePickerProps extends FormControlStateProps {
  radius?: ControlRadius;
  id?: string;
  yearLabel?: string;
  monthLabel?: string;
  modelValue?: string | null;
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
}

export interface ComboboxOption {
  value: FormControlValue;
  label: string;
  description?: string;
  keywords?: readonly string[];
  disabled?: boolean;
}

export interface ComboboxProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: FormControlValue | null;
  options: readonly ComboboxOption[];
  filterOption?: (option: ComboboxOption, query: string) => boolean;
  placeholder?: string;
  emptyLabel?: string;
  allowCustom?: boolean;
  name?: string;
  ariaLabel?: string;
  toggleLabel?: string;
}

export interface MultiSelectProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: readonly FormControlValue[];
  options: readonly ComboboxOption[];
  placeholder?: string;
  emptyLabel?: string;
  maxSelected?: number;
  name?: string;
  ariaLabel?: string;
  clearLabel?: string;
  removeLabel?: string;
  toggleLabel?: string;
}

export interface SelectOption {
  value: FormControlValue;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: FormControlValue;
  options: readonly SelectOption[];
  placeholder?: string;
}

export interface CheckboxProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: boolean;
}

export interface RadioOption {
  value: FormControlValue;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps extends FormControlStateProps {
  modelValue?: FormControlValue;
  options: readonly RadioOption[];
  name?: string;
  ariaLabel?: string;
}

export interface SwitchProps extends FormControlStateProps {
  modelValue?: boolean;
}

export interface FieldControlAttrs {
  id?: string;
  'aria-describedby'?: string;
  required?: boolean;
  disabled?: boolean;
}

export interface FieldProps {
  controlId?: string;
  descriptionId?: string;
  messageId?: string;
  label?: string;
  description?: string;
  message?: string;
  validation?: FormControlValidation;
  required?: boolean;
  disabled?: boolean;
}
