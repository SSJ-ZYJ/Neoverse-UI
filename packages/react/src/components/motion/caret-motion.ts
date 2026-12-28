import { syncCaretFlight } from '@neoverse-ui/motion';
import type * as React from 'react';
import {
  type RefObject,
  startTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

// Firefox can deliver the final input after compositionend. A synchronous
// caret render would restore the previous controlled value before onChange.
export function finishCaretComposition(setComposing: (active: boolean) => void, sync: () => void) {
  startTransition(() => {
    setComposing(false);
    sync();
  });
}

export const useCaretLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Sync the mirrored caret whenever the active text box's native selection or
 * layout size changes (arrow keydown/repeat, Home/End, mouse drag, or resize).
 */
export function watchCaretSelection(
  getControl: () => HTMLInputElement | HTMLTextAreaElement | null | undefined,
  onSync: () => void,
): () => void {
  if (typeof document === 'undefined') return () => undefined;
  const handle = () => {
    const editor = getControl();
    if (editor && document.activeElement === editor) onSync();
  };
  document.addEventListener('selectionchange', handle);
  const editor = getControl();
  const resize =
    editor && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onSync) : undefined;
  if (editor) resize?.observe(editor);
  return () => {
    document.removeEventListener('selectionchange', handle);
    resize?.disconnect();
  };
}

/**
 * Wait until the browser commits a pointer-initiated click caret before
 * mounting the overlay, avoiding a transient flash at index 0.
 */
export function deferPointerFocus(onSync: () => void): () => void {
  if (typeof requestAnimationFrame === 'function') {
    const id = requestAnimationFrame(onSync);
    return () => cancelAnimationFrame(id);
  }
  let canceled = false;
  queueMicrotask(() => {
    if (!canceled) onSync();
  });
  return () => {
    canceled = true;
  };
}

/** Sync the active text box's selection while focused and glide the mirrored caret before paint. */
export function useCaretMotion(
  control: RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
  glyph: RefObject<HTMLSpanElement | null>,
  focused: boolean,
  active: boolean,
  prefix: string,
  scrollLeft: number,
  text: string,
  onSync: () => void,
  scrollTop = 0,
  width = 0,
) {
  const sync = useRef(onSync);
  sync.current = onSync;
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerFocusing = useRef(false);
  const cancelPointerFocus = useRef<(() => void) | null>(null);
  const clearPointerFocus = () => {
    pointerFocusing.current = false;
    cancelPointerFocus.current?.();
    cancelPointerFocus.current = null;
  };
  useEffect(
    () => () => {
      if (holdTimer.current !== null) clearTimeout(holdTimer.current);
      cancelPointerFocus.current?.();
    },
    [],
  );
  useEffect(() => {
    if (!focused) return;
    return watchCaretSelection(
      () => control.current,
      () => {
        pointerFocusing.current = false;
        cancelPointerFocus.current?.();
        cancelPointerFocus.current = null;
        sync.current();
      },
    );
  }, [focused, control]);
  const lastScrollLeft = useRef(0);
  const lastScrollTop = useRef(0);
  const lastWidth = useRef(0);
  useCaretLayoutEffect(() => {
    const reset =
      scrollLeft !== lastScrollLeft.current ||
      scrollTop !== lastScrollTop.current ||
      width !== lastWidth.current;
    syncCaretFlight(glyph.current, text, reset);
    lastScrollLeft.current = scrollLeft;
    lastScrollTop.current = scrollTop;
    lastWidth.current = width;
  }, [active, prefix, scrollLeft, scrollTop, text, width]);
  return {
    holding,
    hold: (canHold: boolean) => {
      if (!canHold) return;
      setHolding(true);
      if (holdTimer.current !== null) clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => setHolding(false), 600);
    },
    markPointerFocus: () => {
      if (!focused) pointerFocusing.current = true;
    },
    syncOnFocus: () => {
      if (pointerFocusing.current) {
        cancelPointerFocus.current?.();
        cancelPointerFocus.current = deferPointerFocus(() => {
          clearPointerFocus();
          sync.current();
        });
      } else {
        sync.current();
      }
    },
    clearPointerFocus,
  };
}

/** Own multi-line mirrored caret state and 2D glide lifecycle for React UiTextarea. */
export function useTextareaCaret(
  control: RefObject<HTMLTextAreaElement | null>,
  disabled: boolean | undefined,
  readOnly: boolean | undefined,
  handlers: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  const glyph = useRef<HTMLSpanElement | null>(null);
  const [focused, setFocused] = useState(false);
  const [composing, setComposing] = useState(false);
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [caret, setCaret] = useState<{
    index: number;
    prefix: string;
    suffix: string;
    scrollLeft: number;
    scrollTop: number;
    width: number;
    text: string;
  } | null>(null);
  const showsCaret = focused && !composing && !disabled && !readOnly && caret !== null;
  const sync = () => {
    const node = control.current;
    if (!node) {
      setCaret(null);
      return;
    }
    const start = node.selectionStart;
    const next =
      start !== null && start === node.selectionEnd
        ? {
            index: start,
            prefix: node.value.slice(0, start),
            suffix: node.value.slice(start),
            scrollLeft: node.scrollLeft,
            scrollTop: node.scrollTop,
            width: node.clientWidth,
            text: node.value,
          }
        : null;
    setCaret((previous) =>
      previous?.index === next?.index &&
      previous?.prefix === next?.prefix &&
      previous?.suffix === next?.suffix &&
      previous?.scrollLeft === next?.scrollLeft &&
      previous?.scrollTop === next?.scrollTop &&
      previous?.width === next?.width &&
      previous?.text === next?.text
        ? previous
        : next,
    );
  };
  const hold = () => {
    if (!focused || composing || disabled || readOnly) return;
    setHolding(true);
    if (holdTimer.current !== null) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => setHolding(false), 600);
  };
  useEffect(
    () => () => {
      if (holdTimer.current !== null) clearTimeout(holdTimer.current);
    },
    [],
  );
  const focus = useCaretMotion(
    control,
    glyph,
    focused,
    showsCaret,
    caret?.prefix ?? '',
    caret?.scrollLeft ?? 0,
    caret?.text ?? '',
    sync,
    caret?.scrollTop ?? 0,
    caret?.width ?? 0,
  );
  return {
    glyph,
    caret,
    showsCaret,
    holding,
    eventProps: {
      onPointerDown: (event: React.PointerEvent<HTMLTextAreaElement>) => {
        event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
        focus.markPointerFocus();
        handlers.onPointerDown?.(event);
      },
      onFocus: (event: React.FocusEvent<HTMLTextAreaElement>) => {
        setFocused(true);
        focus.syncOnFocus();
        handlers.onFocus?.(event);
      },
      onBlur: (event: React.FocusEvent<HTMLTextAreaElement>) => {
        delete event.currentTarget.dataset.neoverseFocusOrigin;
        focus.clearPointerFocus();
        setFocused(false);
        setCaret(null);
        handlers.onBlur?.(event);
      },
      onInput: (event: React.InputEvent<HTMLTextAreaElement>) => {
        sync();
        hold();
        handlers.onInput?.(event);
      },
      onSelect: (event: React.SyntheticEvent<HTMLTextAreaElement>) => {
        sync();
        hold();
        handlers.onSelect?.(event);
      },
      onClick: (event: React.MouseEvent<HTMLTextAreaElement>) => {
        sync();
        handlers.onClick?.(event);
      },
      onKeyUp: (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        sync();
        handlers.onKeyUp?.(event);
      },
      onScroll: (event: React.UIEvent<HTMLTextAreaElement>) => {
        sync();
        handlers.onScroll?.(event);
      },
      onCompositionStart: (event: React.CompositionEvent<HTMLTextAreaElement>) => {
        setComposing(true);
        handlers.onCompositionStart?.(event);
      },
      onCompositionEnd: (event: React.CompositionEvent<HTMLTextAreaElement>) => {
        finishCaretComposition(setComposing, sync);
        handlers.onCompositionEnd?.(event);
      },
    },
  };
}
