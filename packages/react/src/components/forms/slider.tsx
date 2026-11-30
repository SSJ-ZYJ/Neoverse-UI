import {
  type ComponentPropsWithRef,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  useMemo,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import type { FormControlValidation } from './form-control.js';

export type SliderValue = number | [number, number];
export type SliderOrientation = 'horizontal' | 'vertical';

export interface UiSliderProps
  extends Omit<ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'> {
  value?: SliderValue;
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
  disabled?: boolean;
  readOnly?: boolean;
  validation?: FormControlValidation;
  onValueChange?: (value: SliderValue) => void;
}

export function UiSlider({
  value,
  min = 0,
  max = 100,
  step = 1,
  orientation = 'horizontal',
  showTicks = false,
  showValue = false,
  label,
  ariaLabel,
  ariaValueText,
  inputId,
  rangeStartLabel = 'Minimum',
  rangeEndLabel = 'Maximum',
  name,
  disabled = false,
  readOnly = false,
  validation = 'none',
  onValueChange,
  className = '',
  ...rest
}: UiSliderProps) {
  const isRange = Array.isArray(value);
  const inputLabel = ariaLabel ?? label;
  const lowerBound = Number.isFinite(min) ? min : 0;
  const upperBound = Number.isFinite(max) && max > lowerBound ? max : lowerBound + 100;
  const stepSize = step === 'any' ? step : Number.isFinite(step) && step > 0 ? step : 1;
  const stepPrecision = String(stepSize).includes('.')
    ? Math.min(6, String(stepSize).split('.')[1]?.length ?? 0)
    : 0;

  const clamp = (candidate: number) => Math.min(upperBound, Math.max(lowerBound, candidate));
  const quantize = (candidate: number) => {
    if (stepSize === 'any') return clamp(candidate);
    const stepped = lowerBound + Math.round((candidate - lowerBound) / stepSize) * stepSize;
    return Number(clamp(stepped).toFixed(stepPrecision));
  };
  const percent = (candidate: number) =>
    ((clamp(candidate) - lowerBound) / (upperBound - lowerBound)) * 100;

  const singleValue = clamp(Number.isFinite(value as number) ? (value as number) : lowerBound);
  // biome-ignore lint/correctness/useExhaustiveDependencies: clamp depends on the current bounds; the raw tuple identifies the value.
  const rangeValues = useMemo<[number, number]>(() => {
    const raw = Array.isArray(value) ? value : undefined;
    const firstRaw = raw?.[0] ?? lowerBound;
    const secondRaw = raw?.[1] ?? upperBound;
    const first =
      typeof firstRaw === 'number' && Number.isFinite(firstRaw) ? clamp(firstRaw) : lowerBound;
    const second =
      typeof secondRaw === 'number' && Number.isFinite(secondRaw) ? clamp(secondRaw) : upperBound;
    return first <= second ? [first, second] : [second, first];
  }, [value, lowerBound, upperBound]);

  const displayValue = isRange ? `${rangeValues[0]} – ${rangeValues[1]}` : String(singleValue);
  const inputValue = (index: 0 | 1) => (isRange ? rangeValues[index] : singleValue);

  const ticks = useMemo(() => {
    if (!showTicks || stepSize === 'any') return [];
    const intervals = Math.floor((upperBound - lowerBound) / stepSize);
    const count = Math.min(24, Math.max(1, intervals));
    return Array.from({ length: count + 1 }, (_, index) => ({
      value: lowerBound + (index / count) * (upperBound - lowerBound),
      percent: (index / count) * 100,
    }));
  }, [showTicks, upperBound, lowerBound, stepSize]);

  function handleInput(index: 0 | 1, event: FormEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const next = quantize(Number(input.value));
    if (disabled || readOnly || !Number.isFinite(next)) {
      input.value = String(inputValue(index));
      return;
    }
    if (!isRange) {
      onValueChange?.(next);
      return;
    }
    const [start, end] = rangeValues;
    onValueChange?.(index === 0 ? [Math.min(next, end), end] : [start, Math.max(next, start)]);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (readOnly && /^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(event.key)) {
      event.preventDefault();
    }
  }

  const fillStart = isRange ? percent(rangeValues[0]) : 0;
  const fillWidth = isRange
    ? percent(rangeValues[1]) - percent(rangeValues[0])
    : percent(singleValue);

  return (
    <div
      {...rest}
      className={mergeClassNames('ui-slider', className)}
      data-orientation={orientation}
      data-range={isRange ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      data-validation={validation}
    >
      {(label || showValue) && (
        <div className="ui-slider__header">
          {label ? <span className="ui-slider__label">{label}</span> : null}
          {showValue ? <span className="ui-slider__readout">{displayValue}</span> : null}
        </div>
      )}

      <div className="ui-slider__body">
        <div className="ui-slider__control">
          <div className="ui-slider__rail" aria-hidden="true">
            <div
              className="ui-slider__fill"
              style={
                {
                  '--ui-slider-fill-start': `${fillStart}%`,
                  '--ui-slider-fill-span': fillWidth / 100,
                } as CSSProperties
              }
            />
          </div>

          <input
            id={inputId}
            className="ui-slider__input"
            type="range"
            min={lowerBound}
            max={upperBound}
            step={stepSize}
            value={inputValue(0)}
            name={name}
            disabled={disabled}
            aria-label={
              isRange
                ? inputLabel
                  ? `${inputLabel} ${rangeStartLabel}`
                  : rangeStartLabel
                : (inputLabel ?? (inputId ? undefined : 'Value'))
            }
            aria-valuetext={isRange ? undefined : ariaValueText}
            aria-orientation={orientation}
            aria-readonly={readOnly || undefined}
            aria-invalid={validation === 'error' || undefined}
            onInput={(event) => handleInput(0, event)}
            onKeyDown={handleKeyDown}
          />

          {isRange ? (
            <input
              id={inputId ? `${inputId}-end` : undefined}
              className="ui-slider__input"
              type="range"
              min={lowerBound}
              max={upperBound}
              step={stepSize}
              value={inputValue(1)}
              name={name ? `${name}-end` : undefined}
              disabled={disabled}
              aria-label={inputLabel ? `${inputLabel} ${rangeEndLabel}` : rangeEndLabel}
              aria-orientation={orientation}
              aria-readonly={readOnly || undefined}
              aria-invalid={validation === 'error' || undefined}
              onInput={(event) => handleInput(1, event)}
              onKeyDown={handleKeyDown}
            />
          ) : null}

          {ticks.length > 0 ? (
            <div className="ui-slider__ticks" aria-hidden="true">
              {ticks.map((tick) => (
                <span
                  key={tick.value}
                  className="ui-slider__tick"
                  style={{ insetInlineStart: `${tick.percent}%` }}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
