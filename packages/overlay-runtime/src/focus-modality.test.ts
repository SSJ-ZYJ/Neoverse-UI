import { expect, test } from 'bun:test';
import {
  focusElement,
  installFocusModality,
  markPointerModality,
  trapModalTabKey,
} from './index.js';

function focusDocument() {
  const doc = Object.assign(new EventTarget(), { activeElement: null as HTMLElement | null });
  const ownerDocument = doc as unknown as Document;
  installFocusModality(ownerDocument);
  function control() {
    const attributes = new Map<string, string>();
    let focusVisible: boolean | undefined;
    const element = {
      ownerDocument,
      tabIndex: 0,
      closest: () => null,
      matches: (selector: string) => selector.startsWith('button'),
      hasAttribute: (name: string) => attributes.has(name),
      setAttribute: (name: string, value: string) => attributes.set(name, value),
      removeAttribute: (name: string) => attributes.delete(name),
      focus(options?: { focusVisible?: boolean }) {
        doc.activeElement = element;
        focusVisible = options?.focusVisible;
      },
    } as unknown as HTMLElement;
    return {
      element,
      origin: () => attributes.get('data-neoverse-focus-origin'),
      visible: () => focusVisible,
    };
  }
  const key = (key: string) => doc.dispatchEvent(Object.assign(new Event('keydown'), { key }));
  const press = (button: number) =>
    doc.dispatchEvent(Object.assign(new Event('pointerdown'), { button }));
  return { doc, control, key, press, ownerDocument };
}

test('pointer focus rings remain suppressed until keyboard navigation resumes', () => {
  const { control, key, ownerDocument } = focusDocument();
  const target = control();
  markPointerModality(ownerDocument);
  for (const input of ['Shift', 'Escape']) {
    key(input);
    focusElement(target.element);
    expect(target.origin()).toBe('pointer');
    expect(target.visible()).toBe(false);
  }
  key('ArrowDown');
  key('Escape');
  focusElement(target.element);
  expect(target.origin()).toBeUndefined();
  expect(target.visible()).toBe(true);
});

test('only a primary press on a non-editor hides an existing control ring', () => {
  const { doc, control, key, press } = focusDocument();
  const target = control();
  target.element.focus();
  press(2);
  expect(target.origin()).toBeUndefined();
  press(0);
  expect(target.origin()).toBe('pointer');
  expect(doc.activeElement).toBe(target.element);
  key('Tab');
  expect(target.origin()).toBeUndefined();
  target.element.matches = () => true;
  press(0);
  expect(target.origin()).toBeUndefined();
});

test('Tab and Shift+Tab wrap at opposite ends of a modal', () => {
  const { doc, control, ownerDocument } = focusDocument();
  const first = control().element;
  const last = control().element;
  const container = {
    ownerDocument,
    contains: (node: unknown) => node === first || node === last,
    querySelectorAll: () => [first, last],
  } as unknown as HTMLElement;
  last.focus();
  for (const shiftKey of [false, true]) {
    const event = Object.assign(new Event('keydown', { cancelable: true }), {
      key: 'Tab',
      shiftKey,
    });
    expect(trapModalTabKey(event as KeyboardEvent, container)).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(shiftKey ? last : first);
  }
});
