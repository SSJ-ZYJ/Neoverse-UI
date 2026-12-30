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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue';
import type { ComboboxOption, FormControlValue, MultiSelectProps } from '../../types';
import UiTag from '../display/UiTag.vue';
import InputEditor from '../motion/InputEditor.vue';
import UiPresence from '../motion/UiPresence.vue';
import { resolveAriaInvalid } from './form-control';
import { useFormOverlayPortal } from './form-overlay-portal';

defineOptions({ inheritAttrs: false });

const fieldSurfaceClass = getSurfaceClass('auto', 'field');

const props = withDefaults(defineProps<MultiSelectProps>(), {
  modelValue: () => [],
  validation: 'none',
  disabled: false,
  readonly: false,
  placeholder: '',
  emptyLabel: 'No results',
  maxSelected: 0,
  removeLabel: 'Remove',
  clearLabel: 'Clear selection',
  toggleLabel: 'Toggle options',
});
const emit = defineEmits<{
  'update:modelValue': [value: FormControlValue[]];
  change: [value: FormControlValue[]];
}>();

const attrs = useAttrs();
const fieldRef = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);
const popoverRef = ref<HTMLElement | null>(null);
// biome-ignore lint/correctness/noUnusedVariables: portalHost is the template ref.
const { portalHost, portalTarget, bind, release } = useFormOverlayPortal(popoverRef);
const open = ref(false);
const query = ref('');
const activeIndex = ref(-1);
let restoringInputFocus = false;
let stopTagReflow: (() => void) | undefined;
let stopOptionReflow: (() => void) | undefined;
const listboxId = `${useId()}-listbox`;
const popoverSurfaceClass = getSurfaceClass('auto', 'overlay');

const blocked = computed(() => props.disabled || props.readonly);
const selectedOptions = computed(() =>
  props.modelValue
    .map((value) => props.options.find((option) => String(option.value) === String(value)))
    .filter((option): option is ComboboxOption => option !== undefined),
);
const atLimit = computed(
  () => props.maxSelected > 0 && props.modelValue.length >= props.maxSelected,
);
const filtered = computed(() => filterComboboxOptions(props.options, query.value, false).matches);
const activeId = computed(() =>
  activeIndex.value >= 0 ? `${listboxId}-option-${activeIndex.value}` : undefined,
);
const ariaInvalid = computed(() => resolveAriaInvalid(attrs['aria-invalid'], props.validation));
const forwardedAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    id,
    name: _name,
    'aria-invalid': _ariaInvalid,
    'data-neoverse-material': _material,
    'data-neoverse-glass-edge-pass': _edgePass,
    ...rest
  } = attrs;
  return { ...rest, id: typeof id === 'string' ? id : undefined };
});

function isSelected(value: FormControlValue) {
  return props.modelValue.some((entry) => String(entry) === String(value));
}

function optionDisabled(option: ComboboxOption) {
  return option.disabled || (atLimit.value && !isSelected(option.value));
}

function overlayOptions(): AnchoredOverlayOptions | undefined {
  const trigger = fieldRef.value;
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
  if (value && !blocked.value) {
    showAnchoredOverlay(options);
    bind(options.trigger);
    stopOptionReflow = attachLayoutReflow(options.overlay, options.overlay, '.nv-appear');
  } else {
    stopOptionReflow?.();
    stopOptionReflow = undefined;
    release();
    hideAnchoredOverlay(options);
  }
}

function firstEnabledIndex() {
  return filtered.value.findIndex((option) => !optionDisabled(option));
}

function openList() {
  if (blocked.value || open.value) return;
  open.value = true;
  query.value = '';
  activeIndex.value = firstEnabledIndex();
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

function releaseChipFocus(element: Element) {
  if (!(element instanceof HTMLElement)) return;
  if (element.contains(element.ownerDocument.activeElement)) focusInput();
  element.inert = true;
}

function close(focus = false) {
  if (!open.value) return;
  open.value = false;
  query.value = '';
  activeIndex.value = -1;
  void syncOverlay(false);
  if (focus) focusInput();
}

function commitSelection(next: FormControlValue[]) {
  emit('update:modelValue', next);
  emit('change', next);
}

function toggleValue(option: ComboboxOption) {
  if (blocked.value || optionDisabled(option)) return;
  if (isSelected(option.value)) {
    commitSelection(props.modelValue.filter((value) => String(value) !== String(option.value)));
  } else {
    commitSelection([...props.modelValue, option.value]);
  }
  query.value = '';
  activeIndex.value = firstEnabledIndex();
  focusInput();
}

function removeValue(value: FormControlValue) {
  if (blocked.value) return;
  commitSelection(props.modelValue.filter((entry) => String(entry) !== String(value)));
}

function clearAll(event: MouseEvent) {
  if (blocked.value) return;
  if (event.currentTarget === inputRef.value?.ownerDocument.activeElement) focusInput();
  commitSelection([]);
}

function moveActive(direction: 1 | -1) {
  if (filtered.value.length === 0) return;
  let index = activeIndex.value;
  for (let step = 0; step < filtered.value.length; step += 1) {
    index = (index + direction + filtered.value.length) % filtered.value.length;
    if (!optionDisabled(filtered.value[index] as ComboboxOption)) {
      activeIndex.value = index;
      scrollActiveIntoView();
      return;
    }
  }
}

function scrollActiveIntoView() {
  void nextTick().then(() => {
    document.getElementById(activeId.value ?? '')?.scrollIntoView({ block: 'nearest' });
  });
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
    if (option !== undefined) {
      event.preventDefault();
      toggleValue(option);
    }
    return;
  }
  if (event.key === 'Backspace' && query.value === '' && props.modelValue.length > 0) {
    event.preventDefault();
    const last = props.modelValue[props.modelValue.length - 1];
    if (last !== undefined) removeValue(last);
    return;
  }
  if (event.key === 'Escape' && open.value) {
    event.preventDefault();
    close(true);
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
  stopTagReflow?.();
  stopOptionReflow?.();
  release();
  const options = overlayOptions();
  if (options !== undefined) hideAnchoredOverlay(options);
});

// Retained tags and the input glide to their new slots instead of jumping when
// the selection changes; the shared reflow runtime also animates field height.
onMounted(() => {
  const field = fieldRef.value;
  if (field) {
    stopTagReflow = attachLayoutReflow(field, field, '.ui-multiselect__tag');
  }
});
</script>

<template>
  <div
    class="ui-multiselect"
    :data-ui-radius="props.radius"
    :class="attrs.class"
    :style="attrs.style"
    :data-neoverse-material="attrs['data-neoverse-material']"
    :data-neoverse-glass-edge-pass="attrs['data-neoverse-glass-edge-pass']"
  >
    <div
      ref="fieldRef"
      class="ui-input ui-multiselect__field"
      :class="fieldSurfaceClass"
      :data-disabled="props.disabled ? '' : undefined"
      :data-readonly="props.readonly ? '' : undefined"
      :data-validation="props.validation"
    >
      <TransitionGroup name="nv" move-class="ui-multiselect-move" @before-leave="releaseChipFocus">
        <UiTag
          v-for="option in selectedOptions"
          :key="String(option.value)"
          class="ui-multiselect__tag"
          data-neoverse-managed-exit=""
          data-neoverse-motion="fade"
          size="sm"
          variant="neutral"
          removable
          :remove-label="`${props.removeLabel}: ${option.label}`"
          @remove="removeValue(option.value)"
          >{{
            option.label
          }}</UiTag
        >
      </TransitionGroup>
      <InputEditor v-slot="{ events }">
        <input
          ref="inputRef"
          v-on="events"
          v-bind="forwardedAttrs"
          class="ui-multiselect__input"
          type="text"
          role="combobox"
          autocomplete="off"
          :value="query"
          :placeholder="selectedOptions.length === 0 ? props.placeholder : ''"
          :disabled="props.disabled"
          :readonly="props.readonly"
          :aria-label="props.ariaLabel"
          :aria-expanded="open"
          :aria-controls="listboxId"
          :aria-activedescendant="activeId"
          :aria-autocomplete="'list'"
          :aria-invalid="ariaInvalid"
          @focus="!restoringInputFocus && openList()"
          @blur="clearInputFocusOrigin"
          @pointerdown="markInputPointerFocus"
          @input="onInput"
          @keydown="onKeydown"
        >
      </InputEditor>
      <UiPresence
        as="button"
        :show="props.modelValue.length > 0 && !blocked"
        class="ui-multiselect__clear"
        type="button"
        :aria-label="props.clearLabel"
        :title="props.clearLabel"
        @click.stop="clearAll"
      >
        <svg class="ui-multiselect__clear-glyph" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </UiPresence>
      <button
        class="ui-combobox__toggle"
        type="button"
        tabindex="-1"
        :aria-label="props.toggleLabel"
        :disabled="blocked"
        @pointerdown="markPointerModality(inputRef?.ownerDocument)"
        @mousedown.prevent
        @click.stop="onToggleClick"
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
          aria-multiselectable="true"
        >
          <button
            v-for="(option, index) in filtered"
            :id="`${listboxId}-option-${index}`"
            :key="String(option.value)"
            class="ui-combobox__option nv-appear"
            type="button"
            tabindex="-1"
            role="option"
            :disabled="optionDisabled(option)"
            :aria-selected="isSelected(option.value)"
            :data-active="index === activeIndex ? '' : undefined"
            @mousedown.prevent
            @click="toggleValue(option)"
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

    <template v-if="props.name">
      <input
        v-for="value in props.modelValue"
        :key="String(value)"
        type="hidden"
        :name="props.name"
        :value="value"
      >
    </template>
  </div>
</template>
