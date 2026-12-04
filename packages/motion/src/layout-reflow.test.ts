import { expect, mock, test } from 'bun:test';
import { attachLayoutReflow } from './layout/layout-reflow.js';

test('reflow honors reduced motion before an existing media listener receives the change', () => {
  let reduced = false;
  let y = 40;
  let changed: (() => void) | undefined;
  const animate = mock(() => ({ cancel: () => undefined }));
  const events = new EventTarget();
  const defaultView = {
    matchMedia: () => Object.assign(new EventTarget(), { matches: reduced }),
    ResizeObserver: class {
      observe = () => undefined;
      disconnect = () => undefined;
    },
    MutationObserver: class {
      constructor(callback: () => void) {
        changed = callback;
      }
      observe = () => undefined;
      disconnect = () => undefined;
    },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
    Event,
    getComputedStyle: () => ({ height: '100px', getPropertyValue: () => '200ms' }),
  };
  const child = { animate, matches: () => true, getBoundingClientRect: () => ({ x: 0, y }) };
  const root = {
    ownerDocument: { defaultView },
    children: [child],
    offsetWidth: 100,
    offsetHeight: 100,
    getBoundingClientRect: () => ({ x: 0, y: 0, width: 100, height: 100 }),
    animate,
    dispatchEvent: events.dispatchEvent.bind(events),
  } as unknown as HTMLElement;

  const dispose = attachLayoutReflow(root, root, '*');
  try {
    if (!changed) throw new Error('The reflow observer did not attach');
    reduced = true;
    y = 0;
    changed();
    expect(animate).not.toHaveBeenCalled();

    reduced = false;
    y = 40;
    changed();
    expect(animate).toHaveBeenCalledTimes(1);
  } finally {
    dispose();
  }
});
