import { focusElement, markPointerModality } from '@neoverse-ui/overlay-runtime';
import { type ControlRadius, getSurfaceClass } from '@neoverse-ui/tokens';
import {
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentPropsWithRef,
  Fragment,
  type KeyboardEvent,
  useMemo,
  useRef,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { InputEditor } from '../motion/input-editor.js';
import type { FormControlValidation } from './form-control.js';

export type OTPInputMode = 'numeric' | 'alphanumeric';

export interface UiOTPInputProps
  extends Omit<ComponentPropsWithRef<'fieldset'>, 'onChange' | 'defaultValue'> {
  value?: string;
  length?: number;
  mode?: OTPInputMode;
  groupSize?: number;
  separator?: string;
  ariaLabel?: string;
  digitLabel?: string;
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  radius?: ControlRadius;
  validation?: FormControlValidation;
  onValueChange?: (value: string) => void;
  onComplete?: (value: string) => void;
}

export function UiOTPInput({
  value = '',
  length = 6,
  mode = 'numeric',
  groupSize = 0,
  separator = '',
  ariaLabel,
  digitLabel = 'Digit',
  name,
  disabled = false,
  readOnly = false,
  radius,
  validation = 'none',
  onValueChange,
  onComplete,
  className = '',
  ...rest
}: UiOTPInputProps) {
  const cells = useRef<Array<HTMLInputElement | null>>([]);
  const cellCount = Math.min(12, Math.max(1, Math.floor(length)));
  const accessibleLabel = ariaLabel ?? 'Verification code';

  const sanitize = (text: string) =>
    mode === 'numeric' ? text.replace(/\D+/g, '') : text.replace(/[^0-9A-Za-z]+/g, '');

  const cellKeys = useMemo(
    () => Array.from({ length: cellCount }, (_, index) => `otp-cell-${index}`),
    [cellCount],
  );
  const characters = Array.from(sanitize(value)).slice(0, cellCount);
  const digits = Array.from({ length: cellCount }, (_, index) => characters[index] ?? '');

  function focusCell(index: number) {
    queueMicrotask(() => {
      const target = cells.current[Math.min(cellCount - 1, Math.max(0, index))];
      focusElement(target);
      target?.select();
    });
  }

  function commit(nextDigits: readonly string[]) {
    const next = nextDigits.join('').slice(0, cellCount);
    const wasComplete = digits.join('').length === cellCount;
    onValueChange?.(next);
    if (!wasComplete && next.length === cellCount) onComplete?.(next);
  }

  function writeDigit(index: number, character: string) {
    const next = [...digits];
    next[index] = character;
    commit(next);
  }

  function handleInput(index: number, event: ChangeEvent<HTMLInputElement>) {
    if (disabled || readOnly) return;
    const input = event.currentTarget;
    const typed = Array.from(sanitize(input.value));
    if (typed.length > 1) {
      input.value = '';
      const next = [...digits];
      for (let offset = 0; offset < typed.length && index + offset < cellCount; offset += 1) {
        next[index + offset] = typed[offset] ?? '';
      }
      commit(next);
      focusCell(index + typed.length);
      return;
    }
    const character = typed.at(-1) ?? '';
    input.value = character;
    writeDigit(index, character);
    if (character !== '') focusCell(index + 1);
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    if (disabled || readOnly) return;
    const pasted = sanitize(event.clipboardData.getData('text'));
    if (pasted === '') return;
    event.preventDefault();
    const next = [...digits];
    const typed = Array.from(pasted);
    for (let offset = 0; offset < typed.length && index + offset < cellCount; offset += 1) {
      next[index + offset] = typed[offset] ?? '';
    }
    commit(next);
    focusCell(index + typed.length);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        focusCell(index - 1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        focusCell(index + 1);
        break;
      case 'Home':
        event.preventDefault();
        focusCell(0);
        break;
      case 'End':
        event.preventDefault();
        focusCell(cellCount - 1);
        break;
      case 'Backspace':
        if (digits[index] === '' && index > 0) {
          event.preventDefault();
          const next = [...digits];
          next[index - 1] = '';
          commit(next);
          focusCell(index - 1);
        }
        break;
      case 'Delete':
        if (!readOnly) {
          event.preventDefault();
          writeDigit(index, '');
        }
        break;
      case 'Enter':
        if (digits.join('').length === cellCount) onComplete?.(digits.join(''));
        break;
      default:
        break;
    }
  }

  return (
    <fieldset
      {...rest}
      className={mergeClassNames('ui-otp', className)}
      data-ui-radius={radius}
      aria-label={accessibleLabel}
      disabled={disabled}
      data-disabled={disabled ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      data-validation={validation}
    >
      {digits.map((digit, index) => (
        <Fragment key={cellKeys[index]}>
          {groupSize > 0 && separator !== '' && index > 0 && index % groupSize === 0 ? (
            <span className="ui-otp__separator" aria-hidden="true">
              {separator}
            </span>
          ) : null}
          <InputEditor centered>
            <input
              ref={(element) => {
                cells.current[index] = element;
              }}
              data-neoverse-size-motion=""
              className={mergeClassNames(
                'ui-input ui-otp__input',
                getSurfaceClass('auto', 'field'),
              )}
              type="text"
              inputMode={mode === 'numeric' ? 'numeric' : 'text'}
              pattern={mode === 'numeric' ? '[0-9]*' : undefined}
              maxLength={1}
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              autoCapitalize="off"
              spellCheck={false}
              value={digit}
              disabled={disabled}
              readOnly={readOnly}
              aria-label={`${accessibleLabel} ${digitLabel} ${index + 1}`}
              aria-invalid={validation === 'error' || undefined}
              onChange={(event) => handleInput(index, event)}
              onPaste={(event) => handlePaste(index, event)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onFocus={(event) => event.currentTarget.select()}
              onPointerDown={(event) => {
                markPointerModality(event.currentTarget.ownerDocument);
                event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
              }}
              onBlur={(event) => {
                delete event.currentTarget.dataset.neoverseFocusOrigin;
              }}
            />
          </InputEditor>
        </Fragment>
      ))}
      {name ? <input type="hidden" name={name} value={digits.join('')} /> : null}
    </fieldset>
  );
}
