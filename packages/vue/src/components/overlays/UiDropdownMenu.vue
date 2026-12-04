<script setup lang="ts">
import {
  type AnchoredOverlayOptions,
  focusElement,
  hideAnchoredOverlay,
  installFocusModality,
  isOverlayOpen,
  markPointerModality,
  showAnchoredOverlay,
  stopOverlayTracking,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import type { ButtonSize, ButtonVariant, DropdownMenuItem, DropdownMenuProps } from '../../types';
import { buttonSizeClasses, buttonVariantClasses } from '../actions/classes';
import { presence } from '../motion/presence';

const props = withDefaults(defineProps<DropdownMenuProps>(), {
  open: undefined,
  defaultOpen: false,
  disabled: false,
  placement: 'auto',
  triggerVariant: 'secondary',
  triggerSize: 'md',
});
const emit = defineEmits<{
  'update:open': [value: boolean];
  select: [item: DropdownMenuItem];
}>();

const triggerClasses = computed(() => [
  'ui-dropdown-menu__trigger',
  'ui-button',
  getSurfaceClass('auto', 'control'),
  buttonVariantClasses[props.triggerVariant as ButtonVariant] ?? buttonVariantClasses.secondary,
  buttonSizeClasses[props.triggerSize as ButtonSize] ?? buttonSizeClasses.md,
]);

const triggerRef = ref<HTMLButtonElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const panelId = `${useId()}-menu`;
const ignoreDisabledNativeClose = ref(false);
const internalOpen = ref(props.defaultOpen);
const resolvedOpen = computed(() => props.open ?? internalOpen.value);
const expandedOpen = computed(() => resolvedOpen.value && !props.disabled);

function setOpen(value: boolean) {
  if (props.open === undefined) internalOpen.value = value;
  emit('update:open', value);
}

function overlayOptions(): AnchoredOverlayOptions | undefined {
  const trigger = triggerRef.value;
  const overlay = panelRef.value;
  if (trigger === null || overlay === null) return undefined;

  return {
    trigger,
    overlay,
    gapVariable: '--neoverse-overlay-gap',
    leftVariable: '--neoverse-overlay-left',
    topVariable: '--neoverse-overlay-top',
    placement: props.placement,
    fallbackOpenClass: 'ui-overlay-panel--fallback-open',
    onDismiss: () => void requestDismiss(),
  };
}

function menuItems(): HTMLButtonElement[] {
  return Array.from(
    panelRef.value?.querySelectorAll<HTMLButtonElement>('.ui-dropdown-menu__item:not(:disabled)') ??
      [],
  );
}

function focusFirstItem() {
  requestAnimationFrame(() => {
    const panel = panelRef.value;
    if (expandedOpen.value && panel && isOverlayOpen(panel, 'ui-overlay-panel--fallback-open')) {
      focusElement(menuItems()[0], { preventScroll: true });
    }
  });
}

async function syncOverlay(value: boolean) {
  await nextTick();
  const options = overlayOptions();
  if (options === undefined) return;
  if (value && !props.disabled) {
    showAnchoredOverlay(options);
    focusFirstItem();
  } else {
    if (props.disabled && isOverlayOpen(options.overlay, options.fallbackOpenClass)) {
      ignoreDisabledNativeClose.value = true;
    }
    hideAnchoredOverlay(options);
  }
}

async function requestDismiss() {
  setOpen(false);
  await nextTick();
  await syncOverlay(resolvedOpen.value);
}

function toggleOpen() {
  if (props.disabled) return;
  setOpen(!resolvedOpen.value);
}

function onTriggerPointerDown(event: PointerEvent) {
  const trigger = event.currentTarget as HTMLElement;
  trigger.dataset.neoverseFocusOrigin = 'pointer';
  markPointerModality(trigger.ownerDocument);
}

function onTriggerBlur(event: FocusEvent) {
  delete (event.currentTarget as HTMLElement).dataset.neoverseFocusOrigin;
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (!expandedOpen.value || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
  event.preventDefault();
  const items = menuItems();
  focusElement(event.key === 'ArrowDown' ? items[0] : items.at(-1), { modality: 'keyboard' });
}

function closeAndRestoreFocus() {
  setOpen(false);
  void nextTick(() => focusElement(triggerRef.value, { preventScroll: true }));
}

function onPanelToggle(event: Event) {
  const panel = event.currentTarget as HTMLElement;
  const newState = (event as Event & { newState?: 'open' | 'closed' }).newState;
  if (newState === 'open') {
    ignoreDisabledNativeClose.value = false;
    return;
  }
  if (newState === 'closed' && ignoreDisabledNativeClose.value) {
    ignoreDisabledNativeClose.value = false;
    return;
  }
  if (isOverlayOpen(panel, 'ui-overlay-panel--fallback-open')) return;

  stopOverlayTracking(panel);
  if (expandedOpen.value) void requestDismiss();
}

function selectItem(item: DropdownMenuItem) {
  if (item.disabled) return;
  emit('select', item);
  closeAndRestoreFocus();
}

function focusRelative(current: HTMLButtonElement, direction: 1 | -1) {
  const items = menuItems();
  if (items.length === 0) return;
  const index = items.indexOf(current);
  const next = items[(index + direction + items.length) % items.length];
  focusElement(next, { modality: 'keyboard' });
}

function onMenuKeydown(event: KeyboardEvent) {
  if (event.key === 'Tab') {
    const closeImmediately = event.shiftKey;
    queueMicrotask(() => {
      if (closeImmediately || !panelRef.value?.contains(document.activeElement)) {
        void requestDismiss();
      }
    });
    return;
  }

  const current = event.target;
  if (!(current instanceof HTMLButtonElement)) return;

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    focusRelative(current, event.key === 'ArrowDown' ? 1 : -1);
    return;
  }

  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    const items = menuItems();
    focusElement(event.key === 'Home' ? items[0] : items.at(-1), { modality: 'keyboard' });
  }
}

watch(
  () => [resolvedOpen.value, props.disabled, props.placement] as const,
  ([value]) => {
    void syncOverlay(value);
  },
  { immediate: true },
);

onMounted(() => {
  if (typeof document !== 'undefined') installFocusModality(document);
});

onBeforeUnmount(() => {
  const options = overlayOptions();
  if (options !== undefined) hideAnchoredOverlay(options);
});
</script>

<template>
  <span class="ui-dropdown-menu">
    <button
      ref="triggerRef"
      :class="triggerClasses"
      data-surface="auto"
      data-neoverse-size-motion
      type="button"
      aria-haspopup="menu"
      :aria-expanded="expandedOpen"
      :aria-controls="panelId"
      :disabled="props.disabled"
      @pointerdown="onTriggerPointerDown"
      @blur="onTriggerBlur"
      @keydown="onTriggerKeydown"
      @click="toggleOpen"
    >
      <slot name="trigger" />
    </button>

    <div
      ref="panelRef"
      :id="panelId"
      class="ui-overlay-panel ui-dropdown-menu__panel nv-presence"
      :class="getSurfaceClass('auto', 'overlay')"
      data-surface="auto"
      popover="auto"
      role="menu"
      :aria-label="props.ariaLabel"
      v-bind="presence('pop', 'top')"
      @toggle="onPanelToggle"
      @keydown="onMenuKeydown"
    >
      <button
        v-for="item in props.items"
        :key="item.id"
        class="ui-dropdown-menu__item"
        type="button"
        tabindex="-1"
        :role="item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'"
        :aria-checked="item.checked === undefined ? undefined : Boolean(item.checked)"
        :disabled="item.disabled"
        :data-tone="item.tone ?? 'default'"
        @click="selectItem(item)"
      >
        <slot name="item" :item="item">
          <span
            v-if="item.checked !== undefined"
            class="ui-dropdown-menu__check"
            aria-hidden="true"
            >{{
              item.checked ? '✓' : ''
            }}</span
          >
          <span class="ui-dropdown-menu__label">{{ item.label }}</span>
          <span v-if="item.shortcut" class="ui-dropdown-menu__shortcut">{{ item.shortcut }}</span>
        </slot>
      </button>
    </div>
  </span>
</template>
