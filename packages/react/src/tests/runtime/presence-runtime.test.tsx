import { expect, test } from 'bun:test';
import { presenceVanishClassName } from '@neoverse-ui/motion';
import { Window } from 'happy-dom';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { UiPresence } from '../../components/motion/presence.js';

function installBrowser() {
  const browser = new Window();
  const globals: Record<string, unknown> = {
    document: browser.document,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    HTMLElement: browser.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: true,
    Node: browser.Node,
    cancelAnimationFrame: () => undefined,
    requestAnimationFrame: (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    },
    window: browser,
  };
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const [name, value] of Object.entries(globals)) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  }
  const container = browser.document.createElement('div');
  browser.document.body.append(container);
  const restore = async (root: Root | undefined) => {
    if (root) await act(async () => root?.unmount());
    await browser.happyDOM.close();
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  };
  return { browser, container, restore };
}

function Fixture({ show }: { show: boolean }) {
  return (
    <UiPresence show={show} as="span" data-testid="presence" variant="pop" origin="top">
      <span data-testid="presence-child">Content</span>
    </UiPresence>
  );
}

function presence(container: { querySelector: (selector: string) => Element | null }) {
  return container.querySelector('[data-testid="presence"]');
}

function cssAnimation(animationName: string) {
  return Object.assign(new EventTarget(), { animationName, playState: 'running' });
}

function registerAnimations(node: Element, animations: () => EventTarget[]) {
  Object.defineProperty(node, 'getAnimations', {
    value: () => (node.classList.contains(presenceVanishClassName) ? animations() : []),
  });
}

test('UiPresence stays visible until its registered exit finishes', async () => {
  const { browser, container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    await act(async () => {
      root = createRoot(container as unknown as Element);
      root.render(<Fixture show />);
    });
    const mounted = presence(container);
    if (!mounted) throw new Error('The fixture must render the presence region');
    const exit = cssAnimation(presenceVanishClassName);
    const unrelated = cssAnimation('spinner');
    registerAnimations(mounted, () => [unrelated, exit]);

    await act(async () => root?.render(<Fixture show={false} />));
    const leaving = presence(container);
    expect(leaving).toBe(mounted);
    expect(leaving?.className).toContain('nv-vanish');
    expect(leaving?.hasAttribute('inert')).toBe(true);

    await act(async () => {
      const BrowserEvent = browser.Event as unknown as typeof Event;
      const descendantEnd = new BrowserEvent('animationend', { bubbles: true });
      Object.defineProperty(descendantEnd, 'animationName', { value: presenceVanishClassName });
      leaving?.firstElementChild?.dispatchEvent(descendantEnd);
      unrelated.dispatchEvent(new Event('finish'));
    });
    expect(presence(container)).toBe(leaving);

    await act(async () => {
      exit.dispatchEvent(new Event('finish'));
    });
    expect(presence(container)).toBeNull();
  } finally {
    await restore(root);
  }
});

test('a re-open during the exit cancels the departure without remounting', async () => {
  const { container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    await act(async () => {
      root = createRoot(container as unknown as Element);
      root.render(<Fixture show />);
    });
    const mounted = presence(container);
    if (!mounted) throw new Error('The fixture must render the presence region');
    const interrupted = Promise.withResolvers<void>();
    const firstExit = Object.assign(cssAnimation(presenceVanishClassName), {
      finished: interrupted.promise,
    });
    const secondExit = cssAnimation(presenceVanishClassName);
    let exit: EventTarget = firstExit;
    registerAnimations(mounted, () => [exit]);

    await act(async () => root?.render(<Fixture show={false} />));
    expect(presence(container)?.className).toContain('nv-vanish');

    await act(async () => root?.render(<Fixture show />));
    expect(presence(container)).toBe(mounted);
    expect(presence(container)?.className).not.toContain('nv-vanish');
    expect(mounted.hasAttribute('inert')).toBe(false);
    expect(presence(container)?.className).toContain('nv-appear');

    exit = secondExit;
    await act(async () => root?.render(<Fixture show={false} />));
    await act(async () => {
      firstExit.dispatchEvent(new Event('cancel'));
      interrupted.reject(new Error('Interrupted exit'));
    });
    expect(presence(container)).toBe(mounted);
    expect(mounted.hasAttribute('inert')).toBe(true);

    await act(async () => {
      secondExit.dispatchEvent(new Event('cancel'));
    });
    expect(presence(container)).toBeNull();
  } finally {
    await restore(root);
  }
});

test('a hidden document retires the inert branch even without an animation event', async () => {
  const { browser, container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    await act(async () => {
      root = createRoot(container as unknown as Element);
      root.render(<Fixture show />);
    });
    const mounted = presence(container);
    if (!mounted) throw new Error('The fixture must render the presence region');
    registerAnimations(mounted, () => [cssAnimation(presenceVanishClassName)]);

    await act(async () => root?.render(<Fixture show={false} />));
    expect(mounted.hasAttribute('inert')).toBe(true);
    await act(async () => {
      Object.defineProperty(browser.document, 'hidden', { value: true });
      browser.document.dispatchEvent(new browser.Event('visibilitychange'));
    });
    expect(presence(container)).toBeNull();
  } finally {
    await restore(root);
  }
});

test('an unrelated registered animation does not leave the hidden region mounted', async () => {
  const { container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    await act(async () => {
      root = createRoot(container as unknown as Element);
      root.render(<Fixture show />);
    });

    const mounted = presence(container);
    if (!mounted) throw new Error('The fixture must render the presence region');
    const unrelated = cssAnimation('spinner');
    registerAnimations(mounted, () => [unrelated]);

    await act(async () => root?.render(<Fixture show={false} />));
    expect(presence(container)).toBeNull();
  } finally {
    await restore(root);
  }
});

test('without motion CSS, UiPresence mounts on show and removes the region on hide', async () => {
  const { container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    await act(async () => {
      root = createRoot(container as unknown as Element);
      root.render(<Fixture show={false} />);
    });
    expect(presence(container)).toBeNull();

    await act(async () => root?.render(<Fixture show />));
    expect(presence(container)?.className).toContain('nv-appear');

    await act(async () => root?.render(<Fixture show={false} />));
    expect(presence(container)).toBeNull();
  } finally {
    await restore(root);
  }
});
