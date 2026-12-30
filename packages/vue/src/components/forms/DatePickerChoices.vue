<script setup lang="ts">
import {
  bindElementScrollbars,
  type CalendarChoice,
  type CalendarPickerPart,
  focusCalendarChoice,
  navigateCalendarChoices,
} from '@neoverse-ui/overlay-runtime';
import { computed, onMounted, ref, watchPostEffect } from 'vue';
import UiButton from '../actions/UiButton.vue';

const props = defineProps<{
  part: CalendarPickerPart;
  label: string;
  options: readonly CalendarChoice[];
  value: number;
}>();
const emit = defineEmits<{ choice: [value: number, source: HTMLButtonElement] }>();
const list = ref<HTMLElement | null>(null);
const active = computed(() =>
  props.options.some((option) => !option.disabled && option.value === props.value)
    ? props.value
    : props.options.find((option) => !option.disabled)?.value,
);
watchPostEffect((onCleanup) => {
  if (list.value) onCleanup(bindElementScrollbars(list.value, 'vertical'));
});
onMounted(() => focusCalendarChoice(list.value));
</script>

<template>
  <section
    ref="list"
    class="ui-date-picker__choices"
    :data-calendar-choices="props.part"
    :aria-label="props.label"
    @keydown="list && navigateCalendarChoices($event, list)"
  >
    <UiButton
      v-for="option in props.options"
      :key="option.value"
      size="sm"
      variant="ghost"
      :aria-pressed="option.value === props.value"
      :tabindex="option.value === active ? 0 : -1"
      :disabled="option.disabled ?? false"
      @click="emit('choice', option.value, $event.currentTarget as HTMLButtonElement)"
    >
      {{ option.label }}
    </UiButton>
  </section>
</template>
