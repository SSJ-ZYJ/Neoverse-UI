import { expect } from 'bun:test';
import { Window } from 'happy-dom';
import { act, type ReactNode } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';

/** Run measurement callbacks synchronously in motion tests without a layout engine */
export const immediateFrames = {
  requestAnimationFrame(callback: FrameRequestCallback) {
    callback(0);
    return 1;
  },
  cancelAnimationFrame: () => undefined,
};

type BrowserFixture = {
  browser: Window;
  container: InstanceType<Window['HTMLDivElement']>;
  render: (view: ReactNode) => Promise<void>;
  hydrate: (view: ReactNode) => Promise<void>;
};

/** Mount or hydrate one React tree and restore the previous globals even on failure */
export async function withBrowser(
  run: (fixture: BrowserFixture) => Promise<void>,
  overrides: Record<string, unknown> = {},
) {
  const browser = new Window();
  const container = browser.document.createElement('div');
  browser.document.body.append(container);
  const host = container as unknown as Element;
  const globals = {
    window: browser,
    document: browser.document,
    Element: browser.Element,
    HTMLElement: browser.HTMLElement,
    HTMLDialogElement: browser.HTMLDialogElement,
    Node: browser.Node,
    File: browser.File,
    Event: browser.Event,
    EventTarget: browser.EventTarget,
    KeyboardEvent: browser.KeyboardEvent,
    MouseEvent: browser.MouseEvent,
    MutationObserver: browser.MutationObserver,
    ResizeObserver: browser.ResizeObserver,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    requestAnimationFrame: browser.requestAnimationFrame.bind(browser),
    cancelAnimationFrame: browser.cancelAnimationFrame.bind(browser),
    IS_REACT_ACT_ENVIRONMENT: true,
    ...overrides,
  };
  const previous = new Map<string, PropertyDescriptor | undefined>();
  let root: Root | undefined;
  let hydrationErrors: unknown[] | undefined;
  try {
    for (const [name, value] of Object.entries(globals)) {
      previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
      Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    }
    await run({
      browser,
      container,
      async render(view) {
        await act(() => {
          root ??= createRoot(host);
          root.render(view);
        });
      },
      async hydrate(view) {
        const errors: unknown[] = [];
        hydrationErrors = errors;
        await act(() => {
          root = hydrateRoot(host, view, { onRecoverableError: (error) => errors.push(error) });
        });
      },
    });
    if (hydrationErrors) expect(hydrationErrors).toEqual([]);
  } finally {
    try {
      if (root) await act(() => root?.unmount());
    } finally {
      for (const [name, descriptor] of previous) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else Reflect.deleteProperty(globalThis, name);
      }
      await browser.happyDOM.close();
    }
  }
}
