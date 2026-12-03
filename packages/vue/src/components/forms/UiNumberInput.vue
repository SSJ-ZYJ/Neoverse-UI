<script setup lang="ts">
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, ref, watch } from 'vue';
import type { NumberInputProps } from '../../types';
import { resolveAriaInvalid } from './form-control';

const fieldSurfaceClass = getSurfaceClass('auto', 'field');

const props = withDefaults(defineProps<NumberInputProps>(), {
  validation: 'none',
  disabled: false,
  readonly: false,
  step: 1,
  incrementLabel: 'Increase value',
  decrementLabel: 'Decrease value',
});
const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>();
const inputElement = ref<HTMLInputElement>();
const draft = ref('');
const composing = ref(false);
const invalidDraft = ref(false);

function format(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  return props.precision === undefined ? String(value) : value.toFixed(props.precision);
}

function parse(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === '' || trimmed === '-' || trimmed.endsWith('.')) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

function round(value: number): number {
  if (props.precision === undefined) return value;
  return Number(value.toFixed(props.precision));
}

function clamp(value: number): number {
  let next = value;
  if (Number.isFinite(props.min) && next < (props.min as number)) next = props.min as number;
  if (Number.isFinite(props.max) && next > (props.max as number)) next = props.max as number;
  return round(next);
}

const ariaInvalid = computed(
  () => resolveAriaInvalid(undefined, props.validation) || invalidDraft.value,
);
const valueNow = computed(() => {
  const parsed = parse(draft.value);
  return parsed === null ? undefined : parsed;
});

watch(
  () => props.modelValue,
  (value) => {
    if (composing.value) return;
    draft.value = format(value);
    invalidDraft.value = false;
  },
  { immediate: true },
);

function onInput(event: Event) {
  if (composing.value) return;
  draft.value = (event.currentTarget as HTMLInputElement).value;
  const parsed = parse(draft.value);
  invalidDraft.value = parsed === null && draft.value.trim() !== '';
  if (parsed !== null && !props.disabled && !props.readonly) emit('update:modelValue', parsed);
}

function commit() {
  if (props.disabled || props.readonly) return;
  const parsed = parse(draft.value);
  if (parsed === null) {
    draft.value = format(props.modelValue);
    invalidDraft.value = false;
    return;
  }
  const next = clamp(parsed);
  invalidDraft.value = false;
  draft.value = format(next);
  if (next !== props.modelValue) emit('update:modelValue', next);
}

function stepBy(direction: number) {
  if (props.disabled || props.readonly) return;
  const base = parse(draft.value) ?? props.modelValue ?? props.min ?? 0;
  const next = clamp(base + direction * (props.step as number));
  draft.value = format(next);
  invalidDraft.value = false;
  if (next !== props.modelValue) emit('update:modelValue', next);
  inputElement.value?.focus({ preventScroll: true });
}

function onPointerDown(event: PointerEvent) {
  (event.currentTarget as HTMLElement).dataset.neoverseFocusOrigin = 'pointer';
}

function stepFromPointer(direction: number) {
  const input = inputElement.value;
  // Stepping is a pointer gesture even though focus stays in the field.
  if (input) input.dataset.neoverseFocusOrigin = 'pointer';
  stepBy(direction);
}

function onBlur(event: FocusEvent) {
  delete (event.currentTarget as HTMLElement).dataset.neoverseFocusOrigin;
  commit();
}

function onKeydown(event: KeyboardEvent) {
  if (props.disabled) return;
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    if (props.readonly) return;
    event.preventDefault();
    stepBy(event.key === 'ArrowUp' ? 1 : -1);
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    commit();
    return;
  }
  if (event.key === 'Escape' && !props.readonly) {
    draft.value = format(props.modelValue);
    invalidDraft.value = false;
  }
}
</script>

<template>
  <div
    class="ui-input-number"
    :data-disabled="props.disabled ? '' : undefined"
    :data-readonly="props.readonly ? '' : undefined"
  >
    <input
      ref="inputElement"
      class="ui-input"
      data-neoverse-size-motion
      :class="fieldSurfaceClass"
      type="text"
      inputmode="decimal"
      autocomplete="off"
      role="spinbutton"
      :value="draft"
      :name="props.name"
      :placeholder="props.placeholder"
      :disabled="props.disabled"
      :readonly="props.readonly"
      :aria-label="props.ariaLabel"
      :aria-valuenow="valueNow"
      :aria-valuemin="Number.isFinite(props.min) ? props.min : undefined"
      :aria-valuemax="Number.isFinite(props.max) ? props.max : undefined"
      :aria-invalid="ariaInvalid"
      :data-validation="props.validation"
      @input="onInput"
      @blur="onBlur"
      @pointerdown="onPointerDown"
      @keydown="onKeydown"
      @compositionstart="composing = true"
      @compositionend="
        composing = false;
        onInput($event);
      "
    >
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
        @click.prevent="stepFromPointer(direction)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" class="ui-input-number__indicator">
          <path :d="direction > 0 ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'" />
        </svg>
      </button>
    </span>
  </div>
</template>
