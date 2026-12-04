<script setup lang="ts">
import {
  type AnchoredOverlayOptions,
  focusElement,
  hideAnchoredOverlay,
  installFocusModality,
  markPointerModality,
  showAnchoredOverlay,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue';
import type { FormControlValue, SelectOption, SelectProps } from '../../types';
import { presence } from '../motion/presence';
import { resolveAriaInvalid } from './form-control';
import { useFormOverlayPortal } from './form-overlay-portal';

const triggerSurfaceClass = getSurfaceClass('auto', 'field');
const popoverSurfaceClass = getSurfaceClass('auto', 'overlay');

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SelectProps>(), {
  validation: 'none',
  disabled: false,
  readonly: false,
});
const emit = defineEmits<{ 'update:modelValue': [value: FormControlValue] }>();
const attrs = useAttrs();
const detailsRef = ref<HTMLDetailsElement | null>(null);
const popoverRef = ref<HTMLElement | null>(null);
// biome-ignore lint/correctness/noUnusedVariables: portalHost is the template ref.
const { portalHost, portalTarget, bind, release } = useFormOverlayPortal(popoverRef);
const open = ref(false);
const listboxId = `${useId()}-listbox`;

const disabled = computed(() => props.disabled);
const readonlyState = computed(() => props.readonly);
const blocked = computed(() => disabled.value || readonlyState.value);
const name = computed(() => (typeof attrs.name === 'string' ? attrs.name : undefined));
const selectedOption = computed(() =>
  props.options.find((option) => String(option.value) === String(props.modelValue ?? '')),
);
const ariaInvalid = computed(() => resolveAriaInvalid(attrs['aria-invalid'], props.validation));
const forwardedAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    value: _value,
    name: _name,
    'aria-invalid': _ariaInvalid,
    'data-neoverse-material': _materialMode,
    ...rest
  } = attrs;
  return rest;
});

function focusTrigger(modality: 'auto' | 'keyboard' | 'pointer' = 'auto') {
  void nextTick().then(() => {
    focusElement(detailsRef.value?.querySelector<HTMLElement>('.ui-select'), {
      preventScroll: true,
      modality,
    });
  });
}

function overlayOptions(): AnchoredOverlayOptions | undefined {
  const details = detailsRef.value;
  const popover = popoverRef.value;
  const trigger = details?.querySelector<HTMLElement>('.ui-select');
  if (details === null || popover === null || trigger === null || trigger === undefined) {
    return undefined;
  }

  return {
    trigger,
    overlay: popover,
    gapVariable: '--neoverse-select-popover-gap',
    leftVariable: '--neoverse-select-popover-left',
    topVariable: '--neoverse-select-popover-top',
    inlineSizeVariable: '--neoverse-select-popover-inline-size',
    matchTriggerWidth: true,
    fallbackOpenClass: 'ui-overlay-panel--fallback-open',
    manual: true,
    topLayer: false,
    onDismiss: () => {
      details.open = false;
      open.value = false;
    },
  };
}

function closePopover() {
  release();
  const options = overlayOptions();
  if (options !== undefined) hideAnchoredOverlay(options);
}

async function openPopover() {
  if (blocked.value) return;
  await nextTick();
  if (blocked.value) return;
  const options = overlayOptions();
  if (options !== undefined) {
    showAnchoredOverlay(options);
    bind(options.trigger);
  }
}

watch(blocked, (isBlocked) => {
  if (!isBlocked) return;
  if (detailsRef.value) detailsRef.value.open = false;
  open.value = false;
  closePopover();
});

function onToggle(event: Event) {
  const details = event.currentTarget as HTMLDetailsElement;
  const nextOpen = details.open && !blocked.value;
  open.value = nextOpen;

  if (nextOpen) {
    void openPopover();
    return;
  }

  closePopover();
}

function onTriggerClick(event: MouseEvent) {
  if (!blocked.value) return;
  event.preventDefault();
}

async function onTriggerKeydown(event: KeyboardEvent) {
  if (
    event.defaultPrevented ||
    blocked.value ||
    (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
  )
    return;
  event.preventDefault();
  if (!detailsRef.value) return;
  detailsRef.value.open = true;
  open.value = true;
  await openPopover();
  const panel = popoverRef.value;
  if (panel === null) return;
  const selected = panel.querySelector<HTMLButtonElement>(
    '.ui-select__option[aria-selected="true"]:not(:disabled)',
  );
  if (selected) {
    focusElement(selected, { modality: 'keyboard' });
    return;
  }
  const options = panel.querySelectorAll<HTMLButtonElement>('.ui-select__option:not(:disabled)');
  focusElement(event.key === 'ArrowDown' ? options[0] : options[options.length - 1], {
    modality: 'keyboard',
  });
}

function markTriggerPointerFocus() {
  const trigger = detailsRef.value?.querySelector<HTMLElement>('.ui-select');
  if (trigger !== null && trigger !== undefined) {
    trigger.dataset.neoverseFocusOrigin = 'pointer';
    markPointerModality(trigger.ownerDocument);
  }
}

function clearTriggerFocusOrigin(event: FocusEvent) {
  delete (event.currentTarget as HTMLElement).dataset.neoverseFocusOrigin;
}

function selectOption(option: SelectOption) {
  if (blocked.value || option.disabled) return;
  emit('update:modelValue', option.value);
  if (detailsRef.value) detailsRef.value.open = false;
  open.value = false;
  closePopover();
  focusTrigger();
}

function focusOption(direction: 1 | -1, event: KeyboardEvent) {
  const current = event.currentTarget as HTMLButtonElement;
  const options = Array.from(
    current
      .closest('.ui-select__popover')
      ?.querySelectorAll<HTMLButtonElement>('.ui-select__option:not(:disabled)') ?? [],
  );
  const index = options.indexOf(current);
  const next = options[(index + direction + options.length) % options.length];
  focusElement(next, { modality: 'keyboard' });
}

function onOptionKeydown(event: KeyboardEvent) {
  if (event.key === 'Tab') {
    const closeOnShift = event.shiftKey;
    queueMicrotask(() => {
      if (closeOnShift || !popoverRef.value?.contains(document.activeElement)) {
        if (detailsRef.value) detailsRef.value.open = false;
        open.value = false;
        closePopover();
      }
    });
    return;
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    focusOption(1, event);
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    focusOption(-1, event);
    return;
  }
  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    const current = event.currentTarget as HTMLButtonElement;
    const options = Array.from(
      current
        .closest('.ui-select__popover')
        ?.querySelectorAll<HTMLButtonElement>('.ui-select__option:not(:disabled)') ?? [],
    );
    focusElement(event.key === 'Home' ? options[0] : options.at(-1), { modality: 'keyboard' });
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    if (detailsRef.value) detailsRef.value.open = false;
    open.value = false;
    closePopover();
    focusTrigger('keyboard');
  }
}

onMounted(() => {
  if (typeof document !== 'undefined') installFocusModality(document);
});

onBeforeUnmount(() => {
  release();
  closePopover();
});
</script>

<template>
  <details
    ref="detailsRef"
    class="ui-select-shell"
    :data-neoverse-material="attrs['data-neoverse-material']"
    :class="{
      'ui-select-shell--disabled': disabled,
      'ui-select-shell--readonly': readonlyState,
    }"
    @toggle="onToggle"
  >
    <summary
      v-bind="forwardedAttrs"
      class="ui-select"
      data-neoverse-size-motion
      :class="[triggerSurfaceClass, attrs.class]"
      :style="attrs.style"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="open && !blocked"
      :aria-controls="listboxId"
      :aria-disabled="blocked || undefined"
      :aria-invalid="ariaInvalid"
      :data-validation="props.validation"
      @click="onTriggerClick"
      @keydown="onTriggerKeydown"
      @pointerdown="markTriggerPointerFocus"
      @blur="clearTriggerFocusOrigin"
    >
      <span
        class="ui-select__value"
        data-neoverse-size-motion-label
        :class="{ 'ui-select__value--placeholder': !selectedOption }"
      >
        {{ selectedOption?.label ?? props.placeholder ?? '' }}
      </span>
      <svg class="ui-select__indicator" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </summary>

    <Teleport :to="portalTarget ?? 'body'" :disabled="portalTarget === null">
      <div ref="portalHost" class="ui-overlay-portal">
        <div
          ref="popoverRef"
          :id="listboxId"
          class="ui-overlay-panel ui-select__popover nv-presence"
          :class="popoverSurfaceClass"
          role="listbox"
        >
          <button
            v-for="option in props.options"
            :key="String(option.value)"
            class="ui-select__option"
            type="button"
            tabindex="-1"
            role="option"
            :disabled="option.disabled"
            :aria-selected="String(option.value) === String(props.modelValue ?? '')"
            @pointerdown="markTriggerPointerFocus"
            @click="selectOption(option)"
            @keydown="onOptionKeydown"
          >
            <span>{{ option.label }}</span>
            <Transition name="nv">
              <svg
                v-if="String(option.value) === String(props.modelValue ?? '')"
                v-bind="presence('pop')"
                class="ui-select__check"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="m5 12 4 4L19 6" />
              </svg>
            </Transition>
          </button>
        </div>
      </div>
    </Teleport>

    <input
      v-if="name"
      type="hidden"
      :name="name"
      :value="props.modelValue ?? ''"
      :disabled="disabled"
    >
  </details>
</template>
