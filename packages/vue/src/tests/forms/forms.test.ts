import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import UiCheckbox from '../../components/forms/UiCheckbox.vue';
import UiField from '../../components/forms/UiField.vue';
import UiInput from '../../components/forms/UiInput.vue';
import UiRadioGroup from '../../components/forms/UiRadioGroup.vue';
import UiSelect from '../../components/forms/UiSelect.vue';
import UiSwitch from '../../components/forms/UiSwitch.vue';
import UiTextarea from '../../components/forms/UiTextarea.vue';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('form controls', () => {
  for (const [name, component] of [
    ['UiInput', UiInput],
    ['UiTextarea', UiTextarea],
  ] as const) {
    it(`${name} commits IME text only after composition ends`, async () => {
      const wrapper = mount(component, { props: { modelValue: 'Initial' } });
      const editor = wrapper.get('input, textarea');
      const element = editor.element as HTMLInputElement | HTMLTextAreaElement;
      await editor.trigger('compositionstart');
      element.value = 'ni';
      await editor.trigger('input', { isComposing: true });
      expect(wrapper.emitted('update:modelValue')).toBeUndefined();

      element.value = '你好';
      await editor.trigger('compositionend');
      expect(wrapper.emitted('update:modelValue')).toEqual([['你好']]);
      await wrapper.setProps({ modelValue: '你好' });
      element.value = '你好!';
      await editor.trigger('input');
      expect(wrapper.emitted('update:modelValue')).toEqual([['你好'], ['你好!']]);
      wrapper.unmount();
    });
  }

  it('keeps a change-only autofill as text and honors the next controlled value', async () => {
    const onInput = vi.fn();
    const onChange = vi.fn();
    const wrapper = mount(UiInput, {
      props: { modelValue: 12345 },
      attrs: { autocomplete: 'one-time-code', inputmode: 'numeric', onInput, onChange },
    });
    const input = wrapper.get('input');
    await input.trigger('change');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();

    input.element.value = '012345';
    await input.trigger('change');
    expect(wrapper.emitted('update:modelValue')).toEqual([['012345']]);
    expect(onInput).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledTimes(2);

    await wrapper.setProps({ modelValue: '012345' });
    await wrapper.setProps({ modelValue: '' });
    expect(input.element.value).toBe('');
    input.element.value = '012345';
    await input.trigger('change');
    expect(wrapper.emitted('update:modelValue')).toEqual([['012345'], ['012345']]);
    wrapper.unmount();
  });

  it('keeps an autofilled code when the provider intercepts input before blur', async () => {
    const model = ref('123456');
    const wrapper = mount(
      () =>
        h(UiInput, {
          modelValue: model.value,
          'onUpdate:modelValue': (code: string) => {
            model.value = code;
          },
        }),
      { attachTo: document.body },
    );
    const editor = wrapper.get('input').element;
    editor.focus();
    editor.addEventListener('input', (event) => event.stopImmediatePropagation(), {
      capture: true,
    });
    editor.value = '012345';
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    document.dispatchEvent(new Event('selectionchange'));
    await nextTick();
    editor.dispatchEvent(new Event('change'));
    editor.blur();
    await nextTick();
    expect(model.value).toBe('012345');
    expect(editor.value).toBe('012345');
    wrapper.unmount();
  });

  it('does not report the same edit twice before the parent renders', () => {
    const onChange = vi.fn();
    const wrapper = mount(UiInput, { props: { modelValue: 'old' }, attrs: { onChange } });
    const input = wrapper.get('input').element;
    input.value = 'typed';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    input.value = 'old';
    input.dispatchEvent(new Event('change'));
    expect(wrapper.emitted('update:modelValue')).toEqual([['typed'], ['old']]);
    expect(onChange).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  });

  it('forwards native number attributes and localized step labels', async () => {
    const wrapper = mount(UiInput, {
      attrs: { type: 'number', id: 'amount', step: '0.5', 'data-neoverse-material': 'solid' },
      props: { modelValue: '1.5', incrementLabel: '增加', decrementLabel: '减少' },
    });
    const input = wrapper.get('input');
    expect(wrapper.attributes('data-neoverse-material')).toBe('solid');
    expect(input.attributes('data-neoverse-material')).toBeUndefined();
    expect(input.attributes('id')).toBe('amount');
    expect(input.attributes('step')).toBe('0.5');
    const buttons = wrapper.findAll('button');
    expect(buttons.map((button) => button.attributes('aria-label'))).toEqual(['增加', '减少']);
    expect(buttons.every((button) => button.attributes('type') === 'button')).toBe(true);
    await input.setValue('1');
    expect(wrapper.emitted('update:modelValue')).toEqual([['1']]);
    await wrapper.setProps({ readonly: true });
    expect(buttons.every((button) => button.attributes('disabled') !== undefined)).toBe(true);
  });

  for (const [tag, component, attrs] of [
    ['input', UiInput, { name: 'email', type: 'email', 'data-neoverse-material': 'frosted' }],
    ['textarea', UiTextarea, { name: 'notes', rows: '4', class: 'consumer-notes' }],
  ] as const) {
    it(`forwards native ${tag} attributes but keeps presentation on the shell`, async () => {
      const wrapper = mount(component, { attrs, props: { modelValue: 'Initial' } });
      const control = wrapper.get(tag);
      expect(control.attributes('name')).toBe(attrs.name);
      expect(control.element.value).toBe('Initial');
      if (tag === 'input') {
        expect(control.attributes('type')).toBe('email');
        expect(wrapper.attributes('data-neoverse-material')).toBe('frosted');
        expect(control.attributes('data-neoverse-material')).toBeUndefined();
      } else {
        expect(control.attributes('rows')).toBe('4');
        expect(wrapper.classes()).toContain('consumer-notes');
        expect(control.classes()).not.toContain('consumer-notes');
      }
      await control.trigger('pointerdown');
      expect(control.attributes('data-neoverse-focus-origin')).toBe('pointer');
      await control.trigger('blur');
      expect(control.attributes('data-neoverse-focus-origin')).toBeUndefined();
      await control.setValue('updated@example.com');
      expect(wrapper.emitted('update:modelValue')).toEqual([['updated@example.com']]);
      wrapper.unmount();
    });
  }

  it('draws the breathing caret inside the shared input shell', async () => {
    const wrapper = mount(UiInput, { attachTo: document.body, props: { modelValue: 'hello' } });
    const control = wrapper.get('input');
    control.element.focus();
    control.element.setSelectionRange(2, 2);
    await control.trigger('focus');
    expect(wrapper.attributes('data-caret')).toBe('overlay');
    const caret = wrapper.get('.ui-input-caret');
    expect(caret.attributes('aria-hidden')).toBe('true');
    expect(caret.get('.ui-input-caret__prefix').text()).toBe('he');
    control.element.setSelectionRange(4, 4);
    document.dispatchEvent(new Event('selectionchange'));
    await nextTick();
    expect(caret.get('.ui-input-caret__prefix').text()).toBe('hell');
    control.element.setSelectionRange(0, 2);
    await control.trigger('select');
    expect(wrapper.attributes('data-caret')).toBe('native');
    expect(wrapper.find('.ui-input-caret').exists()).toBe(false);
    control.element.setSelectionRange(2, 2);
    await control.trigger('focus');
    await wrapper.setProps({ readonly: true });
    expect(wrapper.attributes('data-caret')).toBe('native');
    await wrapper.setProps({ readonly: false });
    expect(wrapper.attributes('data-caret')).toBe('overlay');
    wrapper.unmount();
  });

  it('remasks a focused input without mirroring its value or losing the native selection', async () => {
    const type = ref('text');
    const value = ref('example');
    const wrapper = mount(() => h(UiInput, { modelValue: value.value, type: type.value }));
    const input = wrapper.get('input');
    input.element.setSelectionRange(3, 3);
    await input.trigger('focus');
    expect(wrapper.get('.ui-input-caret').text()).toBe('exa');
    type.value = 'password';
    await nextTick();
    expect(input.element.type).toBe('password');
    expect(wrapper.get('.ui-input-caret').text()).toMatch(/^[\u2022\u25cf]{3}$/);
    value.value = 'new-example';
    await nextTick();
    expect(wrapper.get('.ui-input-caret').text()).toMatch(/^[\u2022\u25cf]+$/);
    expect(input.element.value).toBe('new-example');
    await input.trigger('blur');
    expect(wrapper.find('.ui-input-caret').exists()).toBe(false);
  });

  const options = [
    { value: 'native', label: 'Native' },
    { value: 'remote', label: 'Remote', description: 'Hosted runtime' },
  ];

  it('renders the library select surface and emits option changes', async () => {
    const wrapper = mount(UiSelect, {
      attrs: { name: 'runtime', 'aria-label': 'Runtime' },
      global: { stubs: { teleport: true } },
      props: { modelValue: 'native', options },
    });
    const trigger = wrapper.get('.ui-select');
    expect(trigger.attributes('aria-label')).toBe('Runtime');
    expect(wrapper.findAll('.ui-select__option')).toHaveLength(2);
    expect(wrapper.get('.ui-select__popover').attributes('popover')).toBeUndefined();
    expect(wrapper.get('input[type="hidden"]').attributes('name')).toBe('runtime');
    await trigger.trigger('pointerdown');
    expect(trigger.attributes('data-neoverse-focus-origin')).toBe('pointer');
    await trigger.trigger('blur');
    expect(trigger.attributes('data-neoverse-focus-origin')).toBeUndefined();
    await wrapper.findAll('.ui-select__option')[1]?.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([['remote']]);
  });

  it('maps validation and readonly state onto native text controls', () => {
    const input = mount(UiInput, {
      props: { modelValue: 'Locked', validation: 'error', readonly: true },
    });
    const control = input.get('input');
    expect(control.attributes('data-validation')).toBe('error');
    expect(control.attributes('readonly')).toBeDefined();
    expect(control.attributes('aria-invalid')).toBe('true');

    const explicit = mount(UiTextarea, {
      attrs: { 'aria-invalid': 'false' },
      props: { validation: 'error' },
    });
    expect(explicit.get('textarea').attributes('aria-invalid')).toBe('false');
  });

  it('uses native checkbox and switch semantics with v-model updates', async () => {
    const checkbox = mount(UiCheckbox, { props: { modelValue: false } });
    const toggle = mount(UiSwitch, { props: { modelValue: false, validation: 'success' } });
    expect(checkbox.get('input').element.type).toBe('checkbox');
    expect(toggle.get('input').attributes('role')).toBe('switch');
    expect(toggle.attributes('data-validation')).toBe('success');
    for (const wrapper of [checkbox, toggle]) {
      await wrapper.get('input').setValue(true);
      expect(wrapper.emitted('update:modelValue')).toEqual([[true]]);
    }
  });

  it('keeps readonly choice controls focusable without emitting mutations', async () => {
    const checkbox = mount(UiCheckbox, {
      props: { modelValue: true, readonly: true },
    });
    const input = checkbox.get('input');
    expect(input.attributes('disabled')).toBeUndefined();
    expect(input.attributes('aria-disabled')).toBe('true');
    await input.trigger('change');
    expect(checkbox.emitted('update:modelValue')).toBeUndefined();
  });

  it('renders a semantic radio group and emits selected values', async () => {
    const wrapper = mount(UiRadioGroup, {
      props: { modelValue: 'native', name: 'runtime', ariaLabel: 'Runtime', options },
    });
    expect(wrapper.attributes('role')).toBe('radiogroup');
    expect(wrapper.attributes('aria-label')).toBe('Runtime');
    const inputs = wrapper.findAll('input[type="radio"]');
    expect(inputs).toHaveLength(2);
    await inputs[1]?.setValue(true);
    expect(wrapper.emitted('update:modelValue')).toEqual([['remote']]);
  });

  it('restores controlled radios when the parent rejects a selection', async () => {
    const wrapper = mount(UiRadioGroup, {
      props: { modelValue: 'native', name: 'runtime', ariaLabel: 'Runtime', options },
    });
    const inputs = wrapper.findAll<HTMLInputElement>('input[type="radio"]');
    await inputs[1]?.setValue(true);
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toEqual([['remote']]);
    expect(inputs[0]?.element.checked).toBe(true);
    expect(inputs[1]?.element.checked).toBe(false);
    wrapper.unmount();
  });

  it('binds native Field state and updates description associations without dangling ids', async () => {
    const wrapper = mount(UiField, {
      props: {
        controlId: 'release-email',
        label: 'Email',
        description: 'Release updates',
        message: 'Invalid email',
        descriptionId: 'release-help',
        messageId: 'release-error',
        validation: 'error',
        required: true,
        disabled: true,
      },
      slots: { default: ({ controlAttrs }) => h(UiInput, { ...controlAttrs, type: 'email' }) },
    });
    const input = wrapper.get('input');
    expect(input.attributes('id')).toBe('release-email');
    expect(wrapper.get('label').attributes('for')).toBe(input.attributes('id'));
    expect(wrapper.attributes('data-validation')).toBe('error');
    expect(wrapper.get('.ui-field__required').text()).toBe('*');
    expect(input.attributes('aria-describedby')).toBe('release-help release-error');
    expect(input.element.required).toBe(true);
    expect(input.element.disabled).toBe(true);
    expect(wrapper.get('#release-help').text()).toBe('Release updates');
    expect(wrapper.get('#release-error').text()).toBe('Invalid email');
    await wrapper.setProps({ description: '', message: '', required: false, disabled: false });
    expect(input.attributes('aria-describedby')).toBeUndefined();
    expect(input.element.required).toBe(false);
    expect(input.element.disabled).toBe(false);
  });
});
