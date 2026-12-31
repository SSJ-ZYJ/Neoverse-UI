<script setup lang="ts">
import { computed, nextTick, ref, useAttrs } from 'vue';
import type { FormControlValue, RadioGroupProps } from '../../types';
import { resolveAriaInvalid } from './form-control';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<RadioGroupProps>(), {
  validation: 'none',
  disabled: false,
  readonly: false,
});
const emit = defineEmits<{ 'update:modelValue': [value: FormControlValue] }>();
const attrs = useAttrs();
const groupRef = ref<HTMLDivElement | null>(null);
const forwardedAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    'aria-label': _ariaLabel,
    'aria-invalid': _ariaInvalid,
    ...rest
  } = attrs;
  return rest;
});
const ariaInvalid = computed(() => resolveAriaInvalid(attrs['aria-invalid'], props.validation));
const ariaLabel = computed(() => props.ariaLabel ?? (attrs['aria-label'] as string | undefined));

function isSelected(value: FormControlValue): boolean {
  return String(value) === String(props.modelValue ?? '');
}

function onOptionClick(event: MouseEvent) {
  if (props.readonly) event.preventDefault();
}

function onOptionChange(value: FormControlValue, event: Event) {
  if (props.readonly || !(event.currentTarget as HTMLInputElement).checked) return;
  emit('update:modelValue', value);
  // A bare :checked binding cannot roll the native radios back when the parent rejects the update.
  void nextTick().then(() => {
    const root = groupRef.value;
    if (root === null) return;
    for (const [index, input] of Array.from(
      root.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
    ).entries()) {
      const option = props.options[index];
      input.checked = option !== undefined && isSelected(option.value);
    }
  });
}
</script>

<template>
  <div
    ref="groupRef"
    v-bind="forwardedAttrs"
    class="ui-radio-group"
    data-neoverse-size-motion
    :class="attrs.class"
    :style="attrs.style"
    role="radiogroup"
    :aria-label="ariaLabel"
    :aria-disabled="props.disabled || props.readonly || undefined"
    :aria-invalid="ariaInvalid"
    :data-validation="props.validation"
    :data-disabled="props.disabled || undefined"
    :data-readonly="props.readonly || undefined"
  >
    <label
      v-for="option in props.options"
      :key="String(option.value)"
      class="ui-choice ui-radio"
      :data-disabled="props.disabled || option.disabled || undefined"
      :data-readonly="props.readonly || undefined"
    >
      <input
        class="ui-choice__native"
        type="radio"
        :name="props.name"
        :value="option.value"
        :checked="isSelected(option.value)"
        :disabled="props.disabled || option.disabled"
        :aria-disabled="props.disabled || option.disabled || props.readonly || undefined"
        :aria-invalid="ariaInvalid"
        @click="onOptionClick"
        @change="onOptionChange(option.value, $event)"
      >
      <span class="ui-choice__control" aria-hidden="true">
        <span class="ui-choice__indicator" />
      </span>
      <span class="ui-choice__content">
        <span class="ui-choice__label" data-neoverse-size-motion-label="flow">
          {{ option.label }}
        </span>
        <span
          v-if="option.description"
          class="ui-choice__description"
          data-neoverse-size-motion-label="flow"
        >
          {{ option.description }}
        </span>
      </span>
    </label>
  </div>
</template>
