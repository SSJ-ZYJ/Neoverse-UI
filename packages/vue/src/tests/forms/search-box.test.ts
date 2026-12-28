import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import UiSearchBox from '../../components/forms/UiSearchBox.vue';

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
