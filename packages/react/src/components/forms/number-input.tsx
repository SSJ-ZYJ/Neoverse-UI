import { type ControlRadius, getSurfaceClass } from '@neoverse-ui/tokens';
import {
  type ChangeEvent,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { InputEditor } from '../motion/input-editor.js';
import {
  type FormControlMaterialScope,
  type FormControlValidation,
  resolveAriaInvalid,
} from './form-control.js';

export interface UiNumberInputProps
  extends Omit<
      ComponentPropsWithRef<'input'>,
      'value' | 'defaultValue' | 'onChange' | 'type' | 'aria-label'
    >,
    FormControlMaterialScope {
  value?: number | null;
  /** Control the exact text and receive null for invalid edits instead of clamping */
  draft?: string;
  /** Restrict the spelling or value of a finite, in-range controlled draft */
  validateDraft?: (raw: string, value: number) => boolean;
  onDraftChange?: (raw: string) => void;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  radius?: ControlRadius;
  validation?: FormControlValidation;
  ariaLabel?: string;
  incrementLabel?: string;
  decrementLabel?: string;
  onValueChange?: (value: number | null) => void;
}

function format(candidate: number | null, precision?: number) {
  if (candidate === null || !Number.isFinite(candidate)) return '';
  return precision === undefined ? String(candidate) : candidate.toFixed(precision);
}

function parse(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === '' || trimmed === '-' || trimmed.endsWith('.')) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function UiNumberInput({
  value = null,
  draft: controlledDraft,
  validateDraft,
  onDraftChange,
  min,
  max,
  step = 1,
  precision,
  radius,
  validation = 'none',
  ariaLabel,
  incrementLabel = 'Increase value',
  decrementLabel = 'Decrease value',
  onValueChange,
  className = '',
  ref: forwardedRef,
  onBlur,
  onKeyDown,
  onPointerDown,
  'data-neoverse-material': material,
  ...rest
}: UiNumberInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  useImperativeHandle(forwardedRef, () => inputRef.current as HTMLInputElement);

  const controlled = controlledDraft !== undefined;
  const [localDraft, setLocalDraft] = useState(() => (controlled ? '' : format(value, precision)));
  const [compositionDraft, setCompositionDraft] = useState<string | null>(null);
  const draft = compositionDraft ?? controlledDraft ?? localDraft;
  const composing = useRef(false);

  useEffect(() => {
    if (!controlled && !composing.current) setLocalDraft(format(value, precision));
  }, [controlled, value, precision]);

  function validate(raw: string) {
    const candidate = parse(raw);
    if (
      candidate === null ||
      (min !== undefined && candidate < min) ||
      (max !== undefined && candidate > max) ||
      validateDraft?.(raw, candidate) === false
    ) {
      return null;
    }
    return candidate;
  }

  function updateDraft(raw: string) {
    onDraftChange?.(raw);
    onValueChange?.(validate(raw));
  }

  const round = (candidate: number) =>
    precision === undefined ? candidate : Number(candidate.toFixed(precision));
  const clamp = (candidate: number) => {
    let next = candidate;
    if (Number.isFinite(min) && next < (min as number)) next = min as number;
    if (Number.isFinite(max) && next > (max as number)) next = max as number;
    return round(next);
  };

  const parsedDraft = controlled ? validate(draft) : parse(draft);
  const invalid = parsedDraft === null && (controlled || draft.trim() !== '');

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    const next = event.currentTarget.value;
    if (composing.current) {
      if (controlled) setCompositionDraft(next);
      return;
    }
    if (controlled) {
      if (!rest.disabled && !rest.readOnly) updateDraft(next);
      return;
    }
    setLocalDraft(next);
    const parsed = parse(next);
    if (parsed !== null && !rest.disabled && !rest.readOnly) onValueChange?.(parsed);
  }

  function commit() {
    if (controlled || rest.disabled || rest.readOnly) return;
    if (parsedDraft === null) {
      setLocalDraft(format(value, precision));
      return;
    }
    const next = clamp(parsedDraft);
    setLocalDraft(format(next, precision));
    if (next !== value) onValueChange?.(next);
  }

  function stepBy(direction: number) {
    if (rest.disabled || rest.readOnly) return;
    const base = parse(draft) ?? value ?? min ?? 0;
    const next = clamp(base + direction * step);
    const raw = format(next, precision);
    if (controlled) {
      if (raw !== draft) updateDraft(raw);
    } else {
      setLocalDraft(raw);
      if (next !== value) onValueChange?.(next);
    }
    inputRef.current?.focus({ preventScroll: true });
  }

  function stepFromPointer(direction: number) {
    // Stepping is a pointer gesture even though focus stays in the field.
    if (inputRef.current) inputRef.current.dataset.neoverseFocusOrigin = 'pointer';
    stepBy(direction);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (rest.disabled || event.nativeEvent.isComposing || composing.current) {
      onKeyDown?.(event);
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (rest.readOnly) return;
      event.preventDefault();
      stepBy(event.key === 'ArrowUp' ? 1 : -1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      commit();
    } else if (event.key === 'Escape' && !rest.readOnly) {
      const raw = format(value, precision);
      if (!controlled) setLocalDraft(raw);
      else if (raw !== draft) updateDraft(raw);
    } else {
      onKeyDown?.(event);
    }
  }

  return (
    <div
      className="ui-input-number"
      data-ui-radius={radius}
      data-neoverse-material={material}
      data-disabled={rest.disabled ? '' : undefined}
      data-readonly={rest.readOnly ? '' : undefined}
    >
      <InputEditor>
        <input
          {...rest}
          ref={inputRef}
          data-neoverse-size-motion=""
          className={mergeClassNames('ui-input', getSurfaceClass('auto', 'field'), className)}
          type="text"
          inputMode={rest.inputMode ?? 'decimal'}
          autoComplete="off"
          role="spinbutton"
          value={draft}
          aria-label={ariaLabel}
          aria-valuenow={parsedDraft ?? undefined}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          aria-invalid={
            resolveAriaInvalid(rest['aria-invalid'], validation) ?? (invalid || undefined)
          }
          data-validation={validation}
          onChange={handleInput}
          onPointerDown={(event) => {
            event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
            onPointerDown?.(event);
          }}
          onBlur={(event) => {
            delete event.currentTarget.dataset.neoverseFocusOrigin;
            commit();
            onBlur?.(event);
          }}
          onKeyDown={handleKeyDown}
          onCompositionStart={(event) => {
            composing.current = true;
            rest.onCompositionStart?.(event);
          }}
          onCompositionEnd={(event) => {
            composing.current = false;
            if (controlled) {
              setCompositionDraft(null);
              if (!rest.disabled && !rest.readOnly) updateDraft(event.currentTarget.value);
            }
            rest.onCompositionEnd?.(event);
          }}
        />
      </InputEditor>
      <span className="ui-input-number__steps">
        {[1, -1].map((direction) => (
          <button
            key={direction}
            className="ui-input-number__step"
            type="button"
            tabIndex={-1}
            aria-label={direction > 0 ? incrementLabel : decrementLabel}
            title={direction > 0 ? incrementLabel : decrementLabel}
            disabled={rest.disabled || rest.readOnly}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              event.preventDefault();
              stepFromPointer(direction);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="ui-input-number__indicator">
              <path d={direction > 0 ? 'm6 15 6-6 6 6' : 'm6 9 6 6-6 6'} />
            </svg>
          </button>
        ))}
      </span>
    </div>
  );
}
