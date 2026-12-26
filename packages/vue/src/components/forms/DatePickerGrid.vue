<script setup lang="ts">
import { observePresenceExit, prefersReducedMotion } from '@neoverse-ui/motion';
import { ref, shallowRef, watch } from 'vue';

interface CalendarDayCell {
  iso: string;
  day: number;
  label: string;
  selected: boolean;
  today: boolean;
  disabled: boolean;
  outside: boolean;
}

const props = defineProps<{
  dialogId: string;
  activeIso: string;
  open: boolean;
  monthIndex: number;
  weekdayLabels: readonly string[];
  cells: readonly CalendarDayCell[];
}>();
const emit = defineEmits<{
  gridKeydown: [event: KeyboardEvent];
  select: [iso: string];
  focusDay: [iso: string];
}>();

const slide = ref<'slide-start' | 'slide-end'>();
const previous = shallowRef<readonly CalendarDayCell[]>();
const departure = ref<HTMLElement | null>(null);
watch(
  [() => props.open, () => props.monthIndex, () => props.cells],
  ([open, month], [wasOpen, lastMonth, lastCells]) => {
    if (!open || !wasOpen || prefersReducedMotion()) {
      slide.value = undefined;
      previous.value = undefined;
    } else if (month !== lastMonth) {
      slide.value = month > lastMonth ? 'slide-start' : 'slide-end';
      previous.value = lastCells;
    }
  },
);
watch(
  departure,
  (node, _, onCleanup) => {
    if (!node) return;
    const stop = observePresenceExit(node, () => {
      previous.value = undefined;
    });
    if (stop) onCleanup(stop);
  },
  { flush: 'post' },
);
</script>

<template>
  <table class="ui-date-picker__grid" @keydown="emit('gridKeydown', $event)">
    <thead>
      <tr>
        <th
          v-for="(label, index) in weekdayLabels"
          :key="`${label}-${index}`"
          class="ui-date-picker__weekday"
          scope="col"
        >
          {{ label }}
        </th>
      </tr>
    </thead>
    <tbody :key="monthIndex" :class="slide && 'nv-appear'" :data-neoverse-motion="slide">
      <tr v-for="week in 6" :key="cells[(week - 1) * 7]?.iso ?? week">
        <td v-for="cell in cells.slice((week - 1) * 7, week * 7)" :key="cell.iso">
          <button
            :id="`${dialogId}-day-${cell.iso}`"
            class="ui-date-picker__day"
            type="button"
            :tabindex="cell.iso === activeIso ? 0 : -1"
            :aria-label="cell.label"
            :aria-pressed="cell.selected"
            :aria-current="cell.today ? 'date' : undefined"
            :data-outside="cell.outside ? '' : undefined"
            :data-today="cell.today ? '' : undefined"
            :data-selected="cell.selected ? '' : undefined"
            :disabled="cell.disabled"
            @click="emit('select', cell.iso)"
            @focus="emit('focusDay', cell.iso)"
          >
            {{ cell.day }}
          </button>
        </td>
      </tr>
    </tbody>
  </table>
  <div
    v-if="previous"
    :key="previous[0]?.iso"
    ref="departure"
    class="ui-date-picker__departure nv-vanish"
    :data-neoverse-motion="slide === 'slide-start' ? 'slide-end' : 'slide-start'"
    aria-hidden="true"
    inert
  >
    <span
      v-for="cell in previous"
      :key="cell.iso"
      class="ui-date-picker__day"
      :data-outside="cell.outside ? '' : undefined"
      :data-today="cell.today ? '' : undefined"
      :data-selected="cell.selected ? '' : undefined"
      :data-disabled="cell.disabled ? '' : undefined"
      >{{
        cell.day
      }}</span
    >
  </div>
</template>
