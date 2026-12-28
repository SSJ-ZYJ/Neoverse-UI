<script setup lang="ts">
import { computed } from 'vue';
import type { SliderProps, SliderValue } from '../../types';

const props = withDefaults(defineProps<SliderProps>(), {
  min: 0,
  max: 100,
  step: 1,
  orientation: 'horizontal',
  validation: 'none',
  disabled: false,
  readonly: false,
  showTicks: false,
  showValue: false,
  rangeStartLabel: 'Minimum',
  rangeEndLabel: 'Maximum',
});
const emit = defineEmits<{
  'update:modelValue': [value: SliderValue];
  change: [value: SliderValue];
}>();

const isRange = computed(() => Array.isArray(props.modelValue));
const inputLabel = computed(() => props.ariaLabel ?? props.label);
const startInputLabel = computed(() =>
  isRange.value
    ? inputLabel.value
      ? `${inputLabel.value} ${props.rangeStartLabel}`
      : props.rangeStartLabel
    : (inputLabel.value ?? (props.inputId ? undefined : 'Value')),
);
const lowerBound = computed(() => (Number.isFinite(props.min) ? props.min : 0));
const upperBound = computed(() =>
  Number.isFinite(props.max) && props.max > lowerBound.value ? props.max : lowerBound.value + 100,
);
const stepSize = computed(() => {
  if (props.step === 'any') return 'any';
  return Number.isFinite(props.step) && props.step > 0 ? props.step : 1;
});
const stepPrecision = computed(() => {
  const text = String(stepSize.value);
  return text.includes('.') ? Math.min(6, text.split('.')[1]?.length ?? 0) : 0;
});

function clamp(value: number): number {
  return Math.min(upperBound.value, Math.max(lowerBound.value, value));
}

function quantize(value: number): number {
  if (stepSize.value === 'any') return clamp(value);
  const stepped =
    lowerBound.value + Math.round((value - lowerBound.value) / stepSize.value) * stepSize.value;
  return Number(clamp(stepped).toFixed(stepPrecision.value));
}

function percent(value: number): number {
  return ((clamp(value) - lowerBound.value) / (upperBound.value - lowerBound.value)) * 100;
}

const singleValue = computed(() => {
  const raw = typeof props.modelValue === 'number' ? props.modelValue : lowerBound.value;
  return Number.isFinite(raw) ? clamp(raw) : lowerBound.value;
});
const rangeValues = computed<[number, number]>(() => {
  const tuple = Array.isArray(props.modelValue) ? props.modelValue : undefined;
  const firstRaw = tuple?.[0] ?? lowerBound.value;
  const secondRaw = tuple?.[1] ?? upperBound.value;
  const first =
    typeof firstRaw === 'number' && Number.isFinite(firstRaw) ? clamp(firstRaw) : lowerBound.value;
  const second =
    typeof secondRaw === 'number' && Number.isFinite(secondRaw)
      ? clamp(secondRaw)
      : upperBound.value;
  return first <= second ? [first, second] : [second, first];
});

const fillStart = computed(() => (isRange.value ? percent(rangeValues.value[0]) : 0));
const fillWidth = computed(() =>
  isRange.value
    ? percent(rangeValues.value[1]) - percent(rangeValues.value[0])
    : percent(singleValue.value),
);
const ticks = computed(() => {
  if (!props.showTicks || stepSize.value === 'any') return [];
  const intervals = Math.floor((upperBound.value - lowerBound.value) / stepSize.value);
  const count = Math.min(24, Math.max(1, intervals));
  return Array.from({ length: count + 1 }, (_, index) => ({
    value: lowerBound.value + (index / count) * (upperBound.value - lowerBound.value),
    percent: (index / count) * 100,
  }));
});

function inputValue(index: 0 | 1): number {
  return isRange.value ? rangeValues.value[index] : singleValue.value;
}

function onInput(index: 0 | 1, event: Event) {
  const input = event.currentTarget as HTMLInputElement;
  const next = quantize(Number(input.value));
  if (props.disabled || props.readonly) {
    input.value = String(inputValue(index));
    return;
  }
  if (!Number.isFinite(next)) return;
  if (!isRange.value) {
    emit('update:modelValue', next);
    return;
  }
  const [start, end] = rangeValues.value;
  const value: [number, number] =
    index === 0 ? [Math.min(next, end), end] : [start, Math.max(next, start)];
  emit('update:modelValue', value);
}

function onChange(index: 0 | 1, event: Event) {
  if (props.disabled || props.readonly) return;
  const input = event.currentTarget as HTMLInputElement;
  const value = quantize(Number(input.value));
  input.value = String(inputValue(index));
  if (!Number.isFinite(value)) return;
  if (!isRange.value) {
    emit('change', value);
    return;
  }
  const [start, end] = rangeValues.value;
  emit('change', index === 0 ? [Math.min(value, end), end] : [start, Math.max(value, start)]);
}

function onKeyDown(event: KeyboardEvent) {
  if (props.readonly && /^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(event.key)) {
    event.preventDefault();
  }
}
</script>

<template>
  <div
    class="ui-slider"
    :data-orientation="props.orientation"
    :data-range="isRange ? '' : undefined"
    :data-disabled="props.disabled ? '' : undefined"
    :data-readonly="props.readonly ? '' : undefined"
    :data-validation="props.validation"
  >
    <div v-if="props.label || props.showValue" class="ui-slider__header">
      <span v-if="props.label" class="ui-slider__label">{{ props.label }}</span>
      <!-- Patch a text node while dragging instead of replacing the span's children. -->
      <span v-if="props.showValue" class="ui-slider__readout">
        <template v-if="isRange">{{ rangeValues[0] }} – {{ rangeValues[1] }}</template>
        <template v-else>{{ singleValue }}</template>
      </span>
    </div>

    <div class="ui-slider__body">
      <div class="ui-slider__control">
        <div class="ui-slider__rail" aria-hidden="true">
          <div
            class="ui-slider__fill"
            :style="{
              '--ui-slider-fill-start': `${fillStart}%`,
              '--ui-slider-fill-span': fillWidth / 100,
            }"
          ></div>
        </div>

        <input
          :id="props.inputId"
          class="ui-slider__input"
          type="range"
          :min="lowerBound"
          :max="upperBound"
          :step="stepSize"
          :value="inputValue(0)"
          :name="props.name"
          :disabled="props.disabled"
          :aria-label="startInputLabel"
          :aria-valuetext="isRange ? undefined : props.ariaValueText"
          :aria-orientation="props.orientation"
          :aria-readonly="props.readonly ? 'true' : undefined"
          :aria-invalid="props.validation === 'error' ? 'true' : undefined"
          @input="onInput(0, $event)"
          @change="onChange(0, $event)"
          @keydown="onKeyDown"
        >

        <input
          v-if="isRange"
          :id="props.inputId ? `${props.inputId}-end` : undefined"
          class="ui-slider__input"
          type="range"
          :min="lowerBound"
          :max="upperBound"
          :step="stepSize"
          :value="inputValue(1)"
          :name="props.name ? `${props.name}-end` : undefined"
          :disabled="props.disabled"
          :aria-label="inputLabel ? `${inputLabel} ${props.rangeEndLabel}` : props.rangeEndLabel"
          :aria-orientation="props.orientation"
          :aria-readonly="props.readonly ? 'true' : undefined"
          :aria-invalid="props.validation === 'error' ? 'true' : undefined"
          @input="onInput(1, $event)"
          @change="onChange(1, $event)"
          @keydown="onKeyDown"
        >

        <div v-if="ticks.length > 0" class="ui-slider__ticks" aria-hidden="true">
          <span
            v-for="tick in ticks"
            :key="tick.value"
            class="ui-slider__tick"
            :style="{ insetInlineStart: `${tick.percent}%` }"
          ></span>
        </div>
      </div>
    </div>
  </div>
</template>
