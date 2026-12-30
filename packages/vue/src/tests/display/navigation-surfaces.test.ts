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
  const group = surface.get<HTMLElement>('.ui-control-surface__group--primary');
  const indicator = surface.get<HTMLElement>('.ui-control-surface__indicator');
  const markers = surface.findAll<HTMLElement>('.ui-navigation-item__indicator');
  const items = surface.findAll<HTMLElement>('.ui-navigation-item');
  const [firstMarker, secondMarker] = markers;
  const [firstItem, secondItem] = items;
  if (!firstMarker || !secondMarker || !firstItem || !secondItem) {
    throw new Error('Indicator fixture elements are missing');
  }
  const rect = (left: number, width = 20) => ({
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
  vi.spyOn(group.element, 'getBoundingClientRect').mockReturnValue(rect(0));
  vi.spyOn(firstMarker.element, 'getBoundingClientRect').mockReturnValue(rect(10));
  vi.spyOn(secondMarker.element, 'getBoundingClientRect').mockReturnValue(rect(60, secondWidth));
  return { indicator, firstItem, secondItem };
}

describe('UiNavigationItem', () => {
  it('exposes current-page semantics and keeps compact labels accessible', () => {
    const wrapper = mount(UiNavigationItem, {
      props: {
        href: '/projects',
        label: 'Projects',
        active: true,
        compact: true,
        wrapLabel: true,
      },
      slots: { icon: '<svg data-icon="projects" />' },
    });
    const action = wrapper.get('a');

    expect(action.attributes('href')).toBe('/projects');
    expect(action.attributes('aria-current')).toBe('page');
    expect(action.text()).toContain('Projects');
    expect(action.get('.ui-navigation-item__label').classes()).toContain('sr-only');
    expect(action.get('.ui-navigation-item__indicator').attributes('aria-hidden')).toBe('true');
    expect(action.attributes('data-surface')).toBe('none');
    expect(action.classes().some((className) => className.startsWith('material-glass-'))).toBe(
      false,
    );
  });

  it('renders a suffix inside the label and keeps the selection indicator', () => {
    const wrapper = mount(UiNavigationItem, {
      props: { label: 'Colors', wrapLabel: true },
      slots: {
        suffix: '<span class="catalogue-suffix" aria-hidden="true">色彩</span>',
        decoration: '<span class="catalogue-decoration" />',
      },
    });
    const label = wrapper.get('.ui-navigation-item__label');

    expect(label.get('.catalogue-suffix').text()).toBe('色彩');
    expect(label.text()).toBe('Colors色彩');
    expect(wrapper.find('.catalogue-decoration').exists()).toBe(true);
    expect(wrapper.find('.ui-navigation-item__indicator').exists()).toBe(true);
  });

  it('marks stretched compact items so grouped layouts can fill their track', () => {
    const wrapper = mount(UiNavigationItem, {
      props: { label: 'Projects', compact: true, stretch: true },
    });

    expect(wrapper.get('a').classes()).toEqual(
      expect.arrayContaining(['ui-navigation-item--compact', 'ui-navigation-item--stretch']),
    );
  });

  it('supports a start-edge indicator for vertical navigation', () => {
    const wrapper = mount(UiNavigationItem, {
      props: { label: 'Projects', active: true, indicatorPlacement: 'start' },
    });

    expect(wrapper.get('a').classes()).toEqual(
      expect.arrayContaining(['ui-navigation-item--active', 'ui-navigation-item--indicator-start']),
    );
  });

  it('can explicitly opt into a control Glass surface outside grouped navigation', () => {
    const wrapper = mount(UiNavigationItem, {
      props: { href: '/projects', label: 'Projects', surface: 'glass-subtle' },
    });
    const action = wrapper.get('a');

    expect(action.classes()).toContain('material-glass-subtle');
    expect(action.attributes('data-surface')).toBe('glass-subtle');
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
      props: {
        items: breadcrumbItems,
        ariaLabel: 'Documentation breadcrumb',
      },
    });

    const nav = wrapper.get('nav');
    expect(nav.attributes('aria-label')).toBe('Documentation breadcrumb');
    expect(wrapper.findAll('ol > li')).toHaveLength(3);
    expect(wrapper.findAll('.ui-breadcrumb__separator')).toHaveLength(2);
    expect(
      wrapper
        .findAll('.ui-breadcrumb__separator')
        .every((node) => node.attributes('aria-hidden') === 'true'),
    ).toBe(true);
    expect(wrapper.findAll('a').map((node) => node.attributes('href'))).toEqual(['/', '/docs']);

    const current = wrapper.get('[aria-current="page"]');
    expect(current.text()).toBe('Navigation');
    expect(current.classes()).toContain('ui-breadcrumb__current');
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
          h(
            'span',
            { 'data-custom-item': item.label, 'data-current': String(current) },
            item.label,
          ),
        separator: ({ index }: { index: number }) => h('span', { 'data-separator': index }, '/'),
      },
    });

    expect(wrapper.findAll('[data-custom-item]')).toHaveLength(3);
    expect(wrapper.find('[data-custom-item="Navigation"]').attributes('data-current')).toBe('true');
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

    const ungrouped = mount(UiControlSurface);
    expect(ungrouped.find('.ui-control-surface__divider').exists()).toBe(false);

    const solid = mount(UiControlSurface, { props: { surface: 'elevated' } });
    expect(solid.classes()).toContain('ui-surface-elevated');
    expect(solid.classes()).not.toContain('material-glass-subtle');
    expect(solid.attributes('data-surface')).toBe('elevated');
  });

  it('maps stable hover and local edge policies to internal material attributes', () => {
    const surface = mount(UiControlSurface, {
      props: {
        surface: 'glass-elevated',
        hoverMode: 'static',
        edgeMode: 'local',
      },
    });

    expect(surface.attributes('data-neoverse-surface-hover')).toBe('static');
    expect(surface.attributes('data-neoverse-glass-edge-pass')).toBe('css');

    const automatic = mount(UiControlSurface);
    expect(automatic.attributes('data-neoverse-surface-hover')).toBeUndefined();
    expect(automatic.attributes('data-neoverse-glass-edge-pass')).toBeUndefined();
  });

  it('exposes uniform whole-surface scaling without changing the default', () => {
    const defaultSurface = mount(UiControlSurface);
    const largeSurface = mount(UiControlSurface, { props: { scale: 'lg' } });

    expect(defaultSurface.classes()).toContain('ui-control-surface--scale-md');
    expect(largeSurface.classes()).toContain('ui-control-surface--scale-lg');
  });

  it('keeps the shared navigation indicator opt-in and hidden without an active item', () => {
    const plain = mount(UiControlSurface);
    expect(plain.find('.ui-control-surface__indicator').exists()).toBe(false);

    const surface = mount(UiControlSurface, {
      props: { navigationIndicator: true },
      slots: { default: '<a href="/">Home</a>' },
    });

    expect(surface.classes()).toContain('ui-control-surface--shared-indicator');
    const indicator = surface.get<HTMLElement>('.ui-control-surface__indicator');
    expect(indicator.element.style.visibility).toBe('hidden');
    expect(indicator.element.style.left).toBe('');
  });

  it('flies the shared indicator on transform and commits the settled geometry', async () => {
    const { indicator, firstItem, secondItem } = mountIndicatorSurface();

    // Mount measured happy-dom's zero-sized layout; an observed attribute
    // change lets the observer commit the real first geometry before flight.
    firstItem.element.setAttribute('aria-current', 'page');
    await nextTick();

    // The first selection commits geometry directly; later selections keep the
    // committed base and fly on transform so the flight never writes layout.
    expect(indicator.element.style.left).toBe('20px');
    expect(indicator.element.style.visibility).toBe('inherit');

    firstItem.element.classList.remove('ui-navigation-item--active');
    secondItem.element.classList.add('ui-navigation-item--active');
    // happy-dom delivers MutationObserver records on the microtask queue.
    await nextTick();

    expect(indicator.element.style.transform).toBe('translate(50px, 0px)');
    expect(indicator.element.style.left).toBe('20px');

    await indicator.trigger('transitionend', { propertyName: 'transform' });
    expect(indicator.element.style.left).toBe('70px');
    expect(indicator.element.style.width).toBe('20px');
    expect(indicator.element.style.transform).toBe('');

    secondItem.element.classList.remove('ui-navigation-item--active');
    firstItem.element.classList.add('ui-navigation-item--active');
    await nextTick();
    expect(indicator.element.style.transform).toBe('translate(-50px, 0px)');
    await indicator.trigger('transitionend', { propertyName: 'transform' });
    expect(indicator.element.style.left).toBe('20px');
    expect(indicator.element.style.transform).toBe('');
  });

  it('takes the destination size before translating the same bar', async () => {
    const { indicator, firstItem, secondItem } = mountIndicatorSurface(12);

    firstItem.element.setAttribute('aria-current', 'page');
    await nextTick();
    expect(indicator.element.style.width).toBe('20px');

    firstItem.element.classList.remove('ui-navigation-item--active');
    secondItem.element.classList.add('ui-navigation-item--active');
    await nextTick();

    expect(indicator.element.style.transform).toBe('translate(46px, 0px)');
    expect(indicator.element.style.width).toBe('12px');
    expect(indicator.element.style.left).toBe('20px');

    await indicator.trigger('transitionend', { propertyName: 'transform' });
    expect(indicator.element.style.left).toBe('66px');
    expect(indicator.element.style.width).toBe('12px');
    expect(indicator.element.style.transform).toBe('');
  });

  it('commits the shared indicator without a flight when motion is reduced', async () => {
    const { indicator, firstItem, secondItem } = mountIndicatorSurface();
    const computed = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation(((element: Element) => {
      const style = computed(element);
      if (element !== indicator.element) return style;
      return { zoom: style.zoom, transitionDuration: '0s' } as CSSStyleDeclaration;
    }) as typeof window.getComputedStyle);

    firstItem.element.setAttribute('aria-current', 'page');
    await nextTick();

    firstItem.element.classList.remove('ui-navigation-item--active');
    secondItem.element.classList.add('ui-navigation-item--active');
    await nextTick();

    expect(indicator.element.style.left).toBe('70px');
    expect(indicator.element.style.transform).toBe('');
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
      {
        setup: () => () =>
          h(
            UiDock,
            { widthMotionKey: label.value, compact: label.value === 'Menu' },
            {
              default: () =>
                h(UiNavigationItem, {
                  href: '/docs',
                  label: label.value,
                  compact: label.value === 'Menu',
                }),
            },
          ),
      },
      { attachTo: document.body },
    );
    try {
      const item = wrapper.get('a').element;
      const cancel = vi.fn();
      const animate = vi.fn(() => ({ finished: new Promise<void>(() => undefined), cancel }));
      Object.defineProperty(item, 'animate', { value: animate });
      vi.spyOn(item, 'getClientRects').mockReturnValue([new DOMRect()] as unknown as DOMRectList);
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
    const wrapper = mount(UiDock, {
      slots: {
        default: () =>
          h(
            UiNavigationItem,
            { href: '/posts', label: 'Posts', active: true },
            { icon: () => h('svg') },
          ),
      },
    });
    const link = wrapper.get('a').element;
    expect(wrapper.classes()).not.toContain('ui-dock--stacked');
    await wrapper.setProps({ layout: 'stacked' });
    expect(wrapper.classes()).toContain('ui-dock--stacked');
    expect(wrapper.attributes('layout')).toBeUndefined();
    expect(wrapper.get('a[aria-current="page"]').element).toBe(link);
    expect(wrapper.find('a svg').exists()).toBe(true);
    expect(wrapper.get('a').text()).toBe('Posts');
    await wrapper.setProps({ layout: 'inline' });
    expect(wrapper.classes()).not.toContain('ui-dock--stacked');
    wrapper.unmount();
  });

  it('owns reusable dock composition while keeping product content caller-owned', async () => {
    const wrapper = mount(UiDock, {
      attrs: { 'aria-label': 'Primary navigation' },
      props: { compact: true },
      slots: {
        default: '<a class="ui-navigation-item" href="/">Home</a>',
        trailing: '<button>English</button>',
      },
    });

    expect(wrapper.element.tagName).toBe('NAV');
    expect(wrapper.attributes('aria-label')).toBe('Primary navigation');
    expect(wrapper.attributes('data-surface')).toBe('auto');
    expect(wrapper.attributes('data-shape')).toBe('rounded');
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        'ui-dock',
        'ui-dock--compact',
        'ui-control-surface',
        'ui-control-surface--scale-lg',
        'material-role-panel',
      ]),
    );
    expect(wrapper.classes()).toContain('ui-control-surface--shared-indicator');
    expect(wrapper.find('.ui-control-surface__divider').exists()).toBe(true);

    await wrapper.setProps({ shape: 'pill' });
    expect(wrapper.attributes('data-shape')).toBe('pill');
  });

  it('renders native capsule navigation and trailing controls on the server', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            UiDock,
            {
              'aria-label': 'Site navigation',
              navigationIndicator: false,
              shape: 'pill',
            },
            {
              default: () =>
                h(UiNavigationItem, {
                  href: '/overview',
                  label: 'Overview',
                  compact: true,
                  active: true,
                }),
              trailing: () => h('button', { type: 'button' }, 'Theme'),
            },
          ),
      }),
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
