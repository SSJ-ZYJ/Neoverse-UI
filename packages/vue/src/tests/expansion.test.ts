import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import UiDivider from '../components/display/UiDivider.vue';
import UiProgress from '../components/display/UiProgress.vue';
import UiSpinner from '../components/display/UiSpinner.vue';
import UiTag from '../components/display/UiTag.vue';
import UiInputGroup from '../components/forms/UiInputGroup.vue';
import UiNumberInput from '../components/forms/UiNumberInput.vue';
import UiOTPInput from '../components/forms/UiOTPInput.vue';
import UiSlider from '../components/forms/UiSlider.vue';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('expansion display controls', () => {
  it('UiDivider exposes separator semantics and keeps decorative rules out of the tree', () => {
    const divider = mount(UiDivider);
    expect(divider.attributes('role')).toBe('separator');
    expect(divider.attributes('aria-orientation')).toBe('horizontal');
    const vertical = mount(UiDivider, { props: { orientation: 'vertical', label: 'Section' } });
    expect(vertical.text()).toBe('Section');
    expect(vertical.attributes('aria-orientation')).toBe('vertical');

    const decorative = mount(UiDivider, { props: { decorative: true } });
    expect(decorative.attributes('role')).toBeUndefined();
    expect(decorative.attributes('aria-hidden')).toBe('true');
  });

  it('UiSpinner keeps one status announcement when the glyph and label change', async () => {
    const wrapper = mount(UiSpinner, { props: { size: 'lg', label: 'Loading projects' } });
    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.get('.ui-spinner__label').text()).toBe('Loading projects');
    expect(wrapper.find('.ui-spinner__label--hidden').exists()).toBe(false);

    await wrapper.setProps({ color: 'teal', labelColor: 'navy', duration: 1250 });
    const { style } = wrapper.get<HTMLSpanElement>('[role="status"]').element;
    expect(style.color).toBe('teal');
    expect(wrapper.get('.ui-spinner__label').attributes('style')).toContain('navy');
    expect(style.getPropertyValue('--neoverse-spinner-duration')).toBe('1250ms');
    await wrapper.setProps({ duration: 0 });
    expect(style.getPropertyValue('--neoverse-spinner-duration')).toBe('');

    await wrapper.setProps({ variant: 'bars', label: '', ariaLabel: 'Refreshing' });
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true');
    expect(wrapper.get('.ui-spinner__label--hidden').text()).toBe('Refreshing');
    expect(wrapper.text()).toBe('Refreshing');
  });

  it('UiProgress clamps values and omits the current value while indeterminate', () => {
    const wrapper = mount(UiProgress, { props: { value: 140, max: 100, showValue: true } });
    expect(wrapper.attributes('aria-valuenow')).toBe('100');
    expect(wrapper.attributes('aria-valuetext')).toBe('100%');
    expect(wrapper.get('.ui-progress__fill').attributes('style')).toContain('inline-size: 100%');

    const circular = mount(UiProgress, {
      props: { variant: 'circular', value: 25, showValue: true },
    });
    expect(circular.find('.ui-progress__circular-fill').attributes('stroke-dashoffset')).toBe(
      String(2 * Math.PI * 20 * 0.75),
    );

    const indeterminate = mount(UiProgress, { props: { indeterminate: true } });
    expect(indeterminate.attributes('aria-valuenow')).toBeUndefined();
    expect(indeterminate.classes()).toContain('ui-progress--indeterminate');
  });

  it('UiTag separates selection from removal and keeps the remove action labelled', async () => {
    const wrapper = mount(UiTag, {
      props: { selected: true, interactive: true, removable: true, removeLabel: 'Remove tag' },
      slots: { default: 'Design' },
    });
    const action = wrapper.get('.ui-tag__action');
    expect(action.attributes('aria-pressed')).toBe('true');
    await action.trigger('click');
    expect(wrapper.emitted('update:selected')).toEqual([[false]]);

    const remove = wrapper.get('.ui-tag__remove');
    expect(remove.attributes('aria-label')).toBe('Remove tag');
    await remove.trigger('click');
    expect(wrapper.emitted('remove')).toHaveLength(1);
    expect(wrapper.emitted('update:selected')).toHaveLength(1);
  });
});

describe('expansion form controls', () => {
  it('UiSlider keeps range handles ordered and emits quantized values', async () => {
    const wrapper = mount(UiSlider, {
      props: { modelValue: [20, 60] as [number, number], min: 0, max: 100, step: 10 },
    });
    const handles = wrapper.findAll<HTMLInputElement>('input[type="range"]');
    expect(handles).toHaveLength(2);
    const [start, end] = handles;
    if (!start || !end) throw new Error('Missing slider handles');
    start.element.value = '80';
    await start.trigger('input');
    expect(wrapper.emitted('update:modelValue')).toEqual([[[60, 60]]]);

    end.element.value = '40';
    await end.trigger('change');
    expect(wrapper.emitted('change')).toEqual([[[20, 40]]]);
  });

  it('UiSlider keeps the readout in sync across single and range updates', async () => {
    const wrapper = mount(UiSlider, {
      props: { modelValue: 30, min: 0, max: 100, step: 25, showTicks: true, showValue: true },
    });
    expect(wrapper.findAll('.ui-slider__tick')).toHaveLength(5);
    const readout = wrapper.get('.ui-slider__readout');
    expect(readout.text()).toBe('30');
    expect(wrapper.find('input[type="range"]').attributes('aria-label')).toBe('Value');
    await wrapper.setProps({ modelValue: 75 });
    expect(readout.text()).toBe('75');
    await wrapper.setProps({ modelValue: [80, 20] });
    expect(readout.text()).toBe('20 – 80');
    await wrapper.setProps({ modelValue: [20, 100] });
    expect(readout.text()).toBe('20 – 100');
  });

  it('UiSlider preserves fractional input and allows Tab to leave a readonly slider', async () => {
    const wrapper = mount(UiSlider, {
      props: { modelValue: 1, step: 'any', inputId: 'zoom', ariaValueText: '100%' },
    });
    const input = wrapper.get('input');
    expect(input.attributes('aria-label')).toBeUndefined();
    expect(input.attributes('aria-valuetext')).toBe('100%');
    await input.setValue('1.25');
    expect(wrapper.emitted('update:modelValue')).toEqual([[1.25]]);

    await wrapper.setProps({ readonly: true });
    const tab = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
    const arrow = new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true });
    expect(input.element.dispatchEvent(tab)).toBe(true);
    expect(input.element.dispatchEvent(arrow)).toBe(false);
  });

  it('UiNumberInput forwards non-styling attrs to the input in uncontrolled mode', () => {
    const wrapper = mount(UiNumberInput, {
      attrs: {
        id: 'quantity',
        required: true,
        autocomplete: 'off',
        'aria-describedby': 'quantity-help',
        class: 'quantity-field',
      },
      props: { modelValue: 3, min: 0, max: 10 },
    });
    const input = wrapper.get('input');
    expect(input.attributes('id')).toBe('quantity');
    expect(input.attributes('autocomplete')).toBe('off');
    expect(input.attributes('aria-describedby')).toBe('quantity-help');
    expect(input.element.required).toBe(true);
    expect(wrapper.attributes('id')).toBeUndefined();
    expect(wrapper.attributes('aria-describedby')).toBeUndefined();
    expect(wrapper.element.required).toBeUndefined();
    expect(wrapper.classes('quantity-field')).toBe(true);
    wrapper.unmount();
  });

  it('UiNumberInput clamps on commit, honours precision, and rejects non-numeric drafts', async () => {
    const wrapper = mount(UiNumberInput, {
      props: { modelValue: 3, min: 0, max: 10, step: 2, precision: 1 },
    });
    const input = wrapper.get('input');

    await input.setValue('12');
    await input.trigger('blur');
    expect(wrapper.emitted('update:modelValue')).toContainEqual([10]);

    await input.setValue('2.345');
    await input.trigger('blur');
    expect(wrapper.emitted('update:modelValue')).toContainEqual([2.3]);

    await input.setValue('not a number');
    await input.trigger('blur');
    expect(input.element.value).toBe('3.0');
  });

  it('UiNumberInput reports each invalid spelling without restoring the last number', async () => {
    const wrapper = mount(UiNumberInput, {
      attrs: { id: 'interval', 'aria-describedby': 'interval-help', required: true },
      props: {
        modelValue: 30,
        draft: '30',
        min: 8,
        max: 120,
        validateDraft: (raw: string) => /^\d+$/.test(raw),
        'onUpdate:draft': (draft: string) => {
          void wrapper.setProps({ draft });
        },
      },
    });
    const input = wrapper.get('input');
    expect(input.attributes('id')).toBe('interval');
    expect(input.attributes('aria-describedby')).toBe('interval-help');
    expect(input.element.required).toBe(true);
    for (const raw of ['', '0', '7', '8.5', '1e2', '121', '30.']) {
      await input.setValue(raw);
      expect(wrapper.emitted('update:draft')?.at(-1)).toEqual([raw]);
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null]);
      expect(input.attributes('aria-invalid')).toBe('true');
      expect(input.attributes('aria-valuenow')).toBeUndefined();
      await input.trigger('blur');
      expect(input.element.value).toBe(raw);
    }

    await wrapper.setProps({ draft: '30' });
    expect(input.element.value).toBe('30');
    expect(input.attributes('aria-invalid')).not.toBe('true');
    for (const raw of ['8', '014', '120']) {
      await input.setValue(raw);
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([Number(raw)]);
      await input.trigger('keydown', { key: 'Enter' });
      expect(input.element.value).toBe(raw);
    }
  });

  it('UiNumberInput respects a rejected draft and validates steps before reporting numbers', async () => {
    const wrapper = mount(UiNumberInput, {
      props: {
        draft: '2',
        validateDraft: (_raw: string, value: number) => value % 2 === 0,
      },
    });
    const input = wrapper.get('input');
    await input.setValue('4');
    expect(input.element.value).toBe('2');
    await input.trigger('keydown', { key: 'ArrowUp' });
    expect(wrapper.emitted('update:draft')).toEqual([['4'], ['3']]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[4], [null]]);
    await wrapper.setProps({ readonly: true });
    await input.trigger('keydown', { key: 'ArrowDown' });
    expect(wrapper.emitted('update:draft')).toHaveLength(2);
  });

  it('UiNumberInput steps from the current draft with the arrow keys', async () => {
    const wrapper = mount(UiNumberInput, {
      props: { modelValue: 4, min: 0, max: 10, step: 2 },
    });
    const input = wrapper.get('input');
    await input.trigger('keydown', { key: 'ArrowUp' });
    expect(wrapper.emitted('update:modelValue')).toEqual([[6]]);
    expect(input.element.value).toBe('6');
  });

  it('UiNumberInput marks pointer activation and stepping without the Tab ring', async () => {
    const wrapper = mount(UiNumberInput, { props: { modelValue: 3, max: 10 } });
    const input = wrapper.get('input');
    const step = wrapper.get('.ui-input-number__step');
    for (const [target, event] of [
      [input, 'pointerdown'],
      [step, 'click'],
    ] as const) {
      await target.trigger(event);
      expect(input.attributes('data-neoverse-focus-origin')).toBe('pointer');
      await input.trigger('blur');
      expect(input.attributes('data-neoverse-focus-origin')).toBeUndefined();
    }
  });

  it('UiInputGroup composes addons without owning the field value', () => {
    const wrapper = mount(UiInputGroup, {
      props: { ariaLabel: 'Project address' },
      slots: {
        prefix: 'https://',
        default: '<input value="neoverse">',
        suffix: '.dev',
      },
    });
    expect(wrapper.element.tagName).toBe('FIELDSET');
    expect(wrapper.attributes('aria-label')).toBe('Project address');
    expect(wrapper.text()).toContain('https://');
    expect(wrapper.text()).toContain('.dev');
    expect(wrapper.get('input').element.value).toBe('neoverse');
  });

  it('UiOTPInput distributes paste input and reports completion once', async () => {
    const wrapper = mount(UiOTPInput, {
      props: { modelValue: '', length: 6, separator: '-', groupSize: 3 },
    });
    const cells = wrapper.findAll('input.ui-otp__input');
    expect(cells).toHaveLength(6);
    expect(wrapper.findAll('.ui-otp__separator')).toHaveLength(1);

    await cells[0]?.trigger('paste', {
      clipboardData: { getData: () => '123456' },
    });
    expect(wrapper.emitted('update:modelValue')).toEqual([['123456']]);
    expect(wrapper.emitted('complete')).toEqual([['123456']]);

    await wrapper.setProps({ modelValue: '123' });
    const updated = wrapper.findAll('input.ui-otp__input');
    await updated[3]?.trigger('keydown', { key: 'Backspace' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['12']);
  });

  it('UiOTPInput sanitizes numeric input and moves focus forward', async () => {
    const wrapper = mount(UiOTPInput, {
      props: { modelValue: '', length: 4, mode: 'numeric' },
      attachTo: document.body,
    });
    const cells = wrapper.findAll('input');
    const first = wrapper.get('input');
    first.element.value = 'a7';
    await first.trigger('input');
    expect(wrapper.emitted('update:modelValue')).toEqual([['7']]);
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(cells[1]?.element);
    wrapper.unmount();
  });
});
