import { inferInputSelection } from './inferred-caret.js';

type PasswordMask = { glyph: string; grouped: boolean };
const passwordMasks = new WeakMap<Document, PasswordMask>();
let graphemes: Intl.Segmenter | undefined;

// Native password fields vary both in dot width and in whether a combined
// character occupies one dot or one per UTF-16 unit. Measure fixed samples
// once, outside any form and isolated from page styles and password managers.
function passwordMask(doc: Document): PasswordMask {
  const known = passwordMasks.get(doc);
  if (known) return known;
  const host = doc.createElement('span');
  host.inert = true;
  host.style.cssText = 'position:fixed;visibility:hidden;contain:strict';
  const root = host.attachShadow({ mode: 'closed' });
  function sample(type: string, text: string) {
    const field = doc.createElement('input');
    field.type = type;
    field.disabled = true;
    field.autocomplete = 'off';
    field.style.cssText = 'width:1px;padding:0;border:0;font:32px Arial,sans-serif';
    field.value = text.repeat(16);
    root.append(field);
    return field;
  }
  const single = sample('password', 'x');
  const combined = sample('password', 'e\u0301');
  const bullet = sample('text', '\u2022');
  const circle = sample('text', '\u25cf');
  doc.body.append(host);
  const width = single.scrollWidth;
  const mask = {
    glyph:
      Math.abs(width - bullet.scrollWidth) <= Math.abs(width - circle.scrollWidth)
        ? '\u2022'
        : '\u25cf',
    grouped: width > 0 && combined.scrollWidth === width,
  };
  host.remove();
  passwordMasks.set(doc, mask);
  return mask;
}

/** The insertion index addresses the displayed text, not the underlying password. */
export type InputCaret = { index: number; text: string; scroll: number; masked: boolean };

/** Synchronize a collapsed insertion slot. Password snapshots contain only native mask dots. */
export function syncInputCaret(
  input: HTMLInputElement,
  previous: InputCaret | null = null,
  event?: Event,
): InputCaret | null {
  const inferred = input.type === 'email' || input.type === 'number';
  const selection = inferred ? inferInputSelection(input, event) : null;
  const offset = inferred ? selection?.end : input.selectionStart;
  if (offset == null || (!inferred && offset !== input.selectionEnd)) return null;
  const masked = input.type === 'password';
  let scroll = input.scrollLeft;
  let index = offset;
  let text = selection?.text ?? input.value;
  if (masked && text) {
    const mask = passwordMask(input.ownerDocument);
    let length = text.length;
    // Plain Latin input needs no segmentation. Avoid a regexp match retaining the password.
    let simple = 0;
    if (mask.grouped) {
      while (simple < length && text.charCodeAt(simple) < 0x300) simple++;
    }
    if (mask.grouped && simple < length) {
      graphemes ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      index = 0;
      length = 0;
      for (const part of graphemes.segment(text)) {
        if (part.index < offset) index++;
        length++;
      }
    }
    text =
      previous?.masked && previous.text.length === length
        ? previous.text
        : mask.glyph.repeat(length);
  }
  // WebKit can leave a bulk insertion offscreen. Only reveal an extended
  // value at its end; scrolling without an edit stays user-controlled.
  if ((masked || inferred) && index === text.length && index > (previous?.text.length ?? 0)) {
    const end = input.scrollWidth - input.clientWidth;
    if (end > scroll && end > 0) {
      input.scrollLeft = end;
      scroll = input.scrollLeft;
    }
  }
  if (
    previous?.index === index &&
    previous.scroll === scroll &&
    previous.masked === masked &&
    previous.text === text
  ) {
    return previous;
  }
  return { index, text, scroll, masked };
}
