<script setup lang="ts">
import {
  type AnchoredOverlayOptions,
  hideAnchoredOverlay,
  showAnchoredOverlay,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { ref, shallowRef, useAttrs, useId, watchEffect } from 'vue';
import type { SearchBoxProps } from '../../types';
import UiIconButton from '../actions/UiIconButton.vue';
import UiPresence from '../motion/UiPresence.vue';
import { resolveAriaInvalid } from './form-control';
import UiInput from './UiInput.vue';
import UiInputGroup from './UiInputGroup.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SearchBoxProps>(), {
  modelValue: '',
  clearLabel: 'Clear search',
  filterLabel: 'Filters',
  validation: 'none',
  disabled: false,
  readonly: false,
});
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
defineSlots<{ filters?: () => unknown }>();
const attrs = useAttrs();
const root = ref<HTMLDivElement>();
const panel = ref<HTMLFieldSetElement>();
const panelId = `${useId()}-filters`;
const opener = shallowRef<HTMLElement | null>(null);
const panelClass = getSurfaceClass('auto', 'overlay');

watchEffect(
  (onCleanup) => {
    if (opener.value === null) return;
    if (!root.value || !panel.value) {
      opener.value = null;
      return;
    }
    const options: AnchoredOverlayOptions = {
      trigger: root.value,
      focusReturn: opener.value,
      overlay: panel.value,
      topLayer: false,
      manual: true,
      matchTriggerWidth: true,
      gapVariable: '--neoverse-overlay-gap',
      leftVariable: '--neoverse-overlay-left',
      topVariable: '--neoverse-overlay-top',
      inlineSizeVariable: '--neoverse-overlay-inline-size',
      fallbackOpenClass: 'ui-overlay-panel--fallback-open',
      onDismiss: () => {
        opener.value = null;
      },
    };
    showAnchoredOverlay(options);
    onCleanup(() => hideAnchoredOverlay(options));
  },
  { flush: 'post' },
);

function openFromQuery(event: MouseEvent | KeyboardEvent) {
  if (panel.value && opener.value === null && !event.defaultPrevented) {
    opener.value = event.currentTarget as HTMLElement;
  }
}

function toggleFilters(event: MouseEvent) {
  opener.value = opener.value === null ? (event.currentTarget as HTMLButtonElement) : null;
}

function inputAttrs() {
  const {
    class: _class,
    style: _style,
    'data-neoverse-material': _material,
    'data-neoverse-glass-edge-pass': _edgePass,
    ...rest
  } = attrs;
  return rest;
}

function clearQuery() {
  root.value
    ?.querySelector<HTMLInputElement>('.ui-search-box__input')
    ?.focus({ preventScroll: true });
  emit('update:modelValue', '');
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' && panel.value && !event.defaultPrevented && !event.isComposing) {
    openFromQuery(event);
    event.preventDefault();
    return;
  }
  if (
    opener.value !== null ||
    event.key !== 'Escape' ||
    event.defaultPrevented ||
    event.isComposing ||
    props.disabled ||
    props.readonly ||
    !props.modelValue
  )
    return;
  event.preventDefault();
  event.stopPropagation();
  clearQuery();
}
</script>

<template>
  <div
    ref="root"
    class="ui-search-box"
    :class="attrs.class"
    :style="attrs.style"
    :data-neoverse-material="attrs['data-neoverse-material']"
    :data-neoverse-glass-edge-pass="attrs['data-neoverse-glass-edge-pass']"
    data-neoverse-size-motion
  >
    <UiInputGroup
      class="ui-search-box__query"
      :radius="props.radius"
      :disabled="props.disabled"
      :validation="props.validation"
    >
      <template #prefix>
        <svg class="ui-search-box__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="6" />
          <path d="m16 16 4 4" />
        </svg>
      </template>
      <UiInput
        v-bind="inputAttrs()"
        class="ui-search-box__input"
        type="search"
        :model-value="props.modelValue"
        :disabled="props.disabled"
        :readonly="props.readonly"
        :aria-invalid="resolveAriaInvalid(attrs['aria-invalid'], props.validation)"
        @click="openFromQuery"
        @update:model-value="emit('update:modelValue', $event)"
        @keydown="handleKeyDown"
      />
      <template #suffix>
        <UiPresence
          as="span"
          class="ui-search-box__clear"
          :show="Boolean(props.modelValue && !props.disabled && !props.readonly)"
        >
          <UiIconButton
            :label="props.clearLabel"
            size="sm"
            variant="ghost"
            surface="none"
            @click="clearQuery"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </UiIconButton>
        </UiPresence>
        <UiIconButton
          v-if="$slots.filters"
          :label="props.filterLabel"
          :aria-controls="panelId"
          :aria-expanded="opener !== null"
          size="sm"
          variant="ghost"
          surface="none"
          @click="toggleFilters"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 6h16l-6 7v4l-4 2v-6L4 6Z" />
          </svg>
        </UiIconButton>
      </template>
    </UiInputGroup>
    <fieldset
      v-if="$slots.filters"
      :id="panelId"
      ref="panel"
      class="ui-overlay-panel ui-search-box__filters nv-presence"
      :class="panelClass"
      data-surface="auto"
      :aria-label="props.filterLabel"
    >
      <slot name="filters" />
    </fieldset>
  </div>
</template>
