<script setup lang="ts">
import {
  type AnchoredOverlayOptions,
  focusElement,
  hideAnchoredOverlay,
  markPointerModality,
  resolveCalendarWeekStart,
  showAnchoredOverlay,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue';
import type { DatePickerProps } from '../../types';
import { resolveAriaInvalid } from './form-control';
import { useFormOverlayPortal } from './form-overlay-portal';

defineOptions({ inheritAttrs: false });

const fieldSurfaceClass = getSurfaceClass('auto', 'field');

const props = withDefaults(defineProps<DatePickerProps>(), {
  modelValue: null,
  validation: 'none',
  disabled: false,
  readonly: false,
  placeholder: 'Select a date',
  previousMonthLabel: 'Previous month',
  nextMonthLabel: 'Next month',
  todayLabel: 'Today',
  clearLabel: 'Clear date',
});
const emit = defineEmits<{
  'update:modelValue': [value: string | null];
  change: [value: string | null];
}>();

interface DateParts {
  year: number;
  month: number;
  day: number;
}

const attrs = useAttrs();
const fieldRef = ref<HTMLButtonElement | null>(null);
const popoverRef = ref<HTMLElement | null>(null);
// biome-ignore lint/correctness/noUnusedVariables: portalHost is the template ref.
const { portalHost, portalTarget, bind, release } = useFormOverlayPortal(popoverRef);
const open = ref(false);
const activeIso = ref('');
const view = ref({ year: new Date().getFullYear(), month: new Date().getMonth() });
const dialogId = `${useId()}-date-picker`;
const popoverSurfaceClass = getSurfaceClass('auto', 'overlay');

const blocked = computed(() => props.disabled || props.readonly);
const ariaInvalid = computed(() => resolveAriaInvalid(attrs['aria-invalid'], props.validation));
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, id: _id, ...rest } = attrs;
  return rest;
});

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function toIso(parts: DateParts): string {
  return `${parts.year}-${pad(parts.month + 1)}-${pad(parts.day)}`;
}

function parseIso(value: string | null | undefined): DateParts | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match === null) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
    return null;
  }
  return { year, month, day };
}

function partsFromDate(date: Date): DateParts {
  return { year: date.getFullYear(), month: date.getMonth(), day: date.getDate() };
}

function todayParts(): DateParts {
  return partsFromDate(new Date());
}

const selectedParts = computed(() => parseIso(props.modelValue));
const todayIso = computed(() => toIso(todayParts()));
const weekStart = computed(() => resolveCalendarWeekStart(props.firstDayOfWeek, props.locale));
const monthLabel = computed(() =>
  new Intl.DateTimeFormat(props.locale, { month: 'long', year: 'numeric' }).format(
    new Date(view.value.year, view.value.month, 1),
  ),
);
const fieldLabel = computed(() => {
  const parts = selectedParts.value;
  if (parts === null) return '';
  return new Intl.DateTimeFormat(props.locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(parts.year, parts.month, parts.day));
});
const weekdayLabels = computed(() => {
  const formatter = new Intl.DateTimeFormat(props.locale, { weekday: 'short' });
  return Array.from({ length: 7 }, (_, index) =>
    formatter.format(new Date(2024, 0, 7 + ((index + weekStart.value) % 7))),
  );
});
const cells = computed(() => {
  const first = new Date(view.value.year, view.value.month, 1);
  const offset = (first.getDay() - weekStart.value + 7) % 7;
  const start = new Date(view.value.year, view.value.month, 1 - offset);
  const dateFormatter = new Intl.DateTimeFormat(props.locale, { dateStyle: 'full' });
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    const parts = partsFromDate(date);
    const iso = toIso(parts);
    const outside = parts.month !== view.value.month;
    const before = props.min !== undefined && iso < props.min;
    const after = props.max !== undefined && iso > props.max;
    return {
      iso,
      day: parts.day,
      outside,
      disabled: before || after,
      today: iso === todayIso.value,
      selected: iso === props.modelValue,
      label: dateFormatter.format(date),
    };
  });
});
const todayDisabled = computed(
  () =>
    (props.min !== undefined && todayIso.value < props.min) ||
    (props.max !== undefined && todayIso.value > props.max),
);

function overlayOptions(): AnchoredOverlayOptions | undefined {
  const trigger = fieldRef.value;
  const overlay = popoverRef.value;
  if (trigger === null || overlay === null) return undefined;
  return {
    trigger,
    overlay,
    gapVariable: '--neoverse-date-picker-popover-gap',
    leftVariable: '--neoverse-date-picker-popover-left',
    topVariable: '--neoverse-date-picker-popover-top',
    placement: 'bottom-start',
    fallbackOpenClass: 'ui-overlay-panel--fallback-open',
    manual: true,
    topLayer: false,
    onDismiss: () => close(false),
  };
}

async function syncOverlay(value: boolean) {
  await nextTick();
  const options = overlayOptions();
  if (options === undefined) return;
  if (value) {
    showAnchoredOverlay(options);
    bind(options.trigger, true, () => close());
  } else {
    release();
    hideAnchoredOverlay(options);
  }
}

function focusDay(iso: string) {
  void nextTick().then(() => {
    focusElement(document.getElementById(`${dialogId}-day-${iso}`));
  });
}

function markTriggerPointerFocus(event: PointerEvent) {
  const field = event.currentTarget as HTMLButtonElement;
  field.dataset.neoverseFocusOrigin = 'pointer';
  markPointerModality(field.ownerDocument);
}

function clearTriggerFocusOrigin(event: FocusEvent) {
  delete (event.currentTarget as HTMLButtonElement).dataset.neoverseFocusOrigin;
}

function openCalendar() {
  if (props.disabled || open.value) return;
  const base = selectedParts.value ?? todayParts();
  view.value = { year: base.year, month: base.month };
  activeIso.value = toIso(base);
  open.value = true;
  void syncOverlay(true);
  focusDay(activeIso.value);
}

function close(focusField = true) {
  if (!open.value) return;
  open.value = false;
  void syncOverlay(false);
  if (focusField) focusElement(fieldRef.value);
}

function select(iso: string) {
  if (blocked.value) return;
  if (props.modelValue !== iso) {
    emit('update:modelValue', iso);
    emit('change', iso);
  }
  close();
}

function setView(parts: DateParts) {
  view.value = { year: parts.year, month: parts.month };
  activeIso.value = toIso(parts);
  focusDay(activeIso.value);
}

function addDays(iso: string, days: number): DateParts {
  const parts = parseIso(iso) ?? todayParts();
  const date = new Date(parts.year, parts.month, parts.day + days);
  return partsFromDate(date);
}

function onGridKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    close();
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (activeIso.value) select(activeIso.value);
    return;
  }
  const parts = parseIso(activeIso.value) ?? todayParts();
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    setView(addDays(activeIso.value, -1));
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    setView(addDays(activeIso.value, 1));
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    setView(addDays(activeIso.value, -7));
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    setView(addDays(activeIso.value, 7));
  } else if (event.key === 'Home') {
    event.preventDefault();
    const offset =
      (new Date(parts.year, parts.month, parts.day).getDay() - weekStart.value + 7) % 7;
    setView(addDays(activeIso.value, -offset));
  } else if (event.key === 'End') {
    event.preventDefault();
    const offset =
      (new Date(parts.year, parts.month, parts.day).getDay() - weekStart.value + 7) % 7;
    setView(addDays(activeIso.value, 6 - offset));
  } else if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault();
    const delta = event.key === 'PageUp' ? -1 : 1;
    const next = new Date(parts.year, parts.month + delta, 1);
    setView(partsFromDate(next));
  }
}

function changeMonth(delta: number) {
  const first = new Date(view.value.year, view.value.month + delta, 1);
  setView(partsFromDate(first));
}

function selectToday() {
  if (todayDisabled.value) return;
  select(todayIso.value);
}

function clear() {
  if (blocked.value) return;
  emit('update:modelValue', null);
  emit('change', null);
  close();
}

watch(
  () => props.modelValue,
  (value) => {
    const parts = parseIso(value);
    if (parts !== null && !open.value) view.value = { year: parts.year, month: parts.month };
  },
);

onMounted(() => {
  const parts = selectedParts.value ?? todayParts();
  view.value = { year: parts.year, month: parts.month };
});

onBeforeUnmount(() => {
  release();
  const options = overlayOptions();
  if (options !== undefined) hideAnchoredOverlay(options);
});
</script>

<template>
  <div class="ui-date-picker">
    <button
      ref="fieldRef"
      v-bind="forwardedAttrs"
      class="ui-input ui-date-picker__field"
      data-neoverse-size-motion
      :class="fieldSurfaceClass"
      type="button"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="dialogId"
      :aria-label="props.ariaLabel"
      :aria-invalid="ariaInvalid"
      :data-validation="props.validation"
      :disabled="props.disabled"
      @pointerdown="markTriggerPointerFocus"
      @blur="clearTriggerFocusOrigin"
      @click="openCalendar"
      @keydown.down.prevent="openCalendar"
      @keydown.enter.prevent="openCalendar"
      @keydown.space.prevent="openCalendar"
    >
      <span
        class="ui-date-picker__value"
        :class="{ 'ui-date-picker__value--placeholder': !fieldLabel }"
        >{{
          fieldLabel || props.placeholder
        }}</span
      >
      <svg class="ui-date-picker__indicator" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M8 3v4M16 3v4M3 10h18" />
      </svg>
    </button>

    <Teleport :to="portalTarget ?? 'body'" :disabled="portalTarget === null">
      <div ref="portalHost" class="ui-overlay-portal">
        <div
          :id="dialogId"
          ref="popoverRef"
          class="ui-overlay-panel ui-date-picker__popover nv-presence"
          :class="popoverSurfaceClass"
          data-surface="auto"
          role="dialog"
          :aria-label="monthLabel"
        >
          <div class="ui-date-picker__header">
            <button
              class="ui-date-picker__nav"
              type="button"
              :aria-label="props.previousMonthLabel"
              :title="props.previousMonthLabel"
              @click="changeMonth(-1)"
            >
              <svg class="ui-date-picker__nav-glyph" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
            <span class="ui-date-picker__month" aria-live="polite">{{ monthLabel }}</span>
            <button
              class="ui-date-picker__nav"
              type="button"
              :aria-label="props.nextMonthLabel"
              :title="props.nextMonthLabel"
              @click="changeMonth(1)"
            >
              <svg class="ui-date-picker__nav-glyph" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </div>

          <table class="ui-date-picker__grid" @keydown="onGridKeydown">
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
            <tbody>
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
                    @click="select(cell.iso)"
                    @focus="activeIso = cell.iso"
                  >
                    {{ cell.day }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>

          <div class="ui-date-picker__footer">
            <button
              class="ui-date-picker__action"
              type="button"
              :disabled="todayDisabled"
              @click="selectToday"
            >
              {{ props.todayLabel }}
            </button>
            <button
              v-if="props.modelValue"
              class="ui-date-picker__action ui-date-picker__action--muted"
              type="button"
              :aria-label="props.clearLabel"
              :title="props.clearLabel"
              @click="clear"
            >
              {{ props.clearLabel }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <input v-if="props.name" type="hidden" :name="props.name" :value="props.modelValue ?? ''">
  </div>
</template>
