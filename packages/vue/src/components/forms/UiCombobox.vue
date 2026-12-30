<script setup lang="ts">
import { attachLayoutReflow } from '@neoverse-ui/motion';
import {
  type AnchoredOverlayOptions,
  filterComboboxOptions,
  focusElement,
  hideAnchoredOverlay,
  markPointerModality,
  showAnchoredOverlay,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, nextTick, onBeforeUnmount, ref, useAttrs, useId, watch } from 'vue';
import type { ComboboxOption, ComboboxProps, FormControlValue } from '../../types';
import InputEditor from '../motion/InputEditor.vue';
import { resolveAriaInvalid } from './form-control';
import { useFormOverlayPortal } from './form-overlay-portal';

defineOptions({ inheritAttrs: false });

const fieldSurfaceClass = getSurfaceClass('auto', 'field');

const props = withDefaults(defineProps<ComboboxProps>(), {
  modelValue: null,
  validation: 'none',
  disabled: false,
  readonly: false,
  placeholder: '',
  emptyLabel: 'No results',
  allowCustom: false,
  toggleLabel: 'Toggle options',
});
const emit = defineEmits<{
  'update:modelValue': [value: FormControlValue | null];
  change: [value: FormControlValue | null];
}>();

const attrs = useAttrs();
const inputRef = ref<HTMLInputElement | null>(null);
const controlRef = ref<HTMLElement | null>(null);
const popoverRef = ref<HTMLElement | null>(null);
// biome-ignore lint/correctness/noUnusedVariables: portalHost is the template ref.
const { portalHost, portalTarget, bind, release } = useFormOverlayPortal(popoverRef);
const open = ref(false);
const query = ref('');
const activeIndex = ref(-1);
let restoringInputFocus = false;
let stopOptionReflow: (() => void) | undefined;
const listboxId = `${useId()}-listbox`;
const popoverSurfaceClass = getSurfaceClass('auto', 'overlay');

const blocked = computed(() => props.disabled || props.readonly);
const selected = computed(() =>
  props.options.find((option) => String(option.value) === String(props.modelValue ?? '')),
);
const matching = computed(() =>
  filterComboboxOptions(props.options, query.value, props.allowCustom, props.filterOption),
);
const filtered = computed(() => matching.value.matches);
const inputValue = computed(() => (open.value ? query.value : (selected.value?.label ?? '')));
const ariaInvalid = computed(() => resolveAriaInvalid(attrs['aria-invalid'], props.validation));
const activeId = computed(() =>
  activeIndex.value >= 0 ? `${listboxId}-option-${activeIndex.value}` : undefined,
);
const forwardedAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    id,
    name: _name,
    'aria-invalid': _ariaInvalid,
    'data-neoverse-material': _material,
    ...rest
  } = attrs;
  return { ...rest, id: typeof id === 'string' ? id : undefined };
});

function overlayOptions(): AnchoredOverlayOptions | undefined {
  const trigger = controlRef.value;
  const overlay = popoverRef.value;
  const focusReturn = inputRef.value;
  if (trigger === null || overlay === null || focusReturn === null) return undefined;
  return {
    trigger,
    focusReturn,
    overlay,
    gapVariable: '--neoverse-combobox-popover-gap',
    leftVariable: '--neoverse-combobox-popover-left',
    topVariable: '--neoverse-combobox-popover-top',
    inlineSizeVariable: '--neoverse-combobox-popover-inline-size',
    matchTriggerWidth: true,
    placement: 'bottom-start',
    fallbackOpenClass: 'ui-overlay-panel--fallback-open',
    manual: true,
    topLayer: false,
    onDismiss: () => close(),
  };
}

async function syncOverlay(value: boolean) {
  await nextTick();
  const options = overlayOptions();
  if (options === undefined) return;
  stopOptionReflow?.();
  stopOptionReflow = undefined;
  if (value && !blocked.value) {
    showAnchoredOverlay(options);
    bind(options.trigger);
    stopOptionReflow = attachLayoutReflow(options.overlay, options.overlay, '.nv-appear');
  } else {
    release();
    hideAnchoredOverlay(options);
  }
}

function firstEnabledIndex() {
  return filtered.value.findIndex((option) => !option.disabled);
}

function openList() {
  if (blocked.value || open.value) return;
  open.value = true;
  query.value = '';
  activeIndex.value = selected.value
    ? filtered.value.findIndex((option) => String(option.value) === String(props.modelValue))
    : firstEnabledIndex();
  if (activeIndex.value < 0) activeIndex.value = firstEnabledIndex();
  void syncOverlay(true);
}

function focusInput() {
  restoringInputFocus = true;
  focusElement(inputRef.value);
  restoringInputFocus = false;
}

function markInputPointerFocus(event: PointerEvent) {
  const input = event.currentTarget as HTMLInputElement;
  input.dataset.neoverseFocusOrigin = 'pointer';
  markPointerModality(input.ownerDocument);
}

function clearInputFocusOrigin(event: FocusEvent) {
  delete (event.currentTarget as HTMLInputElement).dataset.neoverseFocusOrigin;
}

function close(focus = false) {
  if (!open.value) return;
  open.value = false;
  activeIndex.value = -1;
  void syncOverlay(false);
  if (focus) focusInput();
}

function commit(option: ComboboxOption) {
  if (blocked.value || option.disabled) return;
  emit('update:modelValue', option.value);
  emit('change', option.value);
  close(true);
}

function scrollActiveIntoView() {
  void nextTick().then(() => {
    const option = document.getElementById(activeId.value ?? '');
    option?.scrollIntoView({ block: 'nearest' });
  });
}

function moveActive(direction: 1 | -1) {
  if (filtered.value.length === 0) return;
  let index = activeIndex.value;
  for (let step = 0; step < filtered.value.length; step += 1) {
    index = (index + direction + filtered.value.length) % filtered.value.length;
    if (!filtered.value[index]?.disabled) {
      activeIndex.value = index;
      scrollActiveIntoView();
      return;
    }
  }
}

function onInput(event: Event) {
  query.value = (event.target as HTMLInputElement).value;
  if (!open.value) {
    open.value = true;
    void syncOverlay(true);
  }
  activeIndex.value = firstEnabledIndex();
}

function onKeydown(event: KeyboardEvent) {
  if (blocked.value) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (!open.value) {
      openList();
      return;
    }
    moveActive(event.key === 'ArrowDown' ? 1 : -1);
    return;
  }
  if (event.key === 'Enter') {
    if (!open.value) {
      event.preventDefault();
      openList();
      return;
    }
    const option = filtered.value[activeIndex.value];
    if (option !== undefined && !option.disabled) {
      event.preventDefault();
      commit(option);
    } else if (matching.value.customOption !== undefined) {
      event.preventDefault();
      commit(matching.value.customOption);
    }
    return;
  }
  if (event.key === 'Escape' && open.value) {
    event.preventDefault();
    close(true);
    return;
  }
  if (event.key === 'Home' && open.value) {
    event.preventDefault();
    activeIndex.value = firstEnabledIndex();
    scrollActiveIntoView();
    return;
  }
  if (event.key === 'End' && open.value) {
    event.preventDefault();
    for (let index = filtered.value.length - 1; index >= 0; index -= 1) {
      if (!filtered.value[index]?.disabled) {
        activeIndex.value = index;
        scrollActiveIntoView();
        return;
      }
    }
    return;
  }
  if (event.key === 'Tab') {
    queueMicrotask(() => close());
  }
}

function onToggleClick() {
  if (blocked.value) return;
  if (open.value) close(true);
  else {
    openList();
    focusInput();
  }
}

watch(blocked, (value) => {
  if (value) close();
});

onBeforeUnmount(() => {
  stopOptionReflow?.();
  release();
  const options = overlayOptions();
  if (options !== undefined) hideAnchoredOverlay(options);
});
</script>

<template>
  <div
    class="ui-combobox"
    :class="attrs.class"
    :style="attrs.style"
    :data-neoverse-material="attrs['data-neoverse-material']"
  >
    <div ref="controlRef" class="ui-combobox__control" :data-ui-radius="props.radius">
      <InputEditor v-slot="{ events }">
        <input
          ref="inputRef"
          v-on="events"
          v-bind="forwardedAttrs"
          class="ui-input ui-combobox__input"
          data-neoverse-size-motion
          :class="fieldSurfaceClass"
          type="text"
          role="combobox"
          autocomplete="off"
          :value="inputValue"
          :placeholder="props.placeholder"
          :disabled="props.disabled"
          :readonly="props.readonly"
          :aria-label="props.ariaLabel"
          :aria-expanded="open"
          :aria-controls="listboxId"
          :aria-activedescendant="activeId"
          :aria-autocomplete="'list'"
          :aria-invalid="ariaInvalid"
          :data-validation="props.validation"
          @focus="!restoringInputFocus && openList()"
          @blur="clearInputFocusOrigin"
          @pointerdown="markInputPointerFocus"
          @input="onInput"
          @keydown="onKeydown"
        >
      </InputEditor>
      <button
        class="ui-combobox__toggle"
        type="button"
        tabindex="-1"
        :aria-label="props.toggleLabel"
        :disabled="props.disabled || props.readonly"
        @pointerdown="markPointerModality(inputRef?.ownerDocument)"
        @mousedown.prevent
        @click="onToggleClick"
      >
        <svg class="ui-combobox__toggle-glyph" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>

    <Teleport :to="portalTarget ?? 'body'" :disabled="portalTarget === null">
      <div ref="portalHost" class="ui-overlay-portal">
        <div
          :id="listboxId"
          ref="popoverRef"
          class="ui-overlay-panel ui-combobox__popover nv-presence"
          :class="popoverSurfaceClass"
          data-surface="auto"
          role="listbox"
        >
          <button
            v-for="(option, index) in filtered"
            :id="`${listboxId}-option-${index}`"
            :key="`${String(option.value)}-${option.label}`"
            class="ui-combobox__option nv-appear"
            type="button"
            tabindex="-1"
            role="option"
            :disabled="option.disabled"
            :aria-selected="String(option.value) === String(props.modelValue ?? '')"
            :data-active="index === activeIndex ? '' : undefined"
            @mousedown.prevent
            @click="commit(option)"
          >
            <span class="ui-combobox__option-copy">
              <span>{{ option.label }}</span>
              <span v-if="option.description" class="ui-combobox__option-description">{{
                option.description
              }}</span>
            </span>
            <svg class="ui-combobox__check" viewBox="0 0 24 24" aria-hidden="true">
              <path pathLength="1" d="m5 12 4 4L19 6" />
            </svg>
          </button>
          <p v-if="filtered.length === 0" class="ui-combobox__empty nv-appear">
            {{ props.emptyLabel }}
          </p>
        </div>
      </div>
    </Teleport>

    <input v-if="props.name" type="hidden" :name="props.name" :value="props.modelValue ?? ''">
  </div>
</template>
