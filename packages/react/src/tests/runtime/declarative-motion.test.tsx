import { expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { sharedElementAttrs, UiCollapse, UiReveal, UiStagger } from '../../index.js';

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

test('UiReveal and UiStagger keep content accessible in SSR markup without hiding', () => {
  const html = renderToStaticMarkup(
    <UiReveal as="section" variant="rise" fade={false}>
      <p {...sharedElementAttrs('hero')}>Visible in SSR</p>
      <UiStagger as="ul" trigger="visible" step={50}>
        <li>First</li>
        <li>Second</li>
      </UiStagger>
    </UiReveal>,
  );

  expect(html).toContain('Visible in SSR');
  expect(html).toContain('data-neoverse-page-morph="hero"');
  expect(html).not.toContain('data-neoverse-reveal="pending"');
  expect(html).not.toContain('opacity:0');
});

test('UiCollapse emits closed guards in SSR and toggles visibility at runtime', async () => {
  const closedMarkup = renderToStaticMarkup(
    <UiCollapse open={false}>
      <p>Collapsed copy</p>
    </UiCollapse>,
  );
  expect(closedMarkup).toContain('hidden=""');
  expect(closedMarkup).toContain('aria-hidden="true"');

  const { container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    await act(async () => {
      root = createRoot(container as unknown as Element);
      root.render(
        <UiCollapse open={false} animate={false} data-testid="collapse">
          <p>Expandable detail</p>
        </UiCollapse>,
      );
    });
    const el = container.querySelector('[data-testid="collapse"]') as HTMLElement | null;
    expect(el?.hidden).toBe(true);
    expect(el?.getAttribute('aria-hidden')).toBe('true');

    await act(async () => {
      root?.render(
        <UiCollapse open animate={false} data-testid="collapse">
          <p>Expandable detail</p>
        </UiCollapse>,
      );
    });
    expect(el?.hidden).toBe(false);
    expect(el?.getAttribute('aria-hidden')).toBeNull();
  } finally {
    await restore(root);
  }
});

test('UiReveal and UiStagger configure attributes on mount and reveal on focusin', async () => {
  const { browser, container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    await act(async () => {
      root = createRoot(container as unknown as Element);
      root.render(
        <UiReveal variant="pop" delay={30} data-testid="reveal">
          <UiStagger as="ul" variant="rise" step={40} data-testid="stagger">
            <li>One</li>
            <li>Two</li>
          </UiStagger>
        </UiReveal>,
      );
    });
    const reveal = container.querySelector('[data-testid="reveal"]') as HTMLElement | null;
    const items = container.querySelectorAll('[data-testid="stagger"] > li');
    expect(reveal?.getAttribute('data-neoverse-motion')).toBe('pop');
    expect(reveal?.getAttribute('data-neoverse-reveal')).toBe('pending');
    expect((items[0] as HTMLElement | undefined)?.getAttribute('data-neoverse-motion')).toBe(
      'rise',
    );
    expect(
      (items[1] as HTMLElement | undefined)?.style.getPropertyValue(
        '--neoverse-motion-enter-delay',
      ),
    ).toBe('40ms');

    await act(async () => {
      reveal?.dispatchEvent(new browser.Event('focusin', { bubbles: true }) as unknown as Event);
    });
    expect(reveal?.getAttribute('data-neoverse-reveal')).toBe('entering');
  } finally {
    await restore(root);
  }
});
