<script setup lang="ts">
import type { CalendarPickerPart } from '@neoverse-ui/overlay-runtime';
import UiButton from '../actions/UiButton.vue';

const props = defineProps<{
  year: string | number;
  month: string;
  part: CalendarPickerPart | null;
  previousDisabled: boolean;
  nextDisabled: boolean;
  controls: string;
  yearLabel: string;
  monthLabel: string;
  previousMonthLabel: string;
  nextMonthLabel: string;
}>();
const emit = defineEmits<{
  edit: [part: CalendarPickerPart];
  step: [delta: number];
}>();
</script>

<template>
  <div class="ui-date-picker__header">
    <button
      class="ui-date-picker__nav"
      type="button"
      :aria-label="props.previousMonthLabel"
      :title="props.previousMonthLabel"
      :disabled="props.previousDisabled"
      @click="emit('step', -1)"
    >
      <svg class="ui-date-picker__nav-glyph" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m15 6-6 6 6 6" />
      </svg>
    </button>
    <div class="ui-date-picker__period">
      <UiButton
        size="sm"
        :variant="props.part === 'year' ? 'primary' : 'ghost'"
        :aria-label="props.yearLabel"
        :aria-expanded="props.part === 'year'"
        :aria-controls="props.controls"
        @click="emit('edit', 'year')"
      >
        <span :key="props.year" class="nv-appear" data-neoverse-motion="fade">{{
          props.year
        }}</span>
      </UiButton>
      <UiButton
        size="sm"
        :variant="props.part === 'month' ? 'primary' : 'ghost'"
        :aria-label="props.monthLabel"
        :aria-expanded="props.part === 'month'"
        :aria-controls="props.controls"
        @click="emit('edit', 'month')"
      >
        <span :key="props.month" class="nv-appear" data-neoverse-motion="fade">{{
          props.month
        }}</span>
      </UiButton>
    </div>
    <button
      class="ui-date-picker__nav"
      type="button"
      :aria-label="props.nextMonthLabel"
      :title="props.nextMonthLabel"
      :disabled="props.nextDisabled"
      @click="emit('step', 1)"
    >
      <svg class="ui-date-picker__nav-glyph" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m9 6 6 6-6 6" />
      </svg>
    </button>
  </div>
</template>
