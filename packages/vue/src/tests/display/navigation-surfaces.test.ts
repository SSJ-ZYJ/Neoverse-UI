import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h, nextTick, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { useDockSelection } from '../../components/navigation/dock-selection';
import UiBreadcrumb from '../../components/navigation/UiBreadcrumb.vue';
import UiDock from '../../components/navigation/UiDock.vue';
import UiNavigationItem from '../../components/navigation/UiNavigationItem.vue';
import UiSegmentedControl from '../../components/navigation/UiSegmentedControl.vue';
import UiControlSurface from '../../components/surfaces/UiControlSurface.vue';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

function mountIndicatorSurface(secondWidth = 20) {
  const surface = mount(UiControlSurface, {
    props: { navigationIndicator: true },
    slots: {
      default:
        '<a class="ui-navigation-item ui-navigation-item--active" href="#first"><span class="ui-navigation-item__indicator"></span>First</a>' +
        '<a class="ui-navigation-item" href="#second"><span class="ui-navigation-item__indicator"></span>Second</a>',
    },
  });
  const group = surface.get('.ui-control-surface__group--primary').element;
  const indicator = surface.get<HTMLElement>('.ui-control-surface__indicator');
  const first = surface.get('a[href="#first"]');
  const second = surface.get('a[href="#second"]');
  const position = (element: Element, x: number, width = 20) =>
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(x, 30, width, 2));
  position(group, 0);
  position(first.get('span').element, 10);
  position(second.get('span').element, 60, secondWidth);
  // The initial mount sees zero geometry. Notify the observer after installing the rects.
  first.element.setAttribute('aria-current', 'page');
  const selectSecond = (active: boolean) => {
    first.element.classList.toggle('ui-navigation-item--active', !active);
    second.element.classList.toggle('ui-navigation-item--active', active);
    return nextTick();
  };
  return { indicator, style: indicator.element.style, selectSecond };
}

describe('UiNavigationItem', () => {
  it('exposes current-page semantics and keeps compact labels accessible', () => {
    const wrapper = mount(UiNavigationItem, {
      props: { href: '/projects', label: 'Projects', active: true, compact: true, wrapLabel: true },
    });
    const action = wrapper.get('a');

    expect(action.attributes('href')).toBe('/projects');
    expect(action.attributes('aria-current')).toBe('page');
    expect(action.get('.sr-only').text()).toBe('Projects');
    expect(action.get('.ui-navigation-item__indicator').attributes('aria-hidden')).toBe('true');
    expect(action.attributes('data-surface')).toBe('none');
  });

  it('accepts label and decoration slots on a standalone Glass surface', () => {
    const wrapper = mount(UiNavigationItem, {
      props: { label: 'Colors', wrapLabel: true, surface: 'glass-subtle' },
      slots: {
        suffix: '<span class="catalogue-suffix" aria-hidden="true">色彩</span>',
        decoration: '<span class="catalogue-decoration" />',
      },
    });
    const label = wrapper.get('.ui-navigation-item__label');

    expect(label.text()).toBe('Colors色彩');
    expect(wrapper.find('.catalogue-decoration').exists()).toBe(true);
    expect(wrapper.classes()).toContain('material-glass-subtle');
  });
});

describe('UiBreadcrumb', () => {
  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    { label: 'Docs', href: '/docs' },
    { label: 'Navigation' },
  ] as const;

  it('renders native breadcrumb semantics and marks only the resolved current item', () => {
    const wrapper = mount(UiBreadcrumb, {
      props: { items: breadcrumbItems, ariaLabel: 'Documentation breadcrumb' },
    });

    const nav = wrapper.get('nav');
    expect(nav.attributes('aria-label')).toBe('Documentation breadcrumb');
    expect(wrapper.findAll('ol > li')).toHaveLength(3);
    expect(wrapper.findAll('.ui-breadcrumb__separator[aria-hidden="true"]')).toHaveLength(2);
    expect(wrapper.findAll('a').map((node) => node.attributes('href'))).toEqual(['/', '/docs']);
    expect(wrapper.get('[aria-current="page"]').text()).toBe('Navigation');
  });

  it('uses an explicit current item instead of creating a second current destination', () => {
    const wrapper = mount(UiBreadcrumb, {
      props: {
        items: [
          { label: 'Home', href: '/' },
          { label: 'Docs', current: true },
          { label: 'Navigation', href: '/docs/navigation' },
        ],
      },
    });

    const current = wrapper.findAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.text()).toBe('Docs');
    expect(wrapper.get('a[href="/docs/navigation"]').text()).toBe('Navigation');
  });

  it('exposes scoped item and separator slots for router-aware consumers', () => {
    const wrapper = mount(UiBreadcrumb, {
      props: { items: breadcrumbItems },
      slots: {
        item: ({ item, current }: { item: { label: string }; current: boolean }) =>
          h('span', { 'data-current': String(current) }, item.label),
        separator: ({ index }: { index: number }) => h('span', { 'data-separator': index }, '/'),
      },
    });

    expect(wrapper.findAll('[data-current]')).toHaveLength(3);
    expect(wrapper.get('[data-current="true"]').text()).toBe('Navigation');
    expect(wrapper.findAll('[data-separator]')).toHaveLength(2);
  });
});

describe('UiControlSurface', () => {
  it('forwards container semantics and adds separation only for trailing controls', () => {
    const grouped = mount(UiControlSurface, {
      attrs: { 'aria-label': 'Primary navigation' },
      props: { as: 'nav' },
      slots: { default: '<a href="/">Home</a>', trailing: '<button>English</button>' },
    });

    expect(grouped.element.tagName).toBe('NAV');
    expect(grouped.attributes('aria-label')).toBe('Primary navigation');
    expect(grouped.attributes('data-surface')).toBe('auto');
    expect(grouped.find('.ui-control-surface__divider').exists()).toBe(true);

    expect(grouped.attributes('data-neoverse-surface-hover')).toBeUndefined();
    expect(grouped.attributes('data-neoverse-glass-edge-pass')).toBeUndefined();
    expect(grouped.find('.ui-control-surface__indicator').exists()).toBe(false);

    const solid = mount(UiControlSurface, { props: { surface: 'elevated' } });
    expect(solid.find('.ui-control-surface__divider').exists()).toBe(false);
    expect(solid.classes()).toContain('ui-surface-elevated');
    expect(solid.classes()).not.toContain('material-glass-subtle');
  });

  it('maps stable hover and local edge policies to internal material attributes', () => {
    const surface = mount(UiControlSurface, {
      props: { surface: 'glass-elevated', hoverMode: 'static', edgeMode: 'local' },
    });

    expect(surface.attributes('data-neoverse-surface-hover')).toBe('static');
    expect(surface.attributes('data-neoverse-glass-edge-pass')).toBe('css');
  });

  it('hides the shared navigation indicator without an active item', () => {
    const surface = mount(UiControlSurface, {
      props: { navigationIndicator: true },
      slots: { default: '<a href="/">Home</a>' },
    });

    expect(surface.classes()).toContain('ui-control-surface--shared-indicator');
    const indicator = surface.get<HTMLElement>('.ui-control-surface__indicator');
    expect(indicator.element.style.visibility).toBe('hidden');
    expect(indicator.element.style.left).toBe('');
  });

  it.each([
    { width: 20, distance: 50, destination: 70 },
    { width: 12, distance: 46, destination: 66 },
  ])(
    'flies at the destination width of $width and commits on transition end',
    async ({ width, distance, destination }) => {
      const { indicator, style, selectSecond } = mountIndicatorSurface(width);
      await nextTick();
      expect(style.visibility).toBe('inherit');
      expect(style.width).toBe('20px');
      await selectSecond(true);
      expect(style.left).toBe('20px');
      expect(style.width).toBe(`${width}px`);
      expect(style.transform).toBe(`translate(${distance}px, 0px)`);
      await indicator.trigger('transitionend', { propertyName: 'transform' });
      expect(style.left).toBe(`${destination}px`);
      expect(style.width).toBe(`${width}px`);
      expect(style.transform).toBe('');

      await selectSecond(false);
      expect(style.transform).toBe(`translate(-${distance}px, 0px)`);
      await indicator.trigger('transitionend', { propertyName: 'transform' });
      expect(style.left).toBe('20px');
      expect(style.transform).toBe('');
    },
  );

  it('commits the shared indicator without a flight when motion is reduced', async () => {
    const { indicator, style, selectSecond } = mountIndicatorSurface();
    const computed = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation(((element: Element) => {
      const style = computed(element);
      if (element !== indicator.element) return style;
      return { zoom: style.zoom, transitionDuration: '0s' } as CSSStyleDeclaration;
    }) as typeof window.getComputedStyle);

    await nextTick();
    await selectSecond(true);
    expect(style.left).toBe('70px');
    expect(style.transform).toBe('');
  });
});

describe('UiDock', () => {
  it('keeps foreground markers separate from the selection plate across hydration', async () => {
    const app = createSSRApp({
      render: () =>
        h(
          UiDock,
          { radius: 'none', shape: 'pill' },
          {
            default: () => h(UiNavigationItem, { href: '/docs', label: 'Docs', active: true }),
            trailing: () =>
              h(UiSegmentedControl, {
                ariaLabel: 'Language',
                radius: 'pill',
                shape: 'rounded',
                options: [{ value: 'en', label: 'EN' }],
              }),
          },
        ),
    });
    const host = document.createElement('div');
    host.innerHTML = await renderToString(app);
    expect(host.querySelector('nav')?.getAttribute('data-shape')).toBe('rounded');
    expect(host.querySelector('[role="radiogroup"]')?.getAttribute('data-shape')).toBe('pill');
    expect(host.querySelector('[radius]')).toBeNull();
    const foreground = () =>
      Array.from(host.querySelectorAll('[data-neoverse-content-reveal]'), (node) => [
        node.textContent,
        node.querySelector('.ui-dock__selection') !== null,
      ]);
    const expected = [
      ['Docs', false],
      ['', false],
      ['EN', false],
    ];
    expect(foreground()).toEqual(expected);
    app.mount(host);
    try {
      await nextTick();
      expect(foreground()).toEqual(expected);
      expect(host.querySelector('nav')?.getAttribute('data-ui-radius')).toBe('none');
      expect(host.querySelector('[role="radiogroup"]')?.getAttribute('data-ui-radius')).toBe(
        'pill',
      );
    } finally {
      app.unmount();
    }
  });

  it('keeps the newest selection when older navigations fail or finish out of order', async () => {
    const active = ref('home');
    const { selected, pending, navigate } = useDockSelection(active);
    const first = Promise.withResolvers<void>();
    const second = Promise.withResolvers<void>();
    const latest = Promise.withResolvers<string>();
    const older = navigate('docs', () => first.promise);
    const duplicate = navigate('posts', () => second.promise);
    const current = navigate('posts', () => latest.promise);

    first.reject(new Error('Canceled'));
    await expect(older).rejects.toThrow('Canceled');
    expect(selected.value).toBe('posts');
    second.resolve();
    await duplicate;
    active.value = 'docs';
    expect(selected.value).toBe('posts');
    expect(pending.value).toBe('posts');

    latest.resolve('redirected');
    await expect(current).resolves.toBe('redirected');
    expect(pending.value).toBeUndefined();
    expect(selected.value).toBe('docs');
  });

  it('falls back to the committed route when the latest request is rejected', async () => {
    const { selected, navigate } = useDockSelection<string>('home');
    const older = Promise.withResolvers<void>();
    const first = navigate('docs', () => older.promise);
    const failed = navigate('posts', () => {
      throw new Error('Denied');
    });
    await expect(failed).rejects.toThrow('Denied');
    expect(selected.value).toBe('home');
    older.resolve();
    await first;
    expect(selected.value).toBe('home');
  });

  it('retargets the inline Dock width when a translated link becomes compact', async () => {
    const label = ref('Docs');
    const wrapper = mount(
      () => {
        const compact = label.value === 'Menu';
        return h(UiDock, { widthMotionKey: label.value, compact }, () =>
          h(UiNavigationItem, { href: '/docs', label: label.value, compact }),
        );
      },
      { attachTo: document.body },
    );
    try {
      const item = wrapper.get('a').element;
      const cancel = vi.fn();
      const animate = vi.fn(() => ({ finished: new Promise<void>(() => undefined), cancel }));
      Object.defineProperties(item, {
        animate: { value: animate },
        getClientRects: { value: () => [new DOMRect()] },
      });
      const original = window.getComputedStyle.bind(window);
      vi.spyOn(window, 'getComputedStyle').mockImplementation((node, pseudo) => {
        if (node !== item) return original(node, pseudo);
        return {
          width:
            item.textContent === 'Docs' ? '65px' : item.textContent === 'Menu' ? '36px' : '142px',
          getPropertyValue: (name: string) => (name.endsWith('duration') ? '420ms' : ''),
        } as CSSStyleDeclaration;
      });
      label.value = 'Documentation';
      await nextTick();
      expect(animate).toHaveBeenCalledWith(
        [{ width: '65px' }, { width: '142px' }],
        expect.anything(),
      );
      label.value = 'Menu';
      await nextTick();
      expect(cancel).toHaveBeenCalledOnce();
      expect(animate).toHaveBeenLastCalledWith(
        [{ width: '142px' }, { width: '36px' }],
        expect.anything(),
      );
      expect(item.style.overflow).toBe('');
    } finally {
      wrapper.unmount();
    }
  });

  it('switches to stacked labels without replacing the current link', async () => {
    const posts = { href: '/posts', label: 'Posts', active: true };
    const wrapper = mount(UiDock, {
      attrs: { 'aria-label': 'Primary navigation' },
      slots: { default: () => h(UiNavigationItem, posts, { icon: () => h('svg') }) },
    });
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Primary navigation');
    expect(wrapper.attributes('data-shape')).toBe('rounded');
    const link = wrapper.get('a').element;
    expect(wrapper.classes()).not.toContain('ui-dock--stacked');
    await wrapper.setProps({ layout: 'stacked', shape: 'pill' });
    expect(wrapper.attributes('data-shape')).toBe('pill');
    expect(wrapper.classes()).toContain('ui-dock--stacked');
    expect(wrapper.attributes('layout')).toBeUndefined();
    expect(wrapper.get('a[aria-current="page"]').element).toBe(link);
    expect(wrapper.find('a svg').exists()).toBe(true);
    expect(wrapper.get('a').text()).toBe('Posts');
    await wrapper.setProps({ layout: 'inline' });
    expect(wrapper.classes()).not.toContain('ui-dock--stacked');
    wrapper.unmount();
  });

  it('renders native capsule navigation and trailing controls on the server', async () => {
    const link = { href: '/overview', label: 'Overview', compact: true, active: true };
    const html = await renderToString(
      h(
        UiDock,
        { 'aria-label': 'Site navigation', navigationIndicator: false, shape: 'pill' },
        {
          default: () => h(UiNavigationItem, link),
          trailing: () => h('button', { type: 'button' }, 'Theme'),
        },
      ),
    );
    expect(html).toMatch(/^<nav\b/);
    expect(html).toContain('aria-label="Site navigation"');
    expect(html).toContain('data-shape="pill"');
    expect(html).toContain('href="/overview"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('Overview');
    expect(html.indexOf('href="/overview"')).toBeLessThan(html.indexOf('>Theme</button>'));
    expect(html).not.toContain('ui-control-surface__indicator');
  });
});
