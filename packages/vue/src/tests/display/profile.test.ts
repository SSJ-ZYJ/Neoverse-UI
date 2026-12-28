import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import UiDetailList from '../../components/display/UiDetailList.vue';
import UiProfileCard from '../../components/display/UiProfileCard.vue';

describe('UiProfileCard', () => {
  it('readers get one named section and updated initials when a portrait fails', async () => {
    const wrapper = mount(UiProfileCard, {
      props: { name: 'Ada Lovelace', src: '/portrait.png' },
    });
    const section = wrapper.get('section');
    const heading = section.get('h2');
    expect(section.attributes('aria-labelledby')).toBe(heading.attributes('id'));
    expect(heading.text()).toBe('Ada Lovelace');
    expect(section.get('[aria-hidden="true"] img').attributes('alt')).toBe('');
    await section.get('img').trigger('error');
    expect(section.find('img').exists()).toBe(false);
    expect(section.get('.ui-avatar__fallback').text()).toBe('AL');
    await wrapper.setProps({ name: 'Grace Hopper', src: '/second.png' });
    expect(heading.text()).toBe('Grace Hopper');
    expect(section.get('.ui-avatar__fallback').text()).toBe('GH');
    expect(section.get('img').attributes('src')).toBe('/second.png');
    expect(section.find('p, .ui-profile-card__status, .ui-profile-card__actions').exists()).toBe(
      false,
    );
    wrapper.unmount();
  });

  it('visitors can activate the supplied action without making the whole profile clickable', async () => {
    const edit = vi.fn();
    const wrapper = mount(UiProfileCard, {
      props: { name: 'Lee', subtitle: '@lee', description: 'Writer', layout: 'responsive' },
      attrs: { 'aria-label': 'Author' },
      slots: {
        status: () => h('span', { role: 'status' }, 'Available'),
        actions: () => h('button', { type: 'button', onClick: edit }, 'Edit'),
      },
    });
    const section = wrapper.get('section');
    expect(section.attributes('aria-label')).toBe('Author');
    expect(section.attributes('aria-labelledby')).toBeUndefined();
    expect(section.findAll('p').map((paragraph) => paragraph.text())).toEqual(['@lee', 'Writer']);
    expect(section.get('[role="status"]').text()).toBe('Available');
    await section.get('h2').trigger('click');
    expect(edit).not.toHaveBeenCalled();
    await section.get('button').trigger('click');
    expect(edit).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });
});

describe('UiDetailList', () => {
  it('readers keep native terms and a focused action when details switch layouts', async () => {
    const copy = vi.fn();
    const identifier = '9ce4'.repeat(30);
    const wrapper = mount(UiDetailList, {
      attachTo: document.body,
      attrs: { 'aria-label': 'Identifiers' },
      slots: {
        default: () =>
          h('div', [
            h('dt', 'Key'),
            h('dd', [
              h('code', identifier),
              h('button', { type: 'button', onClick: copy }, 'Copy'),
            ]),
          ]),
      },
    });
    try {
      const list = wrapper.get('dl[aria-label="Identifiers"]');
      const button = list.get<HTMLButtonElement>('dd > button');
      button.element.focus();
      await wrapper.setProps({ variant: 'grid', inset: true });
      expect(document.activeElement).toBe(button.element);
      expect(list.get('div > dt + dd > code').text()).toBe(identifier);
      await list.get('dt').trigger('click');
      expect(copy).not.toHaveBeenCalled();
      await button.trigger('click');
      expect(copy).toHaveBeenCalledTimes(1);
    } finally {
      wrapper.unmount();
    }
  });
});
