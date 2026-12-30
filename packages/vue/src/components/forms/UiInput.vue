<script setup lang="ts">
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, onBeforeUpdate, ref, useAttrs } from 'vue';
import type { InputProps } from '../../types';
import InputEditor from '../motion/InputEditor.vue';
import { resolveAriaInvalid } from './form-control';

const fieldSurfaceClass = getSurfaceClass('auto', 'field');

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<InputProps>(), {
  validation: 'none',
  disabled: false,
  readonly: false,
  incrementLabel: 'Increase value',
  decrementLabel: 'Decrease value',
});
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const attrs = useAttrs();
const numberInput = ref<HTMLInputElement>();
const composing = ref(false);
const isNumber = computed(() => attrs.type === 'number');
const forwardedAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    value: _value,
    'aria-invalid': _ariaInvalid,
    'data-neoverse-material': _material,
    ...rest
  } = attrs;
  return rest;
});
const ariaInvalid = computed(() => resolveAriaInvalid(attrs['aria-invalid'], props.validation));
// An input and its change can arrive before Vue applies the parent's controlled value.
let pendingEdit: string | undefined;
onBeforeUpdate(() => {
  pendingEdit = undefined;
});
const value = computed({
  get: () => props.modelValue ?? '',
  set: (next: string | number) => {
    const text = String(next);
    if (text === (pendingEdit ?? String(props.modelValue ?? ''))) return;
    pendingEdit = text;
    emit('update:modelValue', text);
  },
});

function onEdit(event: Event) {
  if (composing.value || props.disabled || props.readonly) return;
  value.value = (event.currentTarget as HTMLInputElement).value;
}

function stepValue(direction: number) {
  const input = numberInput.value;
  if (!input || input.disabled || input.readOnly) return;
  const previous = input.value;
  if (input.step === 'any') {
    const next = Number(((input.valueAsNumber || 0) + direction).toPrecision(12));
    input.valueAsNumber = Math.min(
      input.max === '' ? Infinity : Number(input.max),
      Math.max(input.min === '' ? -Infinity : Number(input.min), next),
    );
  } else if (direction > 0) {
    input.stepUp();
  } else {
    input.stepDown();
  }
  input.dataset.neoverseFocusOrigin = 'pointer';
  input.focus({ preventScroll: true });
  if (input.value !== previous) {
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function onPointerDown(event: PointerEvent) {
  (event.currentTarget as HTMLElement).dataset.neoverseFocusOrigin = 'pointer';
}

function onBlur(event: FocusEvent) {
  delete (event.currentTarget as HTMLElement).dataset.neoverseFocusOrigin;
}
</script>

<template>
  <span
    v-if="isNumber"
    class="ui-input-number"
    :data-ui-radius="props.radius"
    :data-neoverse-material="attrs['data-neoverse-material']"
  >
    <InputEditor v-slot="{ events }">
      <input
        ref="numberInput"
        v-on="events"
        @change="onEdit"
        v-bind="forwardedAttrs"
        class="ui-input"
        data-neoverse-size-motion
        :class="[fieldSurfaceClass, attrs.class]"
        :style="attrs.style"
        :value="props.modelValue"
        :disabled="props.disabled"
        :readonly="props.readonly"
        :data-validation="props.validation"
        :aria-invalid="ariaInvalid"
        @input="onEdit"
        @pointerdown="onPointerDown"
        @blur="onBlur"
      >
    </InputEditor>
    <span class="ui-input-number__steps">
      <button
        v-for="direction in [1, -1]"
        :key="direction"
        class="ui-input-number__step"
        type="button"
        tabindex="-1"
        :aria-label="direction > 0 ? props.incrementLabel : props.decrementLabel"
        :title="direction > 0 ? props.incrementLabel : props.decrementLabel"
        :disabled="props.disabled || props.readonly"
        @mousedown.prevent
        @click.prevent="stepValue(direction)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" class="ui-input-number__indicator">
          <path :d="direction > 0 ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'" />
        </svg>
      </button>
    </span>
  </span>
  <InputEditor
    v-else
    v-slot="{ events }"
    class="ui-input-shell"
    :data-ui-radius="props.radius"
    :data-neoverse-material="attrs['data-neoverse-material']"
  >
    <input
      v-model="value"
      v-on="events"
      @change="onEdit"
      v-bind="forwardedAttrs"
      class="ui-input"
      data-neoverse-size-motion
      :class="[fieldSurfaceClass, attrs.class]"
      :style="attrs.style"
      :disabled="props.disabled"
      :readonly="props.readonly"
      :data-validation="props.validation"
      :aria-invalid="ariaInvalid"
      @input.capture="onEdit"
      @compositionstart="composing = true"
      @compositionend="composing = false"
      @pointerdown="onPointerDown"
      @blur="onBlur"
    >
  </InputEditor>
</template>
