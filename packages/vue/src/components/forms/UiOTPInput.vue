<script setup lang="ts">
import { focusElement, markPointerModality } from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, nextTick, ref } from 'vue';
import type { OTPInputProps } from '../../types';
import InputEditor from '../motion/InputEditor.vue';

const fieldSurfaceClass = getSurfaceClass('auto', 'field');

const props = withDefaults(defineProps<OTPInputProps>(), {
  modelValue: '',
  length: 6,
  mode: 'numeric',
  groupSize: 0,
  separator: '',
  validation: 'none',
  disabled: false,
  readonly: false,
  digitLabel: 'Digit',
});
const emit = defineEmits<{
  'update:modelValue': [value: string];
  complete: [value: string];
}>();

const inputs = ref<Array<HTMLInputElement | undefined>>([]);
const cellCount = computed(() => Math.min(12, Math.max(1, Math.floor(props.length))));
const ariaLabel = computed(() => props.ariaLabel ?? 'Verification code');
const separated = computed(() => props.groupSize > 0 && props.separator.length > 0);

function sanitize(text: string): string {
  return props.mode === 'numeric' ? text.replace(/\D+/g, '') : text.replace(/[^0-9A-Za-z]+/g, '');
}

const digits = computed(() => {
  const characters = Array.from(sanitize(props.modelValue ?? '')).slice(0, cellCount.value);
  return Array.from({ length: cellCount.value }, (_, index) => characters[index] ?? '');
});

function setInput(element: unknown, index: number): void {
  inputs.value[index] = element instanceof HTMLInputElement ? element : undefined;
}

async function focusCell(index: number): Promise<void> {
  await nextTick();
  const target = inputs.value[Math.min(cellCount.value - 1, Math.max(0, index))];
  focusElement(target);
  target?.select();
}

function commit(nextDigits: readonly string[]): void {
  const value = nextDigits.join('').slice(0, cellCount.value);
  const wasComplete = digits.value.join('').length === cellCount.value;
  emit('update:modelValue', value);
  if (!wasComplete && value.length === cellCount.value) emit('complete', value);
}

function writeDigit(index: number, character: string): void {
  const next = [...digits.value];
  next[index] = character;
  commit(next);
}

function onInput(index: number, event: Event): void {
  if (props.disabled || props.readonly) return;
  const input = event.currentTarget as HTMLInputElement;
  const characters = Array.from(sanitize(input.value));
  if (characters.length > 1) {
    input.value = '';
    const next = [...digits.value];
    for (
      let offset = 0;
      offset < characters.length && index + offset < cellCount.value;
      offset += 1
    ) {
      next[index + offset] = characters[offset] ?? '';
    }
    commit(next);
    focusCell(index + characters.length);
    return;
  }
  input.value = characters.at(-1) ?? '';
  writeDigit(index, input.value);
  if (input.value !== '') focusCell(index + 1);
}

function onPaste(index: number, event: ClipboardEvent): void {
  if (props.disabled || props.readonly) return;
  const pasted = sanitize(event.clipboardData?.getData('text') ?? '');
  if (pasted === '') return;
  event.preventDefault();
  const next = [...digits.value];
  const characters = Array.from(pasted);
  for (
    let offset = 0;
    offset < characters.length && index + offset < cellCount.value;
    offset += 1
  ) {
    next[index + offset] = characters[offset] ?? '';
  }
  commit(next);
  focusCell(index + characters.length);
}

function onKeydown(index: number, event: KeyboardEvent): void {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    focusCell(index - 1);
    return;
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    focusCell(index + 1);
    return;
  }
  if (event.key === 'Home') {
    event.preventDefault();
    focusCell(0);
    return;
  }
  if (event.key === 'End') {
    event.preventDefault();
    focusCell(cellCount.value - 1);
    return;
  }
  if (event.key === 'Backspace' && digits.value[index] === '' && index > 0) {
    event.preventDefault();
    const next = [...digits.value];
    next[index - 1] = '';
    commit(next);
    focusCell(index - 1);
    return;
  }
  if (event.key === 'Delete' && !props.readonly) {
    event.preventDefault();
    writeDigit(index, '');
    return;
  }
  if (event.key === 'Enter' && digits.value.join('').length === cellCount.value) {
    emit('complete', digits.value.join(''));
  }
}

function onFocus(event: FocusEvent): void {
  (event.currentTarget as HTMLInputElement).select();
}

function onPointerDown(event: PointerEvent): void {
  const input = event.currentTarget as HTMLInputElement;
  markPointerModality(input.ownerDocument);
  input.dataset.neoverseFocusOrigin = 'pointer';
}

function onBlur(event: FocusEvent): void {
  delete (event.currentTarget as HTMLInputElement).dataset.neoverseFocusOrigin;
}
</script>

<template>
  <fieldset
    class="ui-otp"
    :data-ui-radius="props.radius"
    :aria-label="ariaLabel"
    :disabled="props.disabled"
    :data-disabled="props.disabled ? '' : undefined"
    :data-readonly="props.readonly ? '' : undefined"
    :data-validation="props.validation"
  >
    <template v-for="(digit, index) in digits" :key="index">
      <span
        v-if="separated && index > 0 && index % props.groupSize === 0"
        class="ui-otp__separator"
        aria-hidden="true"
        >{{
          props.separator
        }}</span
      >
      <InputEditor v-slot="{ bindInput }" centered>
        <input
          :ref="(element) => setInput(element, index)"
          v-bind="bindInput()"
          class="ui-input ui-otp__input"
          data-neoverse-size-motion
          :class="fieldSurfaceClass"
          type="text"
          :inputmode="props.mode === 'numeric' ? 'numeric' : 'text'"
          :pattern="props.mode === 'numeric' ? '[0-9]*' : undefined"
          maxlength="1"
          :autocomplete="index === 0 ? 'one-time-code' : 'off'"
          autocapitalize="off"
          spellcheck="false"
          :value="digit"
          :disabled="props.disabled"
          :readonly="props.readonly"
          :aria-label="`${ariaLabel} ${props.digitLabel} ${index + 1}`"
          :aria-invalid="props.validation === 'error' ? 'true' : undefined"
          @input="onInput(index, $event)"
          @paste="onPaste(index, $event)"
          @keydown="onKeydown(index, $event)"
          @focus="onFocus"
          @pointerdown="onPointerDown"
          @blur="onBlur"
        >
      </InputEditor>
    </template>
    <input v-if="props.name" type="hidden" :name="props.name" :value="digits.join('')">
  </fieldset>
</template>
