import { expect, test, vi } from 'bun:test';
import { Window } from 'happy-dom';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { UiDialog } from '../../components/overlays/dialog';
import { UiToast } from '../../components/overlays/toast';

test('Dialog and Toast defer browser-only portals until mounted', () => {
  const dialog = renderToStaticMarkup(
    <UiDialog open title="Review changes" onOpenChange={() => undefined}>
      Review details
    </UiDialog>,
  );
  const toast = renderToStaticMarkup(
    <UiToast open message="Saved" dismissLabel="Dismiss" onOpenChange={() => undefined} />,
  );
  expect(dialog).toBe('');
  expect(toast).toBe('');
});

async function withToast(verify: (root: Root, browser: Window) => Promise<void>) {
  const browser = new Window();
  const globals = {
    window: browser,
    document: browser.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const [name, value] of Object.entries(globals)) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  }
  const container = browser.document.createElement('div');
  browser.document.body.append(container);
  const root = createRoot(container as unknown as Element);

  try {
    await verify(root, browser);
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
    await browser.happyDOM.close();
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
}

test('Toast resets dismissal for different and repeated messages without interrupting focus or hover', () =>
  withToast(async (root, browser) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    Object.assign(browser, { setTimeout, clearTimeout });
    const requests: boolean[] = [];
    const render = (resetKey: number, message: string, duration = 100) =>
      act(async () => {
        root.render(
          <UiToast
            open
            message={message}
            resetKey={resetKey}
            duration={duration}
            onOpenChange={(open) => requests.push(open)}
          />,
        );
      });
    await render(0, 'Saved');
    const toast = browser.document.querySelector('.ui-toast');
    const surface = toast?.querySelector('.ui-toast__surface');
    if (!toast || !surface) throw new Error('Missing toast surface');
    for (const key of [1, 2]) {
      vi.advanceTimersByTime(99);
      await render(key, 'Sent');
      expect(browser.document.querySelector('.ui-toast__surface')).toBe(surface);
      expect(surface.textContent).toBe('Sent');
    }
    vi.advanceTimersByTime(99);
    expect(requests).toEqual([]);
    const dismiss = toast.querySelector('button');
    if (!dismiss) throw new Error('Missing dismiss button');
    toast.dispatchEvent(new browser.Event('pointerenter'));
    dismiss.focus();
    await render(3, 'Sent');
    vi.advanceTimersByTime(200);
    toast.dispatchEvent(new browser.Event('pointerleave'));
    vi.advanceTimersByTime(200);
    expect(requests).toEqual([]);
    dismiss.blur();
    vi.advanceTimersByTime(100);
    expect(requests).toEqual([false]);
    await render(4, 'Persistent', 0);
    vi.advanceTimersByTime(5000);
    expect(requests).toEqual([false]);
    await render(5, 'Last');
    await act(async () => root.render(null));
    vi.advanceTimersByTime(200);
    expect(requests).toEqual([false]);
  }));

test('Toast offers only the requested action without asking its owner to dismiss', () =>
  withToast(async (root, browser) => {
    const requests: boolean[] = [];
    let actions = 0;
    await act(async () => {
      root.render(
        <UiToast
          open
          presentation="action-only"
          message="Show details"
          onOpenChange={(open) => requests.push(open)}
          onAction={() => {
            actions++;
          }}
        />,
      );
    });
    const buttons = browser.document.querySelectorAll('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.textContent).toBe('Show details');
    await act(async () => buttons[0]?.click());
    expect(actions).toBe(1);
    expect(requests).toEqual([]);
  }));

test('Toast lets readers dismiss messages with or without an accompanying action', () =>
  withToast(async (root, browser) => {
    for (const presentation of ['compact', 'action', 'notification'] as const) {
      const updates: boolean[] = [];
      await act(async () => {
        root.render(
          <UiToast
            open
            presentation={presentation}
            duration={presentation === 'notification' ? 0 : 4000}
            message="Changes saved."
            dismissLabel="Dismiss notification"
            action={presentation === 'action' ? <button type="button">View</button> : undefined}
            onOpenChange={(nextOpen) => updates.push(nextOpen)}
          />,
        );
      });

      const dismiss = browser.document.querySelector('button[aria-label="Dismiss notification"]');
      expect(dismiss).not.toBeNull();
      expect(browser.document.querySelector('.ui-toast__indicator')).not.toBeNull();
      expect(dismiss?.querySelector('svg')).not.toBeNull();
      expect(dismiss?.textContent?.trim()).toBe('');

      await act(async () => {
        dismiss?.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
      });
      expect(updates).toEqual([false]);
    }
  }));

test('Dialog bridges ancestor material scope onto the portal on mount and during close', async () => {
  const browser = new Window();
  const globals = {
    window: browser,
    document: browser.document,
    MutationObserver: browser.MutationObserver,
    HTMLElement: browser.HTMLElement,
    HTMLDialogElement: browser.HTMLDialogElement,
    Element: browser.Element,
    Node: browser.Node,
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const [name, value] of Object.entries(globals)) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  }
  const nativeGetComputedStyle = browser.getComputedStyle.bind(browser);
  browser.getComputedStyle = (target) => {
    const style = nativeGetComputedStyle(target);
    return new Proxy(style, {
      get(obj, prop, receiver) {
        if (prop === 'getPropertyValue') {
          return (name: string) =>
            name === '--neoverse-scope-material'
              ? (target
                  .closest('[data-neoverse-material]')
                  ?.getAttribute('data-neoverse-material') ?? '')
              : obj.getPropertyValue(name);
        }
        const value = Reflect.get(obj, prop, receiver);
        return typeof value === 'function' ? value.bind(obj) : value;
      },
    });
  };
  const host = browser.document.createElement('div');
  host.dataset.neoverseMaterial = 'frosted';
  browser.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  const requests: boolean[] = [];

  try {
    await act(async () => {
      root.render(
        <UiDialog
          open
          title="Scoped dialog"
          closeLabel="Close preview"
          className="preview-panel"
          portalClassName="preview-motion"
          onOpenChange={(open) => requests.push(open)}
        >
          Body
        </UiDialog>,
      );
    });
    const portal = browser.document.querySelector('.ui-dialog')?.parentElement;
    expect(portal?.matches('.preview-motion')).toBe(true);
    expect(portal?.querySelector('dialog.preview-panel:not(.preview-motion)')).not.toBeNull();
    expect(portal?.querySelector('.ui-dialog__backdrop')).not.toBeNull();
    const button = browser.document.querySelector('dialog header button');
    expect(button?.getAttribute('aria-label')).toBe('Close preview');
    await act(async () => {
      button?.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
    expect(requests).toEqual([false]);
    expect(browser.document.querySelector('dialog')?.open).toBe(true);
    expect(browser.document.querySelector('dialog footer')).toBeNull();
    expect(portal?.getAttribute('data-neoverse-material')).toBe('frosted');

    await act(async () => {
      root.render(
        <UiDialog open={false} title="Scoped dialog" onOpenChange={() => undefined}>
          Body
        </UiDialog>,
      );
    });
    expect(portal?.getAttribute('data-neoverse-material')).toBe('frosted');
  } finally {
    await act(async () => root.unmount());
    await browser.happyDOM.close();
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});
