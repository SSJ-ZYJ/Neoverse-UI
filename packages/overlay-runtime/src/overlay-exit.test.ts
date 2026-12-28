import { expect, test } from 'bun:test';
import {
  getOverlayPhase,
  hideAnchoredOverlay,
  openOverlayWithMotion,
  stopOverlayTracking,
  waitForOverlayExit,
} from './index.js';

interface SurfaceDocument {
  panels: Set<HTMLElement>;
  document: Document;
}

function surfaceDocument(reduced = true): SurfaceDocument {
  const panels = new Set<HTMLElement>();
  return {
    panels,
    document: {
      defaultView: { matchMedia: () => ({ matches: reduced }) },
      querySelector: () => {
        for (const panel of panels) {
          if (
            panel.isConnected &&
            panel.matches(':popover-open') &&
            !panel.hasAttribute('data-neoverse-overlay-exit')
          ) {
            return panel;
          }
        }
        return null;
      },
    } as unknown as Document,
  };
}

function surface(host: SurfaceDocument) {
  let open = false;
  const attributes = new Set(['popover']);
  const animations: { transitionProperty: string; finished: Promise<void> }[] = [];
  const overlay = Object.assign(new EventTarget(), {
    ownerDocument: host.document,
    isConnected: true,
    classList: { contains: (name: string) => name === 'nv-presence' },
    hasAttribute: (name: string) => attributes.has(name),
    setAttribute: (name: string) => attributes.add(name),
    removeAttribute: (name: string) => attributes.delete(name),
    matches: () => open,
    showPopover() {
      open = true;
    },
    hidePopover() {
      overlay.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState: 'closed' }));
      open = false;
    },
    getAnimations: () => animations,
  });
  const panel = overlay as unknown as HTMLElement;
  host.panels.add(panel);
  function show() {
    openOverlayWithMotion(panel, null, () => panel.showPopover());
  }
  show();
  return {
    show,
    panel,
    hide: () => hideAnchoredOverlay({ overlay: panel, fallbackOpenClass: 'open' }),
    remove() {
      overlay.isConnected = false;
      stopOverlayTracking(panel);
    },
    transition(transitionProperty: string) {
      const { promise: finished, resolve: finish, reject: cancel } = Promise.withResolvers<void>();
      animations.push({ transitionProperty, finished });
      return { finished, finish, cancel };
    },
  };
}

test('a menu action waits for the last panel to stop painting in its own document', async () => {
  const host = surfaceDocument();
  const other = surfaceDocument();
  const parent = surface(host);
  const child = surface(host);
  const fade = child.transition('opacity');
  const display = child.transition('display');
  child.transition('color');
  const overlay = parent.transition('overlay');
  expect(getOverlayPhase(host.document)).toBe('open');
  const result = waitForOverlayExit(host.document);
  // Selection runs before the adapter commits its controlled close.
  await Promise.resolve();
  child.hide();
  parent.hide();
  expect(getOverlayPhase(host.document)).toBe('exiting');
  expect(await waitForOverlayExit(other.document)).toBe('closed');
  fade.finish();
  overlay.finish();
  await Promise.allSettled([fade.finished, overlay.finished]);
  expect(getOverlayPhase(host.document)).toBe('exiting');
  display.finish();
  expect(await result).toBe('closed');
  expect(getOverlayPhase(host.document)).toBe('closed');
});

test('a persistent preference panel never holds up the caller', async () => {
  const host = surfaceDocument();
  surface(host);
  expect(await waitForOverlayExit(host.document)).toBe('open');
});

test('reopening supersedes an exit without letting the old transition finish the new one', async () => {
  const host = surfaceDocument();
  const panel = surface(host);
  const first = panel.transition('display');
  panel.hide();
  const result = waitForOverlayExit(host.document);
  await Promise.resolve();
  panel.show();
  expect(await result).toBe('open');
  const second = panel.transition('display');
  panel.hide();
  const next = waitForOverlayExit(host.document);
  first.cancel();
  await Promise.allSettled([first.finished]);
  expect(getOverlayPhase(host.document)).toBe('exiting');
  second.finish();
  expect(await next).toBe('closed');
});

test('aborting one consumer leaves the panel and other consumers alone through unmount', async () => {
  const host = surfaceDocument();
  const panel = surface(host);
  const exit = panel.transition('display');
  const controller = new AbortController();
  const options = { signal: controller.signal };
  panel.hide();
  const interrupted = waitForOverlayExit(host.document, options);
  const remaining = waitForOverlayExit(host.document);
  controller.abort();
  expect(await interrupted).toBe('aborted');
  expect(await waitForOverlayExit(host.document, options)).toBe('aborted');
  expect(getOverlayPhase(host.document)).toBe('exiting');
  panel.remove();
  expect(await remaining).toBe('closed');
  exit.cancel();
});

test('a retained popover exits without letting an interrupted fade hide the reopened panel', async () => {
  const host = surfaceDocument(false);
  const menu = surface(host);
  const fade = menu.transition('opacity');
  menu.hide();
  expect(menu.panel.matches(':popover-open')).toBe(true);
  expect(menu.panel.inert).toBe(true);
  expect(getOverlayPhase(host.document)).toBe('exiting');
  const waiting = waitForOverlayExit(host.document);
  await Promise.resolve();
  menu.show();
  fade.finish();
  expect(await waiting).toBe('open');
  await fade.finished;
  expect(menu.panel.matches(':popover-open')).toBe(true);
  expect(menu.panel.inert).toBe(false);
  menu.hide();
  expect(await waitForOverlayExit(host.document)).toBe('closed');
  expect(menu.panel.matches(':popover-open')).toBe(false);
});

test('a canceled menu action need not wait for a controlled close', async () => {
  const host = surfaceDocument();
  surface(host);
  const controller = new AbortController();
  const waiting = waitForOverlayExit(host.document, { signal: controller.signal });
  controller.abort();
  expect(await waiting).toBe('aborted');
  expect(getOverlayPhase(host.document)).toBe('open');
});

test('a panel without an exit transition releases a waiter in the closing turn', async () => {
  const host = surfaceDocument();
  const panel = surface(host);
  panel.hide();
  expect(await waitForOverlayExit(host.document)).toBe('closed');
});
