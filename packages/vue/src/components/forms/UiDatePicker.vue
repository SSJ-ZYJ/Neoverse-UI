<script setup lang="ts">
import {
  attachLayoutSizeMotion,
  captureDepthTransition,
  stopDepthTransition,
} from '@neoverse-ui/motion';
import {
  type AnchoredOverlayOptions,
  type CalendarDateParts,
  type CalendarPickerPart,
  calendarDateBounds,
  calendarPeriodOptions,
  changeCalendarPeriod,
  clampCalendarDate,
  focusElement,
  hideAnchoredOverlay,
  markPointerModality,
  parseCalendarDate as parseIso,
  calendarDateParts as partsFromDate,
  resolveCalendarWeekStart,
  showAnchoredOverlay,
  calendarDateString as toIso,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, nextTick, onBeforeUnmount, ref, useAttrs, useId } from 'vue';
import type { DatePickerProps } from '../../types';
import DatePickerChoices from './DatePickerChoices.vue';
import DatePickerPeriod from './DatePickerPeriod.vue';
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
  yearLabel: 'Year',
  monthLabel: 'Month',
});
const emit = defineEmits<{
  'update:modelValue': [value: string | null];
  change: [value: string | null];
}>();

const attrs = useAttrs();
const fieldRef = ref<HTMLButtonElement | null>(null);
const popoverRef = ref<HTMLElement | null>(null);
const viewRef = ref<HTMLElement | null>(null);
const depthLayer = ref<HTMLElement | null>(null);
// biome-ignore lint/correctness/noUnusedVariables: portalHost is the template ref.
const { portalHost, portalTarget, bind, release } = useFormOverlayPortal(popoverRef);
const open = ref(false);
const part = ref<CalendarPickerPart | null>(null);
let stopCalendarMotion: (() => void) | undefined;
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

const todayParts = () => partsFromDate(new Date());
const selectedParts = computed(() => parseIso(props.modelValue));
const todayIso = computed(() => toIso(todayParts()));
const bounds = computed(() => calendarDateBounds(props.min, props.max));
const period = computed(() =>
  calendarPeriodOptions(view.value.year, props.min, props.max, props.locale),
);
const weekStart = computed(() => resolveCalendarWeekStart(props.firstDayOfWeek, props.locale));
const monthLabel = computed(() =>
  new Intl.DateTimeFormat(props.locale, {
    month: 'long',
    year: 'numeric',
    calendar: 'gregory',
  }).format(new Date(view.value.year, view.value.month, 1)),
);
const fieldLabel = computed(() => {
  const parts = selectedParts.value;
  if (parts === null) return '';
  return new Intl.DateTimeFormat(props.locale, {
    year: 'numeric',
    month: 'short',
    calendar: 'gregory',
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
  const dateFormatter = new Intl.DateTimeFormat(props.locale, {
    dateStyle: 'full',
    calendar: 'gregory',
  });
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    const parts = partsFromDate(date);
    const iso = toIso(parts);
    const outside = parts.month !== view.value.month;
    const before = iso < bounds.value.min;
    const after = iso > bounds.value.max;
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
  () => todayIso.value < bounds.value.min || todayIso.value > bounds.value.max,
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
  if (open.value !== value) return;
  const options = overlayOptions();
  if (options === undefined) return;
  stopCalendarMotion?.();
  stopCalendarMotion = undefined;
  if (value) {
    showAnchoredOverlay(options);
    bind(options.trigger, true, () => close());
    stopCalendarMotion = attachLayoutSizeMotion(options.overlay, {
      targets: '.ui-date-picker__body',
      attributes: ['data-calendar-part'],
      rootAttributesOnly: true,
      singleLineLabels: false,
    });
  } else {
    release();
    hideAnchoredOverlay(options);
  }
}

function focusDay(iso: string) {
  void nextTick().then(() => {
    if (open.value)
      focusElement(popoverRef.value?.ownerDocument.getElementById(`${dialogId}-day-${iso}`));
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
  const base = clampCalendarDate(selectedParts.value ?? todayParts(), props.min, props.max);
  view.value = { year: base.year, month: base.month };
  activeIso.value = toIso(base);
  part.value = null;
  open.value = true;
  void syncOverlay(true);
  focusDay(activeIso.value);
}

function close(focusField = true) {
  if (!open.value) return;
  stopDepthTransition(depthLayer.value);
  open.value = false;
  void syncOverlay(false);
  if (focusField) focusElement(fieldRef.value);
}

function select(iso: string) {
  const { min, max } = bounds.value;
  if (blocked.value || iso < min || iso > max) return;
  if (props.modelValue !== iso) {
    emit('update:modelValue', iso);
    emit('change', iso);
  }
  close();
}

function setView(parts: CalendarDateParts, focus = true) {
  parts = clampCalendarDate(parts, props.min, props.max);
  view.value = { year: parts.year, month: parts.month };
  activeIso.value = toIso(parts);
  if (focus) focusDay(activeIso.value);
}

function addDays(iso: string, days: number): CalendarDateParts {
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
  part.value = null;
  const first = new Date(view.value.year, view.value.month + delta, 1);
  setView(partsFromDate(first));
}

const choices = computed(() => ({
  year: { label: props.yearLabel, value: view.value.year, options: period.value.years },
  month: { label: props.monthLabel, value: view.value.month, options: period.value.months },
}));

function togglePart(next: CalendarPickerPart) {
  const target = part.value === next ? null : next;
  const rank = (view: CalendarPickerPart | null) =>
    view === 'year' ? 0 : view === 'month' ? 1 : 2;
  const journey = captureDepthTransition(viewRef.value, depthLayer.value, {
    direction: rank(target) > rank(part.value) ? 'forward' : 'backward',
  });
  part.value = target;
  playJourney(journey);
}

function choosePart(value: number, source: HTMLButtonElement) {
  if (part.value === null) return;
  const journey = captureDepthTransition(viewRef.value, depthLayer.value, { origin: source });
  const base = parseIso(activeIso.value) ?? todayParts();
  const year = part.value === 'year' ? value : view.value.year;
  const month = part.value === 'month' ? value : view.value.month;
  setView(changeCalendarPeriod(base, year, month, props.min, props.max), part.value === 'month');
  part.value = part.value === 'year' ? 'month' : null;
  playJourney(journey);
}

function playJourney(journey: (() => void) | undefined) {
  if (journey) {
    void nextTick().then(() => {
      if (open.value) journey();
    });
  }
}

function selectToday() {
  if (blocked.value || todayDisabled.value) return;
  select(todayIso.value);
}

function clear() {
  if (blocked.value) return;
  emit('update:modelValue', null);
  emit('change', null);
  close();
}

onBeforeUnmount(() => {
  stopDepthTransition(depthLayer.value);
  stopCalendarMotion?.();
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
      @click="open ? close() : openCalendar()"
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
          :data-calendar-part="part"
          role="dialog"
          :aria-label="monthLabel"
        >
          <DatePickerPeriod
            :year="period.years.find((option) => option.value === view.year)?.label ?? view.year"
            :month="period.months[view.month]?.label ?? ''"
            :part="part"
            :previous-disabled="toIso({ ...view, day: 1 }).slice(0, 7) <= bounds.min.slice(0, 7)"
            :next-disabled="toIso({ ...view, day: 1 }).slice(0, 7) >= bounds.max.slice(0, 7)"
            :controls="`${dialogId}-body`"
            :year-label="props.yearLabel"
            :month-label="props.monthLabel"
            :previous-month-label="props.previousMonthLabel"
            :next-month-label="props.nextMonthLabel"
            @edit="togglePart"
            @step="changeMonth"
          />

          <div :id="`${dialogId}-body`" class="ui-date-picker__body">
            <div ref="viewRef">
              <DatePickerChoices
                v-if="part"
                :part="part"
                :key="part"
                v-bind="choices[part]"
                @choice="choosePart"
              />
              <table v-else class="ui-date-picker__grid" @keydown="onGridKeydown">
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
            </div>
            <div ref="depthLayer" class="ui-date-picker__depth-layer" aria-hidden="true" />
          </div>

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
