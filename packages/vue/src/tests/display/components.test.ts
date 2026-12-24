import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, Transition, vShow, withDirectives } from 'vue';
import UiAction from '../../components/actions/UiAction.vue';
import UiButton from '../../components/actions/UiButton.vue';
import UiIconButton from '../../components/actions/UiIconButton.vue';
import UiEmptyState from '../../components/display/UiEmptyState.vue';
import UiAppShell from '../../components/layout/UiAppShell.vue';
import { presence } from '../../components/motion/presence';
import UiPresence from '../../components/motion/UiPresence.vue';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('AppShell', () => {
  it('updates responsive placement without replacing the slotted regions', async () => {
    const wrapper = mount(UiAppShell, {
      props: { sidebarPlacement: { lg: 'stack' }, asidePlacement: 'side' },
      slots: {
        default: '<main>Content</main>',
        sidebar: '<nav>Navigation</nav>',
        aside: '<aside>Related</aside>',
      },
    });

    const sidebar = wrapper.get('.ui-app-shell__sidebar');
    const aside = wrapper.get('.ui-app-shell__aside');
    expect(sidebar.attributes('data-nv-shell-placement-lg')).toBe('stack');
    expect(sidebar.attributes('data-nv-shell-placement-xl')).toBe('stack');
    expect(aside.attributes('data-nv-shell-placement-lg')).toBe('side');

    await wrapper.setProps({ sidebarPlacement: { lg: 'stack', xl: 'auto' } });
    expect(wrapper.get('.ui-app-shell__sidebar').element).toBe(sidebar.element);
    expect(wrapper.get('.ui-app-shell__aside').element).toBe(aside.element);
    expect(sidebar.attributes('data-nv-shell-placement-xl')).toBeUndefined();
    expect(wrapper.get('main').text()).toBe('Content');
    wrapper.unmount();
  });
});

function cssAnimation(animationName: string) {
  return Object.assign(new EventTarget(), { animationName, playState: 'running' });
}

function registerAnimations(node: Element, animations: () => EventTarget[]) {
  Object.defineProperty(node, 'getAnimations', {
    value: () => (node.classList.contains('nv-vanish') ? animations() : []),
  });
}

describe('Presence', () => {
  it('maps variants and origins onto the shared Motion attributes', () => {
    expect(presence('pop', 'top')).toMatchObject({
      'data-neoverse-motion': 'pop',
      'data-neoverse-motion-origin': 'top',
    });
    expect(presence('fade')).not.toHaveProperty('data-neoverse-motion-origin');
  });

  it('retires the outgoing component before its transition finishes', async () => {
    const wrapper = mount(
      defineComponent({
        props: { empty: Boolean },
        render() {
          return h(Transition, { name: 'nv' }, () =>
            this.empty
              ? h(UiEmptyState, {
                  ...presence('fade', undefined, { contentReveal: true }),
                  title: 'No projects',
                })
              : h('button', presence('fade'), 'Open'),
          );
        },
      }),
      { props: { empty: true }, global: { stubs: { transition: false } } },
    );
    try {
      const outgoing = wrapper.get('section');
      expect(outgoing.attributes('data-neoverse-motion-content')).toBe('');
      expect(outgoing.get('[data-neoverse-content-reveal]').text()).toBe('No projects');
      await wrapper.setProps({ empty: false });
      expect(outgoing.attributes('inert')).toBe('');
      expect(wrapper.get('button').attributes('inert')).toBeUndefined();
    } finally {
      wrapper.unmount();
    }
  });

  it('restores a v-show branch on reversal but keeps consumer-owned inert', async () => {
    const wrapper = mount(
      defineComponent({
        props: { show: Boolean, locked: Boolean },
        render() {
          return h(Transition, { name: 'nv', persisted: true }, () =>
            withDirectives(h('button', { ...presence('fade'), inert: this.locked }), [
              [vShow, this.show],
            ]),
          );
        },
      }),
      { props: { show: true }, global: { stubs: { transition: false } } },
    );
    try {
      const button = wrapper.get('button');
      await wrapper.setProps({ show: false });
      expect(button.attributes('inert')).toBe('');
      await wrapper.setProps({ show: true });
      expect(button.attributes('inert')).toBeUndefined();
      await wrapper.setProps({ show: false, locked: true });
      await wrapper.setProps({ show: true });
      expect(button.attributes('inert')).toBe('');
    } finally {
      wrapper.unmount();
    }
  });

  it('keeps visible content through a real exit and ignores an interrupted departure', async () => {
    const wrapper = mount(UiPresence, {
      attachTo: document.body,
      props: { show: true, variant: 'pop', origin: 'top', as: 'span' },
      attrs: { 'data-test-presence': '' },
      slots: { default: 'Presence content' },
    });

    expect(wrapper.element.tagName).toBe('SPAN');
    expect(wrapper.attributes('data-neoverse-motion')).toBe('pop');
    expect(wrapper.attributes('data-neoverse-motion-origin')).toBe('top');
    expect(wrapper.classes()).toContain('nv-appear');
    expect(wrapper.classes()).not.toContain('nv-vanish');
    const mounted = wrapper.element;
    const firstExit = cssAnimation('nv-vanish');
    const secondExit = cssAnimation('nv-vanish');
    const unrelated = cssAnimation('spinner');
    let exit = firstExit;
    registerAnimations(mounted, () => [unrelated, exit]);

    try {
      await wrapper.setProps({ show: false });
      expect(wrapper.find('[data-test-presence]').element).toBe(mounted);
      expect(wrapper.classes()).toContain('nv-vanish');
      expect(wrapper.attributes('inert')).toBe('');

      await wrapper.setProps({ show: true });
      expect(wrapper.find('[data-test-presence]').element).toBe(mounted);
      expect(wrapper.classes()).not.toContain('nv-vanish');
      expect(wrapper.attributes('inert')).toBeUndefined();

      exit = secondExit;
      await wrapper.setProps({ show: false });
      firstExit.dispatchEvent(new Event('cancel'));
      unrelated.dispatchEvent(new Event('finish'));
      await nextTick();
      expect(wrapper.find('[data-test-presence]').element).toBe(mounted);

      secondExit.dispatchEvent(new Event('finish'));
      await nextTick();
      expect(wrapper.find('[data-test-presence]').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it('caps a stalled content exit even if the browser never signals completion', async () => {
    vi.useFakeTimers();
    const wrapper = mount(UiPresence, {
      props: { show: true, contentReveal: true, failsafeMs: 25 },
      slots: { default: '<button data-neoverse-content-reveal>Open</button>' },
    });
    try {
      const exit = cssAnimation('nv-content-vanish');
      registerAnimations(wrapper.element, () => [exit]);
      await wrapper.setProps({ show: false });
      expect(wrapper.get('button').element.closest('[inert]')).toBe(wrapper.element);
      vi.advanceTimersByTime(25);
      await nextTick();
      expect(wrapper.find('button').exists()).toBe(false);
    } finally {
      wrapper.unmount();
      vi.useRealTimers();
    }
  });

  it('unmounts on hide when no exit animation is registered, even with a scoped exit token', async () => {
    const wrapper = mount(UiPresence, {
      attachTo: document.body,
      props: { show: false },
      attrs: { 'data-test-presence': '', style: '--neoverse-motion-exit-duration: 2s' },
      slots: { default: 'Presence content without motion CSS' },
    });

    try {
      expect(wrapper.find('[data-test-presence]').exists()).toBe(false);
      await wrapper.setProps({ show: true });
      const mounted = wrapper.get('[data-test-presence]').element;
      registerAnimations(mounted, () => []);

      await wrapper.setProps({ show: false });
      expect(wrapper.find('[data-test-presence]').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });
});

describe('UiButton', () => {
  it('exposes a material-resolving Button without changing primary button semantics', () => {
    const wrapper = mount(UiButton, {
      props: { variant: 'primary' },
      slots: { default: 'Primary' },
    });

    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        'ui-button',
        'ui-button--primary',
        'ui-button--md',
        'material-role-control',
      ]),
    );
    expect(wrapper.attributes('data-surface')).toBe('auto');
    expect(wrapper.attributes('type')).toBe('button');
  });

  it('can remove its material surface without losing button semantics', () => {
    const wrapper = mount(UiButton, {
      props: { variant: 'ghost', surface: 'none' },
      slots: { default: 'Bare action' },
    });

    expect(wrapper.classes()).toContain('ui-button--ghost');
    expect(wrapper.classes()).not.toContain('material-role-control');
    expect(wrapper.attributes('data-surface')).toBe('none');
  });

  it('fills a fixed-height flex container when stretch is set', () => {
    const stretched = mount(UiButton, {
      props: { stretch: true },
      slots: { default: 'Stretch' },
    });

    expect(stretched.classes()).toEqual(
      expect.arrayContaining(['ui-button--md', 'ui-button--stretch']),
    );
    expect(stretched.classes()).not.toContain('h-8');

    const sized = mount(UiButton, { slots: { default: 'Sized' } });
    expect(sized.classes()).toContain('ui-button--md');
    expect(sized.classes()).not.toContain('ui-button--stretch');
  });

  it('uses semantic classes and blocks native activation while loading', async () => {
    const onClick = vi.fn();
    const wrapper = mount(UiButton, {
      attrs: { onClick },
      props: { variant: 'secondary', size: 'lg' },
      slots: { default: 'Save' },
    });
    const button = wrapper.get('button');

    expect(button.attributes('type')).toBe('button');
    expect(button.classes()).toEqual(
      expect.arrayContaining(['ui-button--secondary', 'ui-button--lg']),
    );
    expect(button.classes().some((className) => className.includes(':'))).toBe(false);

    await button.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);

    await wrapper.setProps({ loading: true });
    expect(button.element.disabled).toBe(true);
    expect(button.attributes('aria-busy')).toBe('true');
    expect(button.find('[aria-hidden="true"]').exists()).toBe(true);

    const loadingIndicator = button.get('[aria-hidden="true"] svg');
    expect(loadingIndicator.classes()).toContain('ui-loading-indicator');
    expect(loadingIndicator.get('circle').attributes('stroke-linecap')).toBe('round');

    onClick.mockClear();
    button.element.click();
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('UiAction', () => {
  it('renders destination semantics with comfortable action geometry', () => {
    const wrapper = mount(UiAction, {
      props: { href: '/journal', size: 'lg' },
      slots: { default: 'Read the journal' },
    });
    const action = wrapper.get('a');

    expect(action.attributes('href')).toBe('/journal');
    expect(action.text()).toBe('Read the journal');
    expect(action.classes()).toEqual(
      expect.arrayContaining([
        'ui-action',
        'ui-action--lg',
        'ui-button--primary',
        'material-role-control',
      ]),
    );
  });

  it('can scale a destination action as one visual unit', () => {
    const action = mount(UiAction, {
      props: { href: '/journal', size: 'lg', scale: 'lg' },
      slots: { default: 'Read the journal' },
    });

    const anchor = action.get('a');
    expect(anchor.classes()).toContain('ui-action--lg');
    expect(anchor.classes()).toContain('ui-action--scale-lg');
  });

  it('removes navigation and consumer activation while disabled', async () => {
    const onClick = vi.fn();
    const wrapper = mount(UiAction, {
      attrs: { onClick },
      props: { href: '/journal', disabled: true },
      slots: { default: 'Unavailable' },
    });
    const action = wrapper.get('a');

    expect(action.attributes('href')).toBeUndefined();
    expect(action.attributes('aria-disabled')).toBe('true');
    expect(action.attributes('tabindex')).toBe('-1');

    await action.trigger('click');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps native button type and disabled semantics when rendered as a button', () => {
    const enabled = mount(UiAction, {
      props: { as: 'button', type: 'submit' },
      slots: { default: 'Submit' },
    });
    expect(enabled.get('button').attributes('type')).toBe('submit');
    expect(enabled.get('button').attributes('disabled')).toBeUndefined();
    expect(enabled.get('button').attributes('aria-disabled')).toBeUndefined();

    const disabled = mount(UiAction, {
      props: { as: 'button', disabled: true },
      slots: { default: 'Unavailable' },
    });
    expect(disabled.get('button').element.disabled).toBe(true);
  });
});

describe('UiIconButton', () => {
  it('requires and forwards its accessible label', async () => {
    const wrapper = mount(UiIconButton, {
      props: { label: 'Open settings', variant: 'ghost', size: 'sm' },
      slots: { default: 'icon' },
    });
    const button = wrapper.get('button');

    expect(button.attributes('aria-label')).toBe('Open settings');
    expect(button.classes()).toEqual(
      expect.arrayContaining(['ui-button--ghost', 'ui-icon-button', 'ui-icon-button--sm']),
    );
    expect(button.classes().some((className) => className.includes(':'))).toBe(false);

    await wrapper.setProps({ loading: true });
    expect(button.element.disabled).toBe(true);
    expect(button.attributes('aria-busy')).toBe('true');

    const loadingIndicator = button.get('[aria-hidden="true"] svg');
    expect(loadingIndicator.classes()).toContain('ui-loading-indicator');
  });

  it('fills a fixed-height flex container when stretch is set', () => {
    const stretched = mount(UiIconButton, {
      props: { label: 'Add', stretch: true },
      slots: { default: 'icon' },
    });

    expect(stretched.get('button').classes()).toEqual(
      expect.arrayContaining(['ui-icon-button--md', 'ui-icon-button--stretch']),
    );
    expect(stretched.get('button').classes()).not.toContain('size-8');

    const sized = mount(UiIconButton, { props: { label: 'Add' }, slots: { default: 'icon' } });
    expect(sized.get('button').classes()).toContain('ui-icon-button--md');
    expect(sized.get('button').classes()).not.toContain('ui-icon-button--stretch');
  });

  it('supports icon-only navigation without consumer geometry overrides', async () => {
    const wrapper = mount(UiIconButton, {
      props: {
        as: 'a',
        href: 'https://example.com/source',
        label: 'View source',
        size: 'sm',
      },
      attrs: { target: '_blank' },
      slots: { default: 'icon' },
    });

    const link = wrapper.get('a');
    expect(link.attributes('href')).toBe('https://example.com/source');
    expect(link.attributes('aria-label')).toBe('View source');
    expect(link.classes()).toContain('ui-icon-button--sm');

    await wrapper.setProps({ disabled: true });
    expect(link.attributes('href')).toBeUndefined();
    expect(link.attributes('aria-disabled')).toBe('true');
    expect(link.attributes('tabindex')).toBe('-1');
  });
});
