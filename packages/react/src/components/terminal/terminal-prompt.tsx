import { type InputCaret, syncInputCaret } from '@neoverse-ui/motion';
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { UiSpinner } from '../display/spinner.js';
import { finishCaretComposition, useCaretMotion } from '../motion/caret-motion.js';
import {
  TerminalPromptContext,
  type TerminalPromptPreset,
  type TerminalPromptSegment,
} from './terminal-prompt-context.js';

export interface UiTerminalPromptProps
  extends Omit<
    ComponentPropsWithRef<'input'>,
    'size' | 'type' | 'value' | 'defaultValue' | 'children'
  > {
  label: string;
  value?: string;
  defaultValue?: string;
  suggestion?: string;
  type?: 'text' | 'password' | 'search';
  symbol?: string;
  preset?: TerminalPromptPreset;
  segments?: readonly TerminalPromptSegment[];
  /** Keep the editor focused and read-only while a command runs */
  busy?: boolean;
  error?: boolean;
  context?: ReactNode;
  renderSegment?: (segment: TerminalPromptSegment) => ReactNode;
  onValueChange?: (value: string) => void;
}

export function UiTerminalPrompt({
  id,
  label,
  value,
  defaultValue = '',
  suggestion = '',
  type = 'text',
  symbol = '❯',
  segments = [],
  preset = 'tokyo-night',
  disabled = false,
  readOnly: locked = false,
  busy = false,
  error = false,
  context,
  renderSegment,
  onValueChange,
  className = '',
  style,
  ref,
  onPointerDown,
  onFocus,
  onBlur,
  onChange,
  onSelect,
  onClick,
  onKeyUp,
  onScroll,
  onCompositionStart,
  onCompositionEnd,
  autoComplete = 'off',
  autoCapitalize = 'off',
  spellCheck = false,
  ...rest
}: UiTerminalPromptProps) {
  const generatedId = useId();
  const resolvedId = id ?? generatedId;
  const input = useRef<HTMLInputElement | null>(null);
  const [internal, setInternal] = useState(defaultValue);
  const [focused, setFocused] = useState(false);
  const [composing, setComposing] = useState(false);
  const [editor, setEditor] = useState<InputCaret | null>(null);
  const current = value ?? internal;
  const readOnly = locked || busy;
  const syncEditor = () => {
    setEditor(input.current ? syncInputCaret(input.current, editor) : null);
  };
  // Selection can move when a controlled value or suggestion changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: Native selection changes after React commits a new input value.
  useEffect(() => {
    if (focused) syncEditor();
  }, [current, suggestion, type]);
  const editable = focused && !composing && !disabled && !readOnly;
  const caret = editable && editor?.masked === (type === 'password') ? editor : null;
  const suffix =
    caret &&
    !caret.masked &&
    caret.index === caret.text.length &&
    current &&
    suggestion.startsWith(current)
      ? suggestion.slice(current.length)
      : '';
  // The prompt draws its own breathing caret; states that need precise native
  // editing keep the browser caret instead.
  const caretPrefix = caret?.text.slice(0, caret.index) ?? '';
  const caretGlyph = useRef<HTMLSpanElement | null>(null);
  const caretFocus = useCaretMotion(
    input,
    caretGlyph,
    focused,
    caret !== null,
    caretPrefix,
    caret?.scroll ?? 0,
    caret?.text ?? '',
    syncEditor,
  );
  return (
    <div
      className={`ui-terminal-prompt ${className}`}
      style={style}
      data-preset={preset}
      data-error={error ? 'true' : 'false'}
      data-disabled={disabled ? 'true' : 'false'}
      data-caret={busy ? 'hidden' : caret ? 'overlay' : 'native'}
    >
      <TerminalPromptContext segments={segments} context={context} renderSegment={renderSegment} />
      <label className="ui-terminal-prompt__entry" htmlFor={resolvedId}>
        <span className="ui-terminal-prompt__symbol" aria-hidden="true">
          {symbol}
        </span>
        <span className="ui-terminal-prompt__input-wrap">
          {caret && suffix ? (
            <span className="ui-terminal-prompt__ghost" aria-hidden="true">
              <span style={{ transform: `translateX(${-caret.scroll}px)` }}>
                <span className="ui-terminal-prompt__ghost-prefix">{current}</span>
                <span className="ui-terminal-prompt__ghost-suffix">{suffix}</span>
              </span>
            </span>
          ) : null}
          <input
            {...rest}
            ref={(node) => {
              input.current = node;
              if (typeof ref === 'function') return ref(node);
              if (ref) ref.current = node;
            }}
            id={resolvedId}
            className="ui-terminal-prompt__editor"
            type={type}
            value={current}
            disabled={disabled}
            readOnly={readOnly}
            aria-busy={busy || rest['aria-busy']}
            aria-label={label}
            aria-invalid={error || undefined}
            autoComplete={autoComplete}
            autoCapitalize={autoCapitalize}
            spellCheck={spellCheck}
            onPointerDown={(event) => {
              caretFocus.markPointerFocus();
              onPointerDown?.(event);
            }}
            onFocus={(event) => {
              setFocused(true);
              caretFocus.syncOnFocus();
              onFocus?.(event);
            }}
            onBlur={(event) => {
              caretFocus.clearPointerFocus();
              setFocused(false);
              setEditor(null);
              onBlur?.(event);
            }}
            onChange={(event) => {
              setInternal(event.currentTarget.value);
              onValueChange?.(event.currentTarget.value);
              syncEditor();
              caretFocus.hold(editable);
              onChange?.(event);
            }}
            onSelect={(event) => {
              syncEditor();
              caretFocus.hold(editable);
              onSelect?.(event);
            }}
            onClick={(event) => {
              syncEditor();
              onClick?.(event);
            }}
            onKeyUp={(event) => {
              syncEditor();
              onKeyUp?.(event);
            }}
            onScroll={(event) => {
              syncEditor();
              onScroll?.(event);
            }}
            onCompositionStart={(event) => {
              setComposing(true);
              onCompositionStart?.(event);
            }}
            onCompositionEnd={(event) => {
              finishCaretComposition(setComposing, syncEditor);
              onCompositionEnd?.(event);
            }}
          />
          {busy ? (
            <UiSpinner size="sm" className="ui-terminal-prompt__busy" aria-hidden="true" />
          ) : null}
          {caret ? (
            <span
              className={`ui-terminal-prompt__caret${caretFocus.holding ? ' ui-terminal-prompt__caret--holding' : ''}`}
              aria-hidden="true"
            >
              <span style={{ transform: `translateX(${-caret.scroll}px)` }}>
                <span className="ui-terminal-prompt__caret-prefix">{caretPrefix}</span>
                <span ref={caretGlyph} className="ui-terminal-prompt__caret-glyph" />
              </span>
            </span>
          ) : null}
        </span>
      </label>
    </div>
  );
}
