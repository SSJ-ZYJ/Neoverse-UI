import { type InputCaret, syncInputCaret } from '@neoverse-ui/motion';
import { type InputHTMLAttributes, type ReactElement, useRef, useState } from 'react';
import { mergeClassNames } from '../../internal.js';
import { finishCaretComposition, useCaretLayoutEffect, useCaretMotion } from './caret-motion.js';

interface InputEditorProps {
  'data-neoverse-material'?: string | undefined;
  children: ReactElement<InputHTMLAttributes<HTMLInputElement>>;
  className?: string;
  centered?: boolean;
}

/** Mirror a native input without taking over its ref, value or composition handlers */
export function InputEditor({ children, className, centered, ...scope }: InputEditorProps) {
  const input = useRef<HTMLInputElement | null>(null);
  const glyph = useRef<HTMLSpanElement | null>(null);
  const [focused, setFocused] = useState(false);
  const [composing, setComposing] = useState(false);
  const [sample, setCaret] = useState<InputCaret | null>(null);
  const { disabled, readOnly, type } = children.props;
  const editable = focused && !composing && !disabled && !readOnly;
  const masked = type?.toLowerCase() === 'password';
  // Never render a previous unmasked prefix while the input changes type.
  const caret = sample?.masked === masked ? sample : null;
  const prefix = caret?.text.slice(0, caret.index) ?? '';

  function syncCaret(event?: Event) {
    setCaret(input.current ? syncInputCaret(input.current, sample, event) : null);
  }

  const focus = useCaretMotion(
    input,
    glyph,
    focused,
    editable && caret !== null,
    prefix,
    caret?.scroll ?? 0,
    caret?.text ?? '',
    syncCaret,
  );
  // A controlled edit, step or option commit can change the text without an input event.
  useCaretLayoutEffect(() => {
    if (
      editable &&
      sample &&
      input.current &&
      (masked || sample.masked || input.current.value !== sample.text)
    ) {
      syncCaret();
    }
  });
  function holdCaret(event?: Event) {
    syncCaret(event);
    focus.hold(editable);
  }

  return (
    <span
      {...scope}
      className={mergeClassNames('ui-input-editor', className)}
      data-caret={editable && caret ? 'overlay' : 'native'}
      onPointerDownCapture={focus.markPointerFocus}
      onFocusCapture={(event) => {
        input.current = event.target as HTMLInputElement;
        setFocused(true);
        focus.syncOnFocus();
      }}
      onBlurCapture={() => {
        focus.clearPointerFocus();
        input.current = null;
        setFocused(false);
        setComposing(false);
        setCaret(null);
      }}
      onInputCapture={(event) => holdCaret(event.nativeEvent)}
      onSelectCapture={() => holdCaret()}
      onClickCapture={(event) => syncCaret(event.nativeEvent)}
      onKeyDownCapture={(event) => {
        const type = input.current?.type;
        if (editable && (type === 'email' || type === 'number')) syncCaret(event.nativeEvent);
      }}
      onKeyUpCapture={() => syncCaret()}
      onScrollCapture={() => syncCaret()}
      onCompositionStartCapture={() => setComposing(true)}
      onCompositionEndCapture={() => finishCaretComposition(setComposing, syncCaret)}
    >
      {children}
      {editable && caret ? (
        <span
          className={`ui-input-caret${focus.holding ? ' ui-input-caret--holding' : ''}`}
          aria-hidden="true"
        >
          <span style={{ transform: `translateX(${-caret.scroll}px)` }}>
            <span className="ui-input-caret__prefix">{prefix}</span>
            <span ref={glyph} className="ui-input-caret__glyph" />
            {centered ? (
              <span className="ui-input-caret__suffix">{caret.text.slice(caret.index)}</span>
            ) : null}
          </span>
        </span>
      ) : null}
    </span>
  );
}
