import { type ControlRadius, getSurfaceClass } from '@neoverse-ui/tokens';
import type { ComponentPropsWithRef } from 'react';
import { mergeClassNames } from '../../internal.js';
import { InputEditor } from '../motion/input-editor.js';
import {
  type FormControlMaterialScope,
  type FormControlValidation,
  resolveAriaInvalid,
} from './form-control.js';

export interface UiInputProps extends ComponentPropsWithRef<'input'>, FormControlMaterialScope {
  radius?: ControlRadius;
  validation?: FormControlValidation;
  incrementLabel?: string;
  decrementLabel?: string;
}

function stepNumberInput(input: HTMLInputElement | null, direction: number) {
  if (!input || input.disabled || input.readOnly) return;
  const previous = input.value;
  if (input.step === 'any') {
    const next = Number(((input.valueAsNumber || 0) + direction).toPrecision(12));
    input.valueAsNumber = Math.min(
      input.max === '' ? Infinity : Number(input.max),
      Math.max(input.min === '' ? -Infinity : Number(input.min), next),
    );
  } else if (direction > 0) {
    input.stepUp();
  } else {
    input.stepDown();
  }
  input.dataset.neoverseFocusOrigin = 'pointer';
  input.focus({ preventScroll: true });
  if (input.value !== previous) {
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

export function UiInput({
  radius,
  validation = 'none',
  incrementLabel = 'Increase value',
  decrementLabel = 'Decrease value',
  className,
  onPointerDown,
  onBlur,
  'aria-invalid': ariaInvalid,
  'data-neoverse-material': material,
  ...props
}: UiInputProps) {
  const control = (
    <input
      {...props}
      data-neoverse-size-motion=""
      className={mergeClassNames('ui-input', getSurfaceClass('auto', 'field'), className)}
      data-validation={validation}
      aria-invalid={resolveAriaInvalid(ariaInvalid, validation)}
      onPointerDown={(event) => {
        event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
        onPointerDown?.(event);
      }}
      onBlur={(event) => {
        delete event.currentTarget.dataset.neoverseFocusOrigin;
        onBlur?.(event);
      }}
    />
  );
  if (props.type === 'number') {
    return (
      <span className="ui-input-number" data-ui-radius={radius} data-neoverse-material={material}>
        <InputEditor>{control}</InputEditor>
        <span className="ui-input-number__steps">
          {[1, -1].map((direction) => (
            <button
              key={direction}
              className="ui-input-number__step"
              type="button"
              tabIndex={-1}
              aria-label={direction > 0 ? incrementLabel : decrementLabel}
              title={direction > 0 ? incrementLabel : decrementLabel}
              disabled={props.disabled || props.readOnly}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.preventDefault();
                stepNumberInput(
                  event.currentTarget.closest('.ui-input-number')?.querySelector('input') ?? null,
                  direction,
                );
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="ui-input-number__indicator">
                <path d={direction > 0 ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'} />
              </svg>
            </button>
          ))}
        </span>
      </span>
    );
  }
  return (
    <InputEditor
      className="ui-input-shell"
      data-ui-radius={radius}
      data-neoverse-material={material}
    >
      {control}
    </InputEditor>
  );
}
