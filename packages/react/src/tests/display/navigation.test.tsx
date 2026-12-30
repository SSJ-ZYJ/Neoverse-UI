import { expect, test } from 'bun:test';
import { DOMRect, type HTMLElement as HappyHTMLElement } from 'happy-dom';
import { act, type ComponentPropsWithoutRef } from 'react';
import { renderToString } from 'react-dom/server';
import { UiControlSurface } from '../../components/surfaces/control-surface';
import {
  UiDock,
  UiNavigationItem,
  UiSegmentedControl,
  UiSidebar,
  UiTabs,
  useDockSelection,
} from '../../index';
import { immediateFrames, withBrowser } from '../browser.test-support';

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

test('sidebar names its toggle and supports opting out of the selection indicator', () => {
  const html = renderToString(
    <UiSidebar ariaLabel="Workspace" footer="Account">
      <a href="/overview">Home</a>
    </UiSidebar>,
  );
  expect(html).toContain('<aside class="ui-sidebar" aria-label="Workspace">');
  expect(html).toContain('aria-expanded="true"');
  expect(html).toContain('aria-label="Collapse sidebar"');
  expect(html).toContain('ui-navigation-selection');
  expect(html).toContain('Account');
  const plain = renderToString(
    <UiSidebar ariaLabel="Workspace" navigationIndicator={false}>
      Home
    </UiSidebar>,
  );
  expect(plain).not.toContain('class="ui-navigation-selection"');
});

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

test('a compact capsule Dock renders native navigation and trailing controls on the server', () => {
  const html = renderToString(
    <UiDock
      aria-label="Site navigation"
      compact
      shape="pill"
      navigationIndicator={false}
      trailing={<button type="button">Theme</button>}
    >
      <UiNavigationItem href="/overview" label="Overview" compact active />
    </UiDock>,
  );
  expect(html).toStartWith('<nav aria-label="Site navigation"');
  expect(html).toContain('data-shape="pill"');
  expect(html).toContain('ui-dock--compact');
  expect(html).toContain('href="/overview"');
  expect(html).toContain('ui-navigation-item__label sr-only');
  expect(html).toContain('aria-current="page"');
  expect(html).toContain('>Overview</span>');
  expect(html.indexOf('href="/overview"')).toBeLessThan(html.indexOf('>Theme</button>'));
  expect(html).not.toContain('ui-control-surface__indicator');
});

function mockRect(element: object, left: number, width = 20) {
  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => new DOMRect(left, 30, width, 2),
  });
}

// happy-dom delivers MutationObserver records on the microtask queue; two turns
// drain the observer callback and the React update it schedules.
const flushObserver = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

test('readers can enter unselected tabs and revisit the current panel after hydration', async () => {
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
  await withBrowser(async ({ browser, container, hydrate, render }) => {
    container.innerHTML = renderToString(tabs(null));
    const tab = container.querySelector('[role="tab"]:not(:disabled)');
    if (!(tab instanceof browser.HTMLButtonElement)) throw new Error('Missing section tab');
    expect(tab.tabIndex).toBe(0);
    expect(tab.getAttribute('aria-selected')).toBe('false');
    expect(container.querySelector('[role="tabpanel"]')).toBeNull();
    await hydrate(tabs(null));
    await act(() => tab.click());
    await render(tabs('published'));
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toBe('published');
    await act(async () => tab.click());
    expect(changes).toEqual(['published']);
    expect(repeats).toEqual(['published']);
  }, immediateFrames);
});

test('icon and keyboard selections identify the local radio once after reordering', async () => {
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

  await withBrowser(async ({ browser, container, hydrate, render }) => {
    container.innerHTML = renderToString(groups(options));
    await hydrate(groups(options));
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
    await render(groups([...options].reverse()));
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
  }, immediateFrames);
});

test('Dock foreground is addressable before and after hydration without fading the plate', async () => {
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
  await withBrowser(async ({ container, hydrate }) => {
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
    await hydrate(dock);
    expect(foreground()).toEqual(expected);
    expect(container.querySelector('nav')?.getAttribute('data-ui-radius')).toBe('none');
    expect(container.querySelector('[role="radiogroup"]')?.getAttribute('data-ui-radius')).toBe(
      'pill',
    );
  }, immediateFrames);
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
  await withBrowser(async ({ container, hydrate, render }) => {
    container.innerHTML = renderToString(<Links label="Docs" />);
    await hydrate(<Links label="Docs" />);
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
    await render(<Links label="Documentation" />);
    expect(frames).toEqual([[{ width: '40px' }, { width: '130px' }]]);
    const label = item.querySelector('[data-neoverse-size-motion-label]');
    if (!label) throw new Error('Missing Dock link label');
    expect(label.getAnimations().some((animation) => animation.playState === 'running')).toBe(true);
    await render(<Links label="Menu" stacked />);
    expect(label.getAnimations().some((animation) => animation.playState === 'running')).toBe(
      false,
    );
    expect(frames).toHaveLength(1);
  }, immediateFrames);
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
  const older = Promise.withResolvers<void>();
  const latest = Promise.withResolvers<void>();
  const links = <Navigation push={(id) => (id === 'docs' ? older : latest).promise} />;
  await withBrowser(async ({ container, hydrate }) => {
    container.innerHTML = renderToString(links);
    await hydrate(links);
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
  }, immediateFrames);
});

function queryFixture(container: HappyHTMLElement) {
  const group = container.querySelector('.ui-control-surface__group--primary');
  const indicator = container.querySelector(
    '.ui-control-surface__indicator',
  ) as HappyHTMLElement | null;
  const [firstMarker, secondMarker] = container.querySelectorAll('.ui-navigation-item__indicator');
  const [firstItem, secondItem] = container.querySelectorAll('.ui-navigation-item');
  if (!group || !indicator || !firstMarker || !secondMarker || !firstItem || !secondItem) {
    throw new Error('Indicator fixture elements are missing');
  }
  mockRect(group, 0);
  mockRect(firstMarker, 10);
  mockRect(secondMarker, 60);
  return { indicator, secondMarker, firstItem, secondItem };
}

for (const reduced of [false, true]) {
  const mode = reduced ? 'without motion' : 'after each flight';
  test(`shared indicator commits its destination ${mode}`, () =>
    withBrowser(async ({ browser, container, hydrate }) => {
      container.innerHTML = renderToString(fixture);
      await hydrate(fixture);
      const { indicator, firstItem, secondItem, secondMarker } = queryFixture(container);
      if (reduced) indicator.style.transitionDuration = '0s';

      // Hydration saw zero-sized layout; remeasure the first marker before moving.
      await act(async () => {
        firstItem.setAttribute('aria-current', 'page');
        await flushObserver();
      });
      expect(indicator.style.left).toBe('20px');
      expect(indicator.style.width).toBe('20px');
      expect(indicator.style.visibility).toBe('inherit');

      const move = async (forward: boolean, offset: number, left: number, width = 20) => {
        const start = indicator.style.left;
        await act(async () => {
          firstItem.classList.toggle('ui-navigation-item--active', !forward);
          secondItem.classList.toggle('ui-navigation-item--active', forward);
          await flushObserver();
        });
        if (!reduced) {
          expect(indicator.style.transform).toBe(`translate(${offset}px, 0px)`);
          expect(indicator.style.left).toBe(start);
          expect(indicator.style.width).toBe(`${width}px`);
          const end = new browser.Event('transitionend', { bubbles: true });
          Object.defineProperty(end, 'propertyName', { value: 'transform' });
          await act(() => {
            indicator.dispatchEvent(end);
          });
        }
        expect(indicator.style.left).toBe(`${left}px`);
        expect(indicator.style.width).toBe(`${width}px`);
        expect(indicator.style.transform).toBe('');
      };

      await move(true, 50, 70);
      if (reduced) return;
      await move(false, -50, 20);
      // A narrower destination changes the centre offset before the flight starts.
      mockRect(secondMarker, 60, 12);
      await move(true, 46, 66, 12);
    }, immediateFrames));
}
