<script setup lang="ts">
import { attachSelectionIndicator } from '@neoverse-ui/motion';
import { focusElement } from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import type { ComponentPublicInstance } from 'vue';
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue';
import type { TabsProps } from '../../types';
import UiScrollbar from '../surfaces/UiScrollbar.vue';

const props = withDefaults(defineProps<TabsProps>(), {
  variant: 'standard',
});
const emit = defineEmits<{
  'update:modelValue': [value: string];
  reselect: [value: string];
}>();
const id = useId();
const internalValue = ref(
  props.defaultValue ?? props.options.find((option) => !option.disabled)?.value,
);
const focusedIndex = ref<number | null>(null);
const tabRefs = ref<Array<HTMLButtonElement | null>>([]);
const track = ref<HTMLElement | null>(null);
const indicator = ref<HTMLElement | null>(null);
let disposeIndicator: (() => void) | undefined;
onMounted(() => {
  if (track.value && indicator.value) {
    disposeIndicator = attachSelectionIndicator(
      track.value,
      indicator.value,
      '[role="tab"][aria-selected="true"]',
      {
        draggable: true,
        optionSelector: '[role="tab"]:not(:disabled)',
        focusOnRelease: focusElement,
      },
    );
  }
});
onBeforeUnmount(() => disposeIndicator?.());
const enabled = computed(() =>
  props.options.flatMap((option, index) => (option.disabled ? [] : [index])),
);
const selected = computed(() => {
  if (props.modelValue === null) return undefined;
  const value = props.modelValue ?? internalValue.value;
  return props.options.some((option) => !option.disabled && option.value === value)
    ? value
    : props.options.find((option) => !option.disabled)?.value;
});
const selectedIndex = computed(() =>
  props.options.findIndex((option) => option.value === selected.value),
);
const tabStop = computed(() => {
  if (focusedIndex.value !== null && enabled.value.includes(focusedIndex.value)) {
    return focusedIndex.value;
  }
  return selectedIndex.value < 0 ? enabled.value[0] : selectedIndex.value;
});
function tabId(index: number): string {
  return props.options[index]?.id ?? `${id}-tab-${index}`;
}
function select(index: number, shouldFocus = false): void {
  const option = props.options[index];
  if (!option || option.disabled) return;
  const changed = selected.value !== option.value;
  focusedIndex.value = index;
  if (props.modelValue === undefined) internalValue.value = option.value;
  if (changed) emit('update:modelValue', option.value);
  else if (!shouldFocus) emit('reselect', option.value);
  if (shouldFocus) {
    const target = tabRefs.value[index];
    focusElement(target, { modality: 'keyboard' });
    const list = track.value;
    if (target && list && list.scrollWidth > list.clientWidth) {
      const left = target.offsetLeft - list.scrollLeft;
      const right = left + target.offsetWidth - list.clientWidth;
      if (left < 0) list.scrollLeft += left;
      else if (right > 0) list.scrollLeft += right;
    }
  }
}
function handleKeydown(event: KeyboardEvent, index: number): void {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const options = enabled.value;
  if (options.length === 0) return;
  const at = options.indexOf(index);
  const next =
    event.key === 'Home'
      ? options[0]
      : event.key === 'End'
        ? options[options.length - 1]
        : options[(at + (event.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length];
  if (next !== undefined) select(next, true);
}
function setRef(element: Element | ComponentPublicInstance | null, index: number): void {
  tabRefs.value[index] = element as HTMLButtonElement | null;
}
</script>

<template>
  <div class="ui-tabs" :class="{ 'ui-tabs--stretch': stretch }" :data-variant="variant">
    <div class="ui-tabs__rail" :data-ui-radius="radius">
      <div
        ref="track"
        class="ui-tabs__list"
        :class="getSurfaceClass(variant === 'underline' ? 'none' : 'auto', 'group')"
        data-neoverse-surface-hover="static"
        role="tablist"
        :aria-label="ariaLabel"
        aria-orientation="horizontal"
      >
        <span ref="indicator" class="ui-tabs__indicator" aria-hidden="true" data-ready="false" />
        <button
          v-for="(option, index) in options"
          :id="tabId(index)"
          :key="option.value"
          :ref="(element) => setRef(element, index)"
          type="button"
          role="tab"
          class="ui-tabs__tab"
          data-neoverse-size-motion
          :class="{ 'ui-tabs__tab--active': selected === option.value }"
          :aria-selected="selected === option.value"
          :aria-controls="
            panelId ?? ($slots.default && selected !== undefined ? `${id}-panel` : undefined)
          "
          :tabindex="tabStop === index ? 0 : -1"
          :disabled="option.disabled"
          @focus="focusedIndex = index"
          @blur="focusedIndex = null"
          @click="select(index)"
          @keydown="handleKeydown($event, index)"
        >
          <span data-neoverse-size-motion-label>{{ option.label }}</span>
        </button>
      </div>
      <UiScrollbar :target="track" orientation="horizontal" />
    </div>
    <div
      v-if="panelId === undefined && selected !== undefined && $slots.default"
      :id="`${id}-panel`"
      class="ui-tabs__panel"
      role="tabpanel"
      :aria-labelledby="tabId(selectedIndex)"
    >
      <div :key="selected">
        <slot :value="selected" />
      </div>
    </div>
  </div>
</template>
