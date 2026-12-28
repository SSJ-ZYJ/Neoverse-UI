// Email and number controls expose no selectionStart/End. Observe native
// edits and pointer hits without changing the type, the value or the selection.
type InferredSelection = {
  value: string;
  text: string;
  start: number | null;
  end: number | null;
  move: KeyboardEvent | null;
};
const positions = new WeakMap<HTMLInputElement, InferredSelection>();

// A number editor can display "-", "12." or "1e-" while value is empty or
// omits the decimal point. Keep only the painted draft; never submit it.
function numberText(
  input: HTMLInputElement,
  state: InferredSelection,
  value: string,
  edit?: InputEvent,
) {
  if (!value && !input.validity.badInput) return '';
  if (!edit) return value === state.value ? state.text : value;
  let { start, end } = state;
  if (start === null || end === null) return value;
  const { inputType, data } = edit;
  if (inputType === 'deleteContentBackward' || inputType === 'deleteContentForward') {
    if (start === end) {
      if (inputType === 'deleteContentBackward') start = Math.max(0, start - 1);
      else end++;
    }
  } else if (inputType !== 'insertText' && inputType !== 'insertFromPaste') {
    return value;
  }
  const inserted = data ?? '';
  if (state.text.length - (end - start) + inserted.length === value.length) return value;
  const draft = state.text.slice(0, start) + inserted + state.text.slice(end);
  return input.validity.badInput || Number(draft) === input.valueAsNumber ? draft : value;
}

function afterEdit(before: InferredSelection, text: string, edit?: InputEvent) {
  // A full replacement can arrive before the preceding select-all notification.
  if (edit?.data === text) return text.length;
  const { start, end, text: old } = before;
  if (start !== null && end !== null) {
    // Keep the unedited suffix anchored, even among repeated characters.
    const delta = text.length - old.length;
    const slot = edit?.inputType?.endsWith('Forward') ? start : end + delta;
    if (
      slot >= 0 &&
      slot <= text.length &&
      text.startsWith(old.slice(0, Math.min(start, slot))) &&
      text.endsWith(old.slice(slot - delta))
    ) {
      return slot;
    }
  }
  // Autocomplete, undo and replacement edits need not start at the old caret.
  let suffix = 0;
  while (
    suffix < Math.min(old.length, text.length) &&
    old.at(-1 - suffix) === text.at(-1 - suffix)
  ) {
    suffix++;
  }
  return text.length - suffix;
}

function afterMove(state: InferredSelection, key: KeyboardEvent) {
  const { start, end, text } = state;
  if (key.key === 'Home' || key.key === 'ArrowUp') return 0;
  if (key.key === 'End' || key.key === 'ArrowDown') return text.length;
  // Word jumps vary by platform. Leave an unknown slot to the native caret.
  if (key.ctrlKey || key.altKey || key.metaKey || start === null || end === null) return null;
  const step = start === end ? 1 : 0;
  return key.key === 'ArrowLeft' ? Math.max(0, start - step) : Math.min(text.length, end + step);
}

/** Yield to native editing while text is selected or the insertion slot is unknown. */
export function inferInputSelection(
  input: HTMLInputElement,
  event?: Event,
): InferredSelection | null {
  const value = input.value;
  const numeric = input.type === 'number';
  const doc = input.ownerDocument;
  let state = positions.get(input);
  if (!state) {
    state = { value, text: value, start: value.length, end: value.length, move: null };
    positions.set(input, state);
  }
  const edit = event?.type === 'input' ? (event as InputEvent) : undefined;
  const text = numeric ? numberText(input, state, value, edit) : value;
  const move = state.move;
  // Keydown precedes the browser's default action. Resolve it on the following
  // selection change or keyup, when application shortcuts can have canceled it.
  state.move = null;
  if (event?.type === 'keydown') {
    const key = event as KeyboardEvent;
    if (
      !key.isComposing &&
      !(numeric && (key.key === 'ArrowUp' || key.key === 'ArrowDown')) &&
      (key.key.startsWith('Arrow') || key.key === 'Home' || key.key === 'End')
    ) {
      state.move = key;
    }
  }
  const selected = doc.activeElement === input ? doc.getSelection()?.toString() : '';
  if (selected) {
    const first = text.indexOf(selected);
    let start = first === text.lastIndexOf(selected) && first >= 0 ? first : null;
    if (start === null && state.start !== null && state.end !== null) {
      const backwards = move?.key === 'ArrowLeft';
      const anchor = backwards ? state.end - selected.length : state.start;
      if (anchor >= 0 && text.startsWith(selected, anchor)) start = anchor;
    }
    state.value = value;
    state.text = text;
    state.start = start;
    state.end = start === null ? null : start + selected.length;
    return null;
  }

  let index = state.end;
  if (!text) {
    index = numeric && input.validity.badInput ? null : 0;
  } else if (event?.type === 'click' && (event as MouseEvent).detail > 0) {
    const { clientX, clientY, pointerType } = event as PointerEvent;
    const hit = doc.caretPositionFromPoint?.(clientX, clientY);
    index = hit?.offsetNode === input ? hit.offset : null;
    // A synthesized mouse click on a touch keyboard can snap to a word
    // boundary instead of the hit character. Don't cover the real caret.
    if (
      index &&
      index < text.length &&
      pointerType !== 'touch' &&
      doc.defaultView?.matchMedia('(pointer: coarse)').matches
    ) {
      index = null;
    }
  } else if (numeric && !edit?.inputType && (edit || value !== state.value)) {
    // A step button, native spin or controlled replacement rewrites the field.
    index = text.length;
  } else if (state.text !== text || edit) {
    index = afterEdit(state, text, edit);
  } else if (move && !move.defaultPrevented) {
    index = afterMove(state, move);
  }
  state.value = value;
  state.text = text;
  state.start = state.end = index;
  return state;
}
