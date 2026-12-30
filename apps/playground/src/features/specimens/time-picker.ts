import { type TimePickerProps, UiTimePicker } from '@neoverse-ui/vue';
import { h } from 'vue';
import { localize, localized } from '../../content/playground-content';
import { defineSpecimen } from './lab-specimen-config';
import { disabled, radius } from './shared';

/** Editable wall time with a separate draft while the wheels are open. */
export const timePicker = defineSpecimen<
  Pick<TimePickerProps, 'disabled' | 'readonly' | 'placeholder' | 'radius'>,
  { value: string }
>()({
  initialProps: { disabled: false, readonly: false, placeholder: 'HH:mm' },
  initialState: () => ({ value: '09:35' }),
  controls: {
    props: {
      disabled,
      readonly: { kind: 'boolean', label: localized('Read-only', '只读') },
      radius,
      placeholder: { kind: 'text', label: localized('Placeholder', '占位文本') },
    },
  },
  render: ({ props, state, setState, locale }) =>
    h('div', { class: 'mx-auto w-full max-w-container-sm' }, [
      h(UiTimePicker, {
        ...props,
        modelValue: state.value,
        name: 'specimen-time',
        ariaLabel: localize(localized('Start time', '开始时间'), locale),
        adjustLabel: localize(localized('Adjust start time', '调整开始时间'), locale),
        hourLabel: localize(localized('Hour', '小时'), locale),
        minuteLabel: localize(localized('Minute', '分钟'), locale),
        cancelLabel: localize(localized('Cancel', '取消'), locale),
        confirmLabel: localize(localized('Done', '完成'), locale),
        'onUpdate:modelValue': (value: string) => setState('value', value),
      }),
    ]),
});
