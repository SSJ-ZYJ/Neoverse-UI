<script setup lang="ts">
import {
  bindTimeWheels,
  normalizeTimeInput,
  parseTimeInput,
  timeColumns,
} from '@neoverse-ui/overlay-runtime';
import { computed, ref, useId, watch } from 'vue';
import type { TimePickerProps } from '../../types';
import UiButton from '../actions/UiButton.vue';
import UiPopover from '../overlays/UiPopover.vue';
import UiInput from './UiInput.vue';
import UiInputGroup from './UiInputGroup.vue';

const props = withDefaults(defineProps<TimePickerProps>(), {
  modelValue: '',
  placeholder: 'HH:mm',
  ariaLabel: 'Time',
  hourLabel: 'Hour',
  minuteLabel: 'Minute',
  cancelLabel: 'Cancel',
  confirmLabel: 'Done',
  validation: 'none',
});
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const id = useId();
const wheels = ref<HTMLElement>();
const icon = ref<SVGElement>();
const editing = ref(false);
const draft = ref<ReturnType<typeof parseTimeInput>>(null);
const locked = computed(() => props.disabled || props.readonly);
const adjust = computed(() => props.adjustLabel ?? `Adjust ${props.ariaLabel}`);
const validation = computed(() => {
  if (editing.value && props.validation === 'error') return 'none';
  if (!editing.value && props.modelValue && !parseTimeInput(props.modelValue)) return 'error';
  return props.validation;
});

watch([locked, () => props.modelValue], () => {
  draft.value = null;
});
watch(wheels, (group, _, cleanup) => {
  if (!group) return;
  cleanup(
    bindTimeWheels(group, (unit, value) => {
      if (draft.value) draft.value[unit] = value;
    }),
  );
});

function toggle(open: boolean) {
  draft.value =
    open && !locked.value ? (parseTimeInput(props.modelValue) ?? { hour: 0, minute: 0 }) : null;
}

function close() {
  icon.value?.closest('button')?.focus({ preventScroll: true });
  draft.value = null;
}

function confirm() {
  if (!draft.value || locked.value) return;
  const { hour, minute } = draft.value;
  emit('update:modelValue', `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
  close();
}

function focus(event: FocusEvent) {
  editing.value = true;
  if (event.target instanceof HTMLInputElement) event.target.select();
}
</script>

<template>
  <UiInputGroup
    class="ui-time-picker"
    :radius="props.radius"
    :aria-label="ariaLabel"
    :disabled="disabled"
    :validation="validation"
  >
    <UiInput
      :id="inputId"
      :name="name"
      :model-value="modelValue"
      :disabled="disabled"
      :readonly="readonly"
      :validation="validation"
      :aria-label="ariaLabel"
      inputmode="numeric"
      autocomplete="off"
      maxlength="5"
      pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
      :placeholder="placeholder"
      @focus="focus"
      @blur="editing = false"
      @update:model-value="emit('update:modelValue', normalizeTimeInput($event))"
    />
    <UiPopover
      class="ui-time-picker__trigger"
      :open="draft !== null"
      :disabled="locked"
      :aria-label="adjust"
      placement="bottom-end"
      trigger-size="sm"
      trigger-variant="ghost"
      @update:open="toggle"
    >
      <template #trigger>
        <svg
          ref="icon"
          role="img"
          :aria-label="adjust"
          class="ui-time-picker__icon"
          viewBox="0 0 24 24"
        >
          <title>{{ adjust }}</title>
          <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2" />
        </svg>
      </template>
      <div v-if="draft" class="ui-time-picker__panel">
        <div class="ui-time-picker__labels" aria-hidden="true">
          <span>{{ hourLabel }}</span><span>{{ minuteLabel }}</span>
        </div>
        <div ref="wheels" class="ui-time-picker__wheels">
          <div
            v-for="{ unit, rows } in timeColumns"
            :key="unit"
            class="ui-time-picker__wheel"
            role="listbox"
            @keydown.enter.prevent="confirm"
            @keydown.esc.prevent="close"
            tabindex="0"
            :data-time-unit="unit"
            :aria-label="unit === 'hour' ? hourLabel : minuteLabel"
            :aria-activedescendant="`${id}-${unit}-${draft[unit]}`"
          >
            <div
              v-for="{ value, label, index, primary } in rows"
              :id="primary ? `${id}-${unit}-${value}` : undefined"
              :key="index"
              class="ui-time-picker__option"
              :role="primary ? 'option' : undefined"
              :aria-hidden="primary ? undefined : true"
              :tabindex="primary ? -1 : undefined"
              :aria-selected="primary ? draft[unit] === value : undefined"
            >
              {{ label }}
            </div>
          </div>
        </div>
        <div class="ui-time-picker__actions">
          <UiButton type="button" variant="ghost" size="sm" @click="close">{{
            cancelLabel
          }}</UiButton>
          <UiButton type="button" size="sm" @click="confirm">{{ confirmLabel }}</UiButton>
        </div>
      </div>
    </UiPopover>
  </UiInputGroup>
</template>
