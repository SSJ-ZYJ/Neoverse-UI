import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import UiAvatar from '../../components/display/UiAvatar.vue';
import UiPagination from '../../components/navigation/UiPagination.vue';
import UiTabs from '../../components/navigation/UiTabs.vue';

describe('portal components', () => {
  it('renders only real tab panels and connects each server-rendered tab set independently', async () => {
    const options = [{ value: 'all', label: 'All' }] as const;
    const root = document.createElement('div');
    root.innerHTML = await renderToString(
      createSSRApp({
        render: () =>
          h('main', [
            h(UiTabs, { options, ariaLabel: 'Navigation' }),
            h(UiTabs, {
              ariaLabel: 'Activities',
              options: [{ ...options[0], id: 'scope-all' }],
              panelId: 'results',
            }),
            h(
              'section',
              { id: 'results', role: 'tabpanel', 'aria-labelledby': 'scope-all' },
              'All',
            ),
            h(UiTabs, { options, ariaLabel: 'Members' }, () => 'Members'),
          ]),
      }),
    );
    const tabs = root.querySelectorAll('[role="tab"]');
    expect(tabs[0]?.hasAttribute('aria-controls')).toBe(false);
    expect(root.querySelectorAll('[role="tabpanel"]')).toHaveLength(2);
    expect(new Set([...tabs].map((tab) => tab.id)).size).toBe(3);
    for (const tab of [...tabs].slice(1)) {
      const panel = root.querySelector(`[id="${tab.getAttribute('aria-controls')}"]`);
      expect(panel?.getAttribute('aria-labelledby')).toBe(tab.id);
    }
  });

  it('Tabs uses tab semantics, skips disabled options and changes on arrow keys', async () => {
    const wrapper = mount(UiTabs, {
      attachTo: document.body,
      props: {
        ariaLabel: 'Member sections',
        options: [
          { value: 'profile', label: 'Profile' },
          { value: 'blocked', label: 'Blocked', disabled: true },
          { value: 'activity', label: 'Activity' },
        ],
      },
      slots: { default: (props: { value: string }) => props.value },
    });
    const tabs = wrapper.findAll('[role="tab"]');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]?.attributes('aria-selected')).toBe('true');
    expect(tabs[1]?.attributes('disabled')).toBeDefined();
    await wrapper.setProps({ variant: 'pill', radius: 'none' });
    expect(wrapper.get('.ui-tabs__rail').attributes('data-ui-radius')).toBe('none');
    expect(wrapper.attributes('radius')).toBeUndefined();
    await tabs[0]?.trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['activity']);
    expect(tabs[2]?.attributes('aria-selected')).toBe('true');
    expect(wrapper.get('[role="tabpanel"]').text()).toBe('activity');
    wrapper.unmount();
  });

  it('lets readers enter an unselected tab set and reactivate the current tab separately', async () => {
    const wrapper = mount(UiTabs, {
      props: {
        ariaLabel: 'Sections',
        modelValue: null,
        options: [
          { value: 'draft', label: 'Draft', disabled: true },
          { value: 'published', label: 'Published' },
        ],
      },
      slots: { default: (props: { value: string }) => props.value },
    });
    const tab = wrapper.get('[role="tab"]:not(:disabled)');
    expect(tab.attributes('tabindex')).toBe('0');
    expect(tab.attributes('aria-selected')).toBe('false');
    expect(wrapper.find('[role="tabpanel"]').exists()).toBe(false);
    await tab.trigger('click');
    await wrapper.setProps({ modelValue: 'published' });
    expect(wrapper.get('[role="tabpanel"]').text()).toBe('published');
    await tab.trigger('keydown', { key: 'Home' });
    await tab.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([['published']]);
    expect(wrapper.emitted('reselect')).toEqual([['published']]);
    await wrapper.setProps({ modelValue: null });
    expect(tab.attributes('aria-selected')).toBe('false');
    expect(wrapper.find('[role="tabpanel"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('Avatar shows initials when an image fails and retries when src changes', async () => {
    const wrapper = mount(UiAvatar, {
      props: { name: 'Lin Chen', src: '/missing-image.png' },
    });
    expect(wrapper.classes()).toContain('ui-avatar--rounded');
    expect(wrapper.get('img').attributes('alt')).toBe('');
    await wrapper.get('img').trigger('error');
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.get('.ui-avatar__fallback').text()).toBe('LC');
    await wrapper.setProps({ src: '/another.png' });
    expect(wrapper.find('img').exists()).toBe(true);
  });

  it('Avatar keeps the last two characters of short Chinese names', () => {
    const initialsFor = (name: string, fallback?: string) => {
      const wrapper = mount(UiAvatar, { props: fallback ? { name, fallback } : { name } });
      const text = wrapper.get('.ui-avatar__fallback').text();
      wrapper.unmount();
      return text;
    };
    expect(initialsFor(' 张晓明 ')).toBe('晓明');
    expect(initialsFor('欧阳小雨')).toBe('小雨');
    expect(initialsFor('王静')).toBe('王静');
    expect(initialsFor('周')).toBe('周');
    expect(initialsFor('王𠮷安')).toBe('𠮷安');
    expect(initialsFor('阿不都热合')).toBe('阿不');
    expect(initialsFor('王 Lin')).toBe('王L');
    expect(initialsFor('Ada Lovelace')).toBe('AL');
    expect(initialsFor('Alice')).toBe('AL');
    expect(initialsFor('张晓明', '张')).toBe('张');
  });

  it('hides the decorative Avatar placeholder from assistive technology', () => {
    const wrapper = mount(UiAvatar, {
      props: { name: 'Anonymous', placeholder: 'icon' },
    });
    const icon = wrapper.get('.ui-avatar__icon');
    expect(icon.attributes('aria-hidden')).toBe('true');
    wrapper.unmount();
  });

  it('readers can request only available adjacent pages until the count is known', async () => {
    const wrapper = mount(UiPagination, {
      props: {
        page: 1,
        ariaLabel: 'Results',
        previousLabel: 'Back',
        nextLabel: 'More',
        formatPageLabel: (page) => `Batch ${page}`,
      },
    });
    expect(wrapper.findAll('button:disabled')).toHaveLength(2);
    await wrapper.setProps({ page: 7, hasNext: true, radius: 'pill' });
    expect(wrapper.get('[role="status"][aria-current="page"]').text()).toBe('Batch 7');
    expect(wrapper.get('[aria-label="Back"]').attributes('disabled')).toBeDefined();
    await wrapper.get('[aria-label="More"]').trigger('click');
    expect(wrapper.emitted('update:page')).toEqual([[8]]);
    expect(wrapper.get('[role="status"]').text()).toBe('Batch 7');
    await wrapper.setProps({ page: 8, hasPrevious: true, hasNext: false });
    await wrapper.get('[aria-label="Back"]').trigger('click');
    expect(wrapper.emitted('update:page')).toEqual([[8], [7]]);
    await wrapper.setProps({ totalPages: 12 });
    expect(wrapper.attributes('data-ui-radius')).toBe('pill');
    expect(wrapper.attributes('radius')).toBeUndefined();
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
    await wrapper.get('[aria-label="Batch 12"]').trigger('click');
    expect(wrapper.emitted('update:page')?.at(-1)).toEqual([12]);
    wrapper.unmount();
  });

  it('Pagination marks the current page and suppresses invalid requests', async () => {
    const props = {
      page: 5,
      totalPages: 12,
      ariaLabel: 'Pages',
      previousLabel: 'Previous',
      nextLabel: 'Next',
      pageLabel: 'Sheet',
    };
    const wrapper = mount(UiPagination, { props });
    expect(wrapper.get('[aria-current="page"]').text()).toBe('5');
    expect(wrapper.get('[aria-current="page"]').attributes('aria-label')).toBe('Sheet 5');
    await wrapper.setProps({ formatPageLabel: (page) => `${page} ページ目` });
    expect(wrapper.get('[aria-current="page"]').attributes('aria-label')).toBe('5 ページ目');
    expect(wrapper.get('[aria-label="12 ページ目"]').text()).toBe('12');
    await wrapper.get('[aria-label="Next"]').trigger('click');
    expect(wrapper.emitted('update:page')?.[0]).toEqual([6]);
    await wrapper.setProps({ page: 1 });
    expect(wrapper.get('[aria-label="Previous"]').attributes('disabled')).toBeDefined();
    await wrapper.setProps({ page: 1, totalPages: 0 });
    expect(wrapper.find('[aria-current="page"]').exists()).toBe(false);
    expect(wrapper.get('[aria-label="Next"]').attributes('disabled')).toBeDefined();
    wrapper.unmount();
  });
});
