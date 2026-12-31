import { expect, test, vi } from 'bun:test';
import { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { UiDialog } from '../../components/overlays/dialog';
import { UiToast } from '../../components/overlays/toast';
import { withBrowser } from '../browser.test-support';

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

test('Toast resets dismissal for different and repeated messages without interrupting focus or hover', () =>
  withBrowser(async ({ browser, render }) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      Object.assign(browser, { setTimeout, clearTimeout });
      const requests: boolean[] = [];
      const show = (resetKey: number, message: string, duration = 100) =>
        render(
          <UiToast
            open
            message={message}
            resetKey={resetKey}
            duration={duration}
            onOpenChange={(open) => requests.push(open)}
          />,
        );
      await show(0, 'Saved');
      const toast = browser.document.querySelector('.ui-toast');
      const surface = toast?.querySelector('.ui-toast__surface');
      const dismiss = toast?.querySelector('button');
      if (!toast || !surface || !dismiss) throw new Error('Missing dismissible toast');
      for (const key of [1, 2]) {
        vi.advanceTimersByTime(99);
        await show(key, 'Sent');
        expect(browser.document.querySelector('.ui-toast__surface')).toBe(surface);
        expect(surface.textContent).toBe('Sent');
      }
      vi.advanceTimersByTime(99);
      expect(requests).toEqual([]);
      toast.dispatchEvent(new browser.Event('pointerenter'));
      dismiss.focus();
      await show(3, 'Sent');
      vi.advanceTimersByTime(200);
      toast.dispatchEvent(new browser.Event('pointerleave'));
      vi.advanceTimersByTime(200);
      expect(requests).toEqual([]);
      dismiss.blur();
      vi.advanceTimersByTime(100);
      expect(requests).toEqual([false]);
      await show(4, 'Persistent', 0);
      vi.advanceTimersByTime(5000);
      expect(requests).toEqual([false]);
      await show(5, 'Last');
      await render(null);
      vi.advanceTimersByTime(200);
      expect(requests).toEqual([false]);
    } finally {
      vi.useRealTimers();
    }
  }));

test('Toast offers only the requested action without asking its owner to dismiss', () =>
  withBrowser(async ({ browser, render }) => {
    const requests: boolean[] = [];
    let actions = 0;
    await render(
      <UiToast
        open
        presentation="action-only"
        message="Show details"
        onOpenChange={(open) => requests.push(open)}
        onAction={() => actions++}
      />,
    );
    const buttons = browser.document.querySelectorAll('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.textContent).toBe('Show details');
    await act(async () => buttons[0]?.click());
    expect(actions).toBe(1);
    expect(requests).toEqual([]);
  }));

test('Toast lets readers dismiss messages with or without an accompanying action', () =>
  withBrowser(async ({ browser, render }) => {
    for (const presentation of ['compact', 'action', 'notification'] as const) {
      const updates: boolean[] = [];
      await render(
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

test('Dialog leaves Escape to the input method and respects disabled dismissal afterward', () =>
  withBrowser(async ({ browser, render }) => {
    const requests: boolean[] = [];
    const show = (closeOnEscape: boolean) =>
      render(
        <UiDialog
          open
          title="Search"
          closeOnEscape={closeOnEscape}
          onOpenChange={(open) => requests.push(open)}
        >
          <input aria-label="Query" />
        </UiDialog>,
      );
    await show(true);
    const input = browser.document.querySelector('dialog')?.querySelector('input');
    if (!input) throw new Error('Missing dialog input');
    input.focus();
    const dispatchEscape = (isComposing: boolean) =>
      input.dispatchEvent(
        new browser.KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          key: 'Escape',
          isComposing,
        }),
      );
    input.dispatchEvent(new browser.Event('compositionstart', { bubbles: true }));
    expect(dispatchEscape(true)).toBe(true);
    expect(requests).toEqual([]);
    expect(browser.document.activeElement).toBe(input);
    input.dispatchEvent(new browser.Event('compositionend', { bubbles: true }));
    await show(false);
    dispatchEscape(false);
    expect(requests).toEqual([]);
    expect(browser.document.activeElement).toBe(input);
    await show(true);
    dispatchEscape(false);
    expect(requests).toEqual([false]);
  }));

test('Dialog bridges ancestor material scope onto the portal on mount and during close', () =>
  withBrowser(async ({ browser, container, render }) => {
    const nativeGetComputedStyle = browser.getComputedStyle.bind(browser);
    browser.getComputedStyle = (target) => {
      return new Proxy(nativeGetComputedStyle(target), {
        get(style, prop) {
          if (prop === 'getPropertyValue') {
            return (name: string) =>
              name === '--neoverse-scope-material'
                ? (target
                    .closest('[data-neoverse-material]')
                    ?.getAttribute('data-neoverse-material') ?? '')
                : style.getPropertyValue(name);
          }
          const value = Reflect.get(style, prop);
          return typeof value === 'function' ? value.bind(style) : value;
        },
      });
    };
    container.dataset.neoverseMaterial = 'frosted';
    const requests: boolean[] = [];
    await render(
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

    await render(
      <UiDialog open={false} title="Scoped dialog" onOpenChange={() => undefined}>
        Body
      </UiDialog>,
    );
    expect(portal?.getAttribute('data-neoverse-material')).toBe('frosted');
  }));
