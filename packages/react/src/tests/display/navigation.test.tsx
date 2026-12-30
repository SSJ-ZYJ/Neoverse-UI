import { expect, test } from 'bun:test';
import { type HTMLElement as HappyHTMLElement, Window } from 'happy-dom';
import { act, type ComponentPropsWithoutRef } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { UiControlSurface } from '../../components/surfaces/control-surface';
import {
  UiButton,
  UiCard,
  UiDock,
  UiNavigationItem,
  UiSegmentedControl,
  UiTabs,
  useDockSelection,
} from '../../index';

const fixture = (
  <UiControlSurface navigationIndicator aria-label="Navigation">
    <a className="ui-navigation-item ui-navigation-item--active" href="#first">
      <span className="ui-navigation-item__indicator" />
      First
    </a>
    <a className="ui-navigation-item" href="#second">
      <span className="ui-navigation-item__indicator" />
      Second
    </a>
  </UiControlSurface>
);

function QuickActionsRegion(props: ComponentPropsWithoutRef<'section'>) {
  return <section {...props} />;
}

test('a custom Dock host retains named navigation and its trailing action', () => {
  const html = renderToString(
    <UiDock
      as={QuickActionsRegion}
      aria-label="Quick actions"
      trailing={<button type="button">Save</button>}
    >
      <a href="/overview">Overview</a>
    </UiDock>,
  );
  expect(html).toStartWith('<section aria-label="Quick actions"');
  expect(html).toContain('data-shape="rounded"');
  expect(html).not.toContain('ui-dock--stacked');
  expect(html).toContain('<a href="/overview">Overview</a>');
  expect(html).toContain('<button type="button">Save</button>');
});

test('a stacked Dock renders a named link with its icon and current location before hydration', () => {
  const html = renderToString(
    <UiDock layout="stacked" shape="pill" aria-label="Site navigation">
      <UiNavigationItem
        href="/posts"
        label="Posts"
        icon={<svg aria-hidden="true" />}
        active
        aria-current="location"
      />
    </UiDock>,
  );
  expect(html).toContain('ui-dock--stacked');
  expect(html).not.toContain(' layout=');
  expect(html).toContain('href="/posts"');
  expect(html).toContain('aria-current="location"');
  expect(html).toContain('<svg');
  expect(html).toContain('>Posts</span>');
  expect(html).not.toContain('sr-only');
});

test('a capsule Dock renders native navigation and trailing controls on the server', () => {
  const html = renderToString(
    <UiDock
      aria-label="Site navigation"
      shape="pill"
      navigationIndicator={false}
      trailing={<button type="button">Theme</button>}
    >
      <UiNavigationItem href="/overview" label="Overview" compact active />
    </UiDock>,
  );
  expect(html).toStartWith('<nav aria-label="Site navigation"');
  expect(html).toContain('data-shape="pill"');
  expect(html).toContain('href="/overview"');
  expect(html).toContain('aria-current="page"');
  expect(html).toContain('Overview');
  expect(html.indexOf('href="/overview"')).toBeLessThan(html.indexOf('>Theme</button>'));
  expect(html).not.toContain('ui-control-surface__indicator');
});

const indicatorRect = (left: number, width = 20) => ({
  bottom: 32,
  height: 2,
  left,
  right: left + width,
  top: 30,
  width,
  x: left,
  y: 30,
  toJSON: () => ({}),
});

const mockRect = (element: object, left: number, width = 20): void => {
  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => indicatorRect(left, width),
  });
};

// happy-dom delivers MutationObserver records on the microtask queue; two turns
// drain the observer callback and the React update it schedules.
const flushObserver = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

function installBrowser() {
  const browser = new Window();
  const globals: Record<string, unknown> = {
    window: browser,
    document: browser.document,
    Event: browser.Event,
    HTMLElement: browser.HTMLElement,
    Node: browser.Node,
    MutationObserver: browser.MutationObserver,
    ResizeObserver: browser.ResizeObserver,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    // A synchronous frame shim keeps ready/measure scheduling deterministic.
    requestAnimationFrame: (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    },
    cancelAnimationFrame: () => {
      // The synchronous frame shim never leaves a pending frame to cancel.
    },
    IS_REACT_ACT_ENVIRONMENT: true,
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

test('readers can enter unselected tabs and revisit the current panel after hydration', async () => {
  const { browser, container, restore } = installBrowser();
  let root: Root | undefined;
  const changes: string[] = [];
  const repeats: string[] = [];
  const tabs = (value: string | null) => (
    <UiTabs
      ariaLabel="Sections"
      options={[
        { value: 'draft', label: 'Draft', disabled: true },
        { value: 'published', label: 'Published' },
      ]}
      value={value}
      onValueChange={(next) => changes.push(next)}
      onReselect={(current) => repeats.push(current)}
    >
      {(current) => current}
    </UiTabs>
  );
  try {
    container.innerHTML = renderToString(tabs(null));
    const tab = container.querySelector('[role="tab"]:not(:disabled)');
    if (!(tab instanceof browser.HTMLButtonElement)) throw new Error('Missing section tab');
    expect(tab.tabIndex).toBe(0);
    expect(tab.getAttribute('aria-selected')).toBe('false');
    expect(container.querySelector('[role="tabpanel"]')).toBeNull();
    await act(async () => {
      root = hydrateRoot(container as unknown as Element, tabs(null));
    });
    await act(async () => tab.click());
    await act(async () => root?.render(tabs('published')));
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toBe('published');
    await act(async () => tab.click());
    expect(changes).toEqual(['published']);
    expect(repeats).toEqual(['published']);
  } finally {
    await restore(root);
  }
});

test('icon and keyboard selections identify the local radio once after reordering', async () => {
  const { browser, container, restore } = installBrowser();
  let root: Root | undefined;
  const options = [
    { value: 'a', label: 'Alpha', icon: <svg /> },
    { value: 'b', label: 'Beta', disabled: true },
    { value: 'c', label: 'Gamma', icon: <svg />, ariaLabel: 'Show Gamma' },
  ];
  const selections: [string, HTMLButtonElement][] = [];
  const values: string[] = [];
  const groups = (items: typeof options) => (
    <>
      <UiSegmentedControl options={options} variant="icon-label" />
      <UiSegmentedControl
        options={items}
        variant="icon-label"
        onOptionSelect={(value, button) => selections.push([value, button])}
        onValueChange={(value) => values.push(value)}
      />
    </>
  );

  try {
    container.innerHTML = renderToString(groups(options));
    await act(async () => {
      root = hydrateRoot(container as unknown as Element, groups(options));
    });
    const [other, group] = container.querySelectorAll('[role="radiogroup"]');
    const alpha = group?.querySelector('button[aria-label="Alpha"]');
    const gamma = group?.querySelector('button[aria-label="Show Gamma"]');
    const icon = gamma?.querySelector('svg');
    if (
      !(alpha instanceof browser.HTMLButtonElement) ||
      !(gamma instanceof browser.HTMLButtonElement) ||
      !icon
    ) {
      throw new Error('Missing named options');
    }
    expect(group?.querySelector('button:disabled')?.textContent).toBe('Beta');
    await act(async () => root?.render(groups([...options].reverse())));
    expect(group?.querySelector('button')).toBe(gamma);
    await act(async () => {
      icon.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
    await act(async () => {
      gamma.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
      gamma.dispatchEvent(
        new browser.KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }),
      );
    });
    expect(selections.map(([value]) => value)).toEqual(['c', 'a']);
    expect(selections[0]?.[1]).toBe(gamma as unknown as HTMLButtonElement);
    expect(selections[1]?.[1]).toBe(alpha as unknown as HTMLButtonElement);
    expect(values).toEqual(['c', 'a']);
    expect(other?.querySelector('[aria-checked="true"]')?.textContent).toBe('Alpha');
    expect(browser.document.activeElement).toBe(alpha);
  } finally {
    await restore(root);
  }
});

test('Dock foreground is addressable before and after hydration without fading the plate', async () => {
  const { container, restore } = installBrowser();
  let root: Root | undefined;
  const dock = (
    <UiDock
      radius="none"
      shape="pill"
      trailing={
        <UiSegmentedControl
          radius="pill"
          shape="rounded"
          options={[{ value: 'en', label: 'EN' }]}
          ariaLabel="Language"
        />
      }
    >
      <UiNavigationItem href="/docs" label="Docs" active />
    </UiDock>
  );
  try {
    container.innerHTML = renderToString(dock);
    expect(container.querySelector('nav')?.getAttribute('data-shape')).toBe('rounded');
    expect(container.querySelector('[role="radiogroup"]')?.getAttribute('data-shape')).toBe('pill');
    expect(container.querySelector('[radius]')).toBeNull();
    const foreground = () =>
      Array.from(container.querySelectorAll('[data-neoverse-content-reveal]'), (node) => [
        node.textContent,
        node.querySelector('.ui-dock__selection') !== null,
      ]);
    const expected = [
      ['Docs', false],
      ['', false],
      ['EN', false],
    ];
    expect(foreground()).toEqual(expected);
    await act(async () => {
      root = hydrateRoot(container as unknown as Element, dock);
    });
    expect(foreground()).toEqual(expected);
    expect(container.querySelector('nav')?.getAttribute('data-ui-radius')).toBe('none');
    expect(container.querySelector('[role="radiogroup"]')?.getAttribute('data-ui-radius')).toBe(
      'pill',
    );
  } finally {
    await restore(root);
  }
});

function Links({ label, stacked = false }: { label: string; stacked?: boolean }) {
  return (
    <UiDock
      widthMotionKey={label}
      layout={stacked ? 'stacked' : 'inline'}
      navigationIndicator={false}
    >
      <UiNavigationItem href="/docs" label={label} style={{ width: label.length * 10 }} />
    </UiDock>
  );
}

test('hydrated Dock links resize from the previous width until stacked', async () => {
  const { container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    container.innerHTML = renderToString(<Links label="Docs" />);
    await act(async () => {
      root = hydrateRoot(container as unknown as Element, <Links label="Docs" />);
    });
    const item = container.querySelector('a');
    if (!item) throw new Error('The Dock link was not rendered');
    item.style.setProperty('--neoverse-motion-spatial-duration', '420ms');
    const frames: Keyframe[][] = [];
    const finished = Promise.withResolvers<void>();
    Object.assign(item, {
      getClientRects: () => [item.getBoundingClientRect()],
      animate: (keyframes: Keyframe[]) => {
        frames.push(keyframes);
        return { finished: finished.promise, cancel: finished.resolve };
      },
    });
    await act(async () => root?.render(<Links label="Documentation" />));
    expect(frames).toEqual([[{ width: '40px' }, { width: '130px' }]]);
    const label = item.querySelector('[data-neoverse-size-motion-label]');
    if (!label) throw new Error('Missing Dock link label');
    expect(label.getAnimations().some((animation) => animation.playState === 'running')).toBe(true);
    await act(async () => root?.render(<Links label="Menu" stacked />));
    expect(label.getAnimations().some((animation) => animation.playState === 'running')).toBe(
      false,
    );
    expect(frames).toHaveLength(1);
  } finally {
    await restore(root);
  }
});

function Navigation({ push }: { push: (id: string) => Promise<void> }) {
  const { selected, navigate } = useDockSelection<string>('home');
  return (
    <UiDock navigationIndicator={false}>
      {['home', 'docs', 'posts'].map((id) => (
        <UiNavigationItem
          key={id}
          as="button"
          label={id}
          active={id === selected}
          aria-current={id === 'home' ? 'page' : false}
          onClick={() => {
            void navigate(id, () => push(id));
          }}
        />
      ))}
    </UiDock>
  );
}

test('an older cancellation cannot clear a newer Dock selection', async () => {
  const { container, restore } = installBrowser();
  let root: Root | undefined;
  const older = Promise.withResolvers<void>();
  const latest = Promise.withResolvers<void>();
  const links = <Navigation push={(id) => (id === 'docs' ? older : latest).promise} />;
  try {
    container.innerHTML = renderToString(links);
    await act(async () => {
      root = hydrateRoot(container as unknown as Element, links);
    });
    const buttons = container.querySelectorAll('button');
    const selected = () => container.querySelector('.ui-navigation-item--active')?.textContent;
    await act(async () => {
      buttons[1]?.click();
      buttons[2]?.click();
    });
    expect(selected()).toBe('posts');
    await act(async () => older.resolve());
    expect(selected()).toBe('posts');
    expect(container.querySelector('[aria-current="page"]')?.textContent).toBe('home');
    await act(async () => latest.resolve());
    expect(selected()).toBe('home');
  } finally {
    await restore(root);
  }
});

function queryFixture(container: HappyHTMLElement) {
  const group = container.querySelector('.ui-control-surface__group--primary');
  const indicator = container.querySelector(
    '.ui-control-surface__indicator',
  ) as HappyHTMLElement | null;
  const markers = container.querySelectorAll('.ui-navigation-item__indicator');
  const items = container.querySelectorAll('.ui-navigation-item');
  const firstMarker = markers[0];
  const secondMarker = markers[1];
  const firstItem = items[0];
  const secondItem = items[1];
  if (!group || !indicator || !firstMarker || !secondMarker || !firstItem || !secondItem) {
    throw new Error('Indicator fixture elements are missing');
  }
  return { group, indicator, firstMarker, secondMarker, firstItem, secondItem };
}

test('control surface renders the shared indicator hidden until an item is measured', () => {
  const html = renderToString(fixture);
  expect(html).toContain('ui-control-surface__indicator');
  expect(html).toContain('visibility:hidden');
  const plain = renderToString(<UiControlSurface aria-label="Navigation" />);
  expect(plain).not.toContain('ui-control-surface__indicator');
});

test('material scopes keep server-rendered controls intact through hydration', async () => {
  const { browser, container, restore } = installBrowser();
  let root: Root | undefined;
  let clicks = 0;
  const content = (
    <UiCard as="article">
      <UiControlSurface as="nav" aria-label="Tools">
        <UiButton onClick={() => clicks++}>Apply</UiButton>
      </UiControlSurface>
    </UiCard>
  );
  const errors: unknown[] = [];
  try {
    container.innerHTML = renderToString(content);
    const button = container.querySelector('button');
    const surfaces = [...container.querySelectorAll('[data-surface="auto"]')];
    expect(surfaces.map((surface) => surface.tagName)).toEqual(['ARTICLE', 'NAV', 'BUTTON']);
    browser.document.documentElement.dataset.neoverseMaterial = 'solid';
    await act(async () => {
      root = hydrateRoot(container as unknown as Element, content, {
        onRecoverableError: (error) => errors.push(error),
      });
    });
    expect(container.querySelector('button')).toBe(button);
    expect([...container.querySelectorAll('[data-surface="auto"]')]).toEqual(surfaces);
    await act(async () => button?.click());
    expect(clicks).toBe(1);
    expect(errors).toEqual([]);
  } finally {
    await restore(root);
  }
});

test('shared indicator flies on transform and commits the settled geometry', async () => {
  const { browser, container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    container.innerHTML = renderToString(fixture);
    await act(async () => {
      root = hydrateRoot(container as unknown as Element, fixture);
    });
    const { group, indicator, firstMarker, secondMarker, firstItem, secondItem } =
      queryFixture(container);
    mockRect(group, 0);
    mockRect(firstMarker, 10);
    mockRect(secondMarker, 60);

    // Hydration measured happy-dom's zero-sized layout; an observed attribute
    // change lets the observer commit the real first geometry before flight.
    await act(async () => {
      firstItem.setAttribute('aria-current', 'page');
      await flushObserver();
    });
    expect(indicator.style.left).toBe('20px');
    expect(indicator.style.visibility).toBe('inherit');

    await act(async () => {
      firstItem.classList.remove('ui-navigation-item--active');
      secondItem.classList.add('ui-navigation-item--active');
      await flushObserver();
    });
    expect(indicator.style.transform).toBe('translate(50px, 0px)');
    expect(indicator.style.left).toBe('20px');

    const end = new browser.Event('transitionend', { bubbles: true });
    Object.defineProperty(end, 'propertyName', { value: 'transform' });
    await act(async () => {
      indicator.dispatchEvent(end);
    });
    expect(indicator.style.left).toBe('70px');
    expect(indicator.style.width).toBe('20px');
    expect(indicator.style.transform).toBe('');

    await act(async () => {
      secondItem.classList.remove('ui-navigation-item--active');
      firstItem.classList.add('ui-navigation-item--active');
      await flushObserver();
    });
    expect(indicator.style.transform).toBe('translate(-50px, 0px)');
    await act(async () => {
      indicator.dispatchEvent(end);
    });
    expect(indicator.style.left).toBe('20px');
    expect(indicator.style.transform).toBe('');
  } finally {
    await restore(root);
  }
});

test('shared indicator takes the destination size before translating one bar', async () => {
  const { browser, container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    container.innerHTML = renderToString(fixture);
    await act(async () => {
      root = hydrateRoot(container as unknown as Element, fixture);
    });
    const { group, indicator, firstMarker, secondMarker, firstItem, secondItem } =
      queryFixture(container);
    mockRect(group, 0);
    mockRect(firstMarker, 10);
    mockRect(secondMarker, 60, 12);

    await act(async () => {
      firstItem.setAttribute('aria-current', 'page');
      await flushObserver();
    });
    expect(indicator.style.width).toBe('20px');

    await act(async () => {
      firstItem.classList.remove('ui-navigation-item--active');
      secondItem.classList.add('ui-navigation-item--active');
      await flushObserver();
    });
    expect(indicator.style.transform).toBe('translate(46px, 0px)');
    expect(indicator.style.width).toBe('12px');
    expect(indicator.style.left).toBe('20px');

    const end = new browser.Event('transitionend', { bubbles: true });
    Object.defineProperty(end, 'propertyName', { value: 'transform' });
    await act(async () => {
      indicator.dispatchEvent(end);
    });
    expect(indicator.style.left).toBe('66px');
    expect(indicator.style.width).toBe('12px');
    expect(indicator.style.transform).toBe('');
  } finally {
    await restore(root);
  }
});

test('shared indicator commits without a flight when motion is reduced', async () => {
  const { container, restore } = installBrowser();
  let root: Root | undefined;
  try {
    container.innerHTML = renderToString(fixture);
    await act(async () => {
      root = hydrateRoot(container as unknown as Element, fixture);
    });
    const { group, indicator, firstMarker, secondMarker, firstItem, secondItem } =
      queryFixture(container);
    mockRect(group, 0);
    mockRect(firstMarker, 10);
    mockRect(secondMarker, 60);
    indicator.style.transitionDuration = '0s';

    await act(async () => {
      firstItem.setAttribute('aria-current', 'page');
      await flushObserver();
    });
    await act(async () => {
      firstItem.classList.remove('ui-navigation-item--active');
      secondItem.classList.add('ui-navigation-item--active');
      await flushObserver();
    });
    expect(indicator.style.left).toBe('70px');
    expect(indicator.style.transform).toBe('');
  } finally {
    await restore(root);
  }
});
