import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import UiSearchBox from '../../components/forms/UiSearchBox.vue';

it('changing the query radius preserves the native search and independent filters', async () => {
  const wrapper = mount(UiSearchBox, {
    props: { modelValue: 'Neoverse', radius: 'pill' },
    slots: { filters: '<input name="channel" value="preview">' },
  });
  const query = wrapper.get('input[type="search"]');
  const plate = wrapper.get('.ui-input-group');
  const filter = wrapper.get('input[name="channel"]');
  expect(plate.attributes('data-ui-radius')).toBe('pill');
  expect(query.attributes('radius')).toBeUndefined();
  expect(filter.element.closest('[data-ui-radius]')).toBeNull();

  await wrapper.setProps({ radius: 'none' });
  expect(plate.attributes('data-ui-radius')).toBe('none');
  expect(wrapper.get('input[type="search"]').element).toBe(query.element);
  expect(wrapper.get('input[name="channel"]').element).toBe(filter.element);
  wrapper.unmount();
});

it('UiSearchBox leaves Escape to the IME or a consumer that has handled it', async () => {
  const wrapper = mount(UiSearchBox, {
    props: { modelValue: 'Neoverse' },
    attrs: {
      'data-neoverse-glass-edge-pass': 'css',
      onKeydown: (event: KeyboardEvent) => {
        if (event.shiftKey) event.preventDefault();
      },
    },
  });
  const input = wrapper.get('input');
  const plate = wrapper.get('.ui-input-group');
  expect(plate.element.closest('[data-neoverse-glass-edge-pass="css"]')).toBe(wrapper.element);

  await input.trigger('keydown', { key: 'Escape', isComposing: true });
  await input.trigger('keydown', { key: 'Escape', shiftKey: true });
  expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  expect(input.element.value).toBe('Neoverse');

  await input.trigger('keydown', { key: 'Escape' });
  expect(wrapper.emitted('update:modelValue')).toEqual([['']]);
  wrapper.unmount();
});
