<script setup lang="ts">
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, nextTick, ref, useAttrs, watch } from 'vue';
import type { NumberInputProps } from '../../types';
import InputEditor from '../motion/InputEditor.vue';
import { resolveAriaInvalid } from './form-control';

const fieldSurfaceClass = getSurfaceClass('auto', 'field');

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<NumberInputProps>(), {
  validation: 'none',
  disabled: false,
  readonly: false,
  step: 1,
  incrementLabel: 'Increase value',
  decrementLabel: 'Decrease value',
});
const emit = defineEmits<{
  'update:modelValue': [value: number | null];
  'update:draft': [raw: string];
}>();
const attrs = useAttrs();
const inputElement = ref<HTMLInputElement>();
const localDraft = ref('');
const controlled = computed(() => props.draft !== undefined);
const draft = computed(() => props.draft ?? localDraft.value);
const composing = ref(false);

function shellAttrs() {
  if (!controlled.value) return attrs;
  return {
    class: attrs.class,
    style: attrs.style,
    'data-neoverse-material': attrs['data-neoverse-material'],
  };
}

function inputAttrs() {
  if (!controlled.value) return;
  const { class: _class, style: _style, 'data-neoverse-material': _material, ...rest } = attrs;
  return rest;
}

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

function validate(raw: string): number | null {
  const value = parse(raw);
  if (
    value === null ||
    (props.min !== undefined && value < props.min) ||
    (props.max !== undefined && value > props.max) ||
    props.validateDraft?.(raw, value) === false
  ) {
    return null;
  }
  return value;
}

function updateDraft(raw: string) {
  emit('update:draft', raw);
  emit('update:modelValue', validate(raw));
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

const valueNow = computed(() => (controlled.value ? validate(draft.value) : parse(draft.value)));
const invalidDraft = computed(
  () => valueNow.value === null && (controlled.value || draft.value.trim() !== ''),
);

watch(
  [() => props.modelValue, controlled],
  ([value, strict]) => {
    if (!strict && !composing.value) localDraft.value = format(value);
  },
  { immediate: true },
);

function onInput(event: Event) {
  if (composing.value) return;
  const input = event.currentTarget as HTMLInputElement;
  if (controlled.value) {
    if (!props.disabled && !props.readonly) updateDraft(input.value);
    // A rejected edit need not trigger a parent render.
    void nextTick(() => {
      if (input.value !== draft.value && !composing.value) input.value = draft.value;
    });
    return;
  }
  localDraft.value = input.value;
  const parsed = valueNow.value;
  if (parsed !== null && !props.disabled && !props.readonly) emit('update:modelValue', parsed);
}

function commit() {
  if (controlled.value || props.disabled || props.readonly) return;
  const parsed = valueNow.value;
  if (parsed === null) {
    localDraft.value = format(props.modelValue);
    return;
  }
  const next = clamp(parsed);
  localDraft.value = format(next);
  if (next !== props.modelValue) emit('update:modelValue', next);
}

function stepBy(direction: number) {
  if (props.disabled || props.readonly) return;
  const base = parse(draft.value) ?? props.modelValue ?? props.min ?? 0;
  const next = clamp(base + direction * (props.step as number));
  const raw = format(next);
  if (controlled.value) {
    if (raw !== draft.value) updateDraft(raw);
  } else {
    localDraft.value = raw;
    if (next !== props.modelValue) emit('update:modelValue', next);
  }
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
  if (props.disabled || event.isComposing || composing.value) return;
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
    const raw = format(props.modelValue);
    if (!controlled.value) localDraft.value = raw;
    else if (raw !== draft.value) updateDraft(raw);
  }
}
</script>

<template>
  <div
    v-bind="shellAttrs()"
    class="ui-input-number"
    :data-ui-radius="props.radius"
    :data-disabled="props.disabled ? '' : undefined"
    :data-readonly="props.readonly ? '' : undefined"
  >
    <InputEditor v-slot="{ events }">
      <input
        ref="inputElement"
        v-on="events"
        class="ui-input"
        data-neoverse-size-motion
        :class="fieldSurfaceClass"
        inputmode="decimal"
        autocomplete="off"
        v-bind="inputAttrs()"
        type="text"
        role="spinbutton"
        :value="draft"
        :name="props.name"
        :placeholder="props.placeholder"
        :disabled="props.disabled"
        :readonly="props.readonly"
        :aria-label="props.ariaLabel"
        :aria-valuenow="valueNow ?? undefined"
        :aria-valuemin="Number.isFinite(props.min) ? props.min : undefined"
        :aria-valuemax="Number.isFinite(props.max) ? props.max : undefined"
        :aria-invalid="resolveAriaInvalid(attrs['aria-invalid'], props.validation) ?? invalidDraft"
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
        @click.prevent="stepFromPointer(direction)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" class="ui-input-number__indicator">
          <path :d="direction > 0 ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'" />
        </svg>
      </button>
    </span>
  </div>
</template>
