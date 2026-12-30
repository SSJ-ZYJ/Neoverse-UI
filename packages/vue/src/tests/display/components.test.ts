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
      props: {
        sidebarPlacement: { lg: 'stack' },
        asidePlacement: 'side',
        responsiveTo: 'container',
        stickyHeader: true,
      },
      slots: {
        header: '<header>Top</header>',
        default: '<main>Content</main>',
        sidebar: '<nav>Navigation</nav>',
        aside: '<aside>Related</aside>',
      },
    });

    expect(wrapper.attributes('data-nv-layout-responsive')).toBe('container');
    expect(wrapper.attributes('data-nv-shell-sticky-header')).toBe('');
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
      expect(outgoing.attributes('data-neoverse-motion-origin')).toBeUndefined();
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
  it('can remove its material surface without losing button semantics', () => {
    const wrapper = mount(UiButton, {
      props: { variant: 'ghost', surface: 'none', stretch: true },
    });

    expect(wrapper.get('button').classes()).toContain('ui-button--stretch');
    expect(wrapper.classes()).not.toContain('material-role-control');
    expect(wrapper.attributes('data-surface')).toBe('none');
  });

  it('blocks native activation while loading', async () => {
    const onClick = vi.fn();
    const wrapper = mount(UiButton, {
      attrs: { onClick },
      slots: { default: 'Save' },
    });
    const button = wrapper.get('button');

    expect(button.attributes('type')).toBe('button');
    expect(button.classes()).not.toContain('ui-button--stretch');
    expect(button.classes()).toContain('material-role-control');

    await button.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);

    await wrapper.setProps({ loading: true });
    expect(button.element.disabled).toBe(true);
    expect(button.attributes('aria-busy')).toBe('true');
    expect(button.find('[aria-hidden="true"] .ui-loading-indicator').exists()).toBe(true);

    button.element.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('UiAction', () => {
  it('keeps a scaled action a named native link', () => {
    const wrapper = mount(UiAction, {
      props: { href: '/journal', size: 'lg', scale: 'lg' },
      slots: { default: 'Read the journal' },
    });
    const action = wrapper.get('a');

    expect(action.attributes('href')).toBe('/journal');
    expect(action.text()).toBe('Read the journal');
    expect(action.classes()).toContain('ui-action--scale-lg');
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
    const button = mount(UiAction, { props: { as: 'button', type: 'submit' } }).get('button');
    expect(button.element.type).toBe('submit');
    expect(button.element.disabled).toBe(false);
    expect(button.attributes('aria-disabled')).toBeUndefined();
    const disabled = mount(UiAction, { props: { as: 'button', disabled: true } });
    expect(disabled.get('button').element.disabled).toBe(true);
  });
});

describe('UiIconButton', () => {
  it('requires and forwards its accessible label', async () => {
    const wrapper = mount(UiIconButton, {
      props: { label: 'Open settings', stretch: true },
      slots: { default: 'icon' },
    });
    const button = wrapper.get('button');

    expect(button.attributes('aria-label')).toBe('Open settings');
    expect(button.classes()).toContain('ui-icon-button--stretch');

    await wrapper.setProps({ loading: true });
    expect(button.element.disabled).toBe(true);
    expect(button.attributes('aria-busy')).toBe('true');

    expect(button.find('[aria-hidden="true"] .ui-loading-indicator').exists()).toBe(true);
  });

  it('supports icon-only navigation without consumer geometry overrides', async () => {
    const wrapper = mount(UiIconButton, {
      props: { as: 'a', href: '/source', label: 'View source' },
      slots: { default: 'icon' },
    });

    const link = wrapper.get('a');
    expect(link.attributes('href')).toBe('/source');
    expect(link.attributes('aria-label')).toBe('View source');
    expect(link.classes()).not.toContain('ui-icon-button--stretch');

    await wrapper.setProps({ disabled: true });
    expect(link.attributes('href')).toBeUndefined();
    expect(link.attributes('aria-disabled')).toBe('true');
    expect(link.attributes('tabindex')).toBe('-1');
  });
});
