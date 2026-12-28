<script setup lang="ts">
import {
  type AnchoredOverlayOptions,
  bridgeAnchoredPortalScope,
  hideAnchoredOverlay,
  installAnchoredPortalTabOrder,
  isOverlayOpen,
  showAnchoredOverlay,
  stopOverlayTracking,
} from '@neoverse-ui/overlay-runtime';
import { cssVariables, getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, onMounted, ref, shallowRef, useId, watch } from 'vue';
import type { HoverCardProps } from '../../types';
import { presence } from '../motion/presence';

const fallbackOpenClass = 'ui-overlay-panel--fallback-open';
const inheritedProperties = [
  ...Object.values(cssVariables.components.hoverCard),
  ...Object.values(cssVariables.components.overlay),
];

const props = withDefaults(defineProps<HoverCardProps>(), {
  open: undefined,
  defaultOpen: false,
  openDelay: 300,
  closeDelay: 160,
  disabled: false,
  placement: 'auto',
});
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const triggerRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const portalHost = ref<HTMLElement | null>(null);
const portalTarget = shallowRef<HTMLElement | null>(null);
const mounted = ref(false);
const syncRevision = ref(0);
let closing = false;
const panelId = `${useId()}-hover-card`;
const internalOpen = ref(props.defaultOpen);
const resolvedOpen = computed(() => props.open ?? internalOpen.value);
const expandedOpen = computed(() => resolvedOpen.value && !props.disabled);
let openTimer: ReturnType<typeof setTimeout> | undefined;
let closeTimer: ReturnType<typeof setTimeout> | undefined;

function setOpen(value: boolean) {
  if (props.open === undefined) internalOpen.value = value;
  else syncRevision.value += 1;
  emit('update:open', value);
}

function clearTimers() {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
}

function openNow() {
  clearTimers();
  if (!props.disabled && !resolvedOpen.value && !closing) setOpen(true);
}

function dismiss() {
  clearTimers();
  setOpen(false);
}

function scheduleOpen(event: PointerEvent) {
  if (event.pointerType === 'touch') return;
  clearTimers();
  if (props.disabled || resolvedOpen.value) return;
  if (props.openDelay <= 0) openNow();
  else openTimer = setTimeout(openNow, props.openDelay);
}

function scheduleClose(event: PointerEvent) {
  if (event.pointerType === 'touch') return;
  const panel = panelRef.value;
  const next = event.relatedTarget;
  if (next instanceof Node && (panel?.contains(next) || triggerRef.value?.contains(next))) return;
  if (panel?.contains(panel.ownerDocument.activeElement)) return;
  clearTimers();
  if (!expandedOpen.value) return;
  if (props.closeDelay <= 0) dismiss();
  else closeTimer = setTimeout(dismiss, props.closeDelay);
}

function onPanelToggle(event: Event) {
  const panel = event.currentTarget as HTMLElement;
  const newState = (event as ToggleEvent).newState;
  if (newState === 'closed' && expandedOpen.value && !isOverlayOpen(panel, fallbackOpenClass)) {
    dismiss();
  }
}

onMounted(() => {
  const panel = panelRef.value;
  if (panel) portalTarget.value = panel.ownerDocument.body;
  mounted.value = true;
});

watch(
  [mounted, expandedOpen, () => props.placement, syncRevision],
  ([ready, expanded, placement], _, onCleanup) => {
    const trigger = triggerRef.value;
    const overlay = panelRef.value;
    if (!ready || !trigger || !overlay) return;
    const options: AnchoredOverlayOptions = {
      trigger,
      overlay,
      gapVariable: '--neoverse-overlay-gap',
      leftVariable: '--neoverse-overlay-left',
      topVariable: '--neoverse-overlay-top',
      fallbackOpenClass,
      placement,
      manual: true,
      topLayer: false,
      onDismiss: dismiss,
    };
    if (!expanded) {
      closing = true;
      hideAnchoredOverlay(options);
      closing = false;
      return;
    }
    const host = portalTarget.value && portalHost.value;
    const stopBridging = host && bridgeAnchoredPortalScope(trigger, host, inheritedProperties);
    showAnchoredOverlay(options);
    const stopTabOrder =
      host &&
      installAnchoredPortalTabOrder(trigger, overlay, () => {
        hideAnchoredOverlay(options);
        dismiss();
      });
    onCleanup(() => {
      stopBridging?.();
      stopTabOrder?.();
      stopOverlayTracking(overlay);
    });
  },
  { flush: 'post' },
);

watch(
  [expandedOpen, () => props.disabled],
  (_, __, onCleanup) => {
    onCleanup(clearTimers);
  },
  { immediate: true, flush: 'sync' },
);
</script>

<template>
  <button
    ref="triggerRef"
    class="ui-hover-card__trigger"
    data-neoverse-size-motion
    type="button"
    :disabled="props.disabled"
    :aria-controls="panelId"
    :aria-expanded="expandedOpen"
    aria-haspopup="dialog"
    :aria-describedby="expandedOpen ? panelId : undefined"
    @pointerenter="scheduleOpen"
    @pointerleave="scheduleClose"
    @focusin="openNow"
    @click="openNow"
  >
    <span class="ui-overlay-trigger__content" data-neoverse-size-motion-label="flow">
      <span><slot name="trigger" /></span>
    </span>
  </button>

  <Teleport :to="portalTarget ?? 'body'" :disabled="portalTarget === null">
    <div ref="portalHost" class="ui-overlay-portal">
      <div
        :id="panelId"
        ref="panelRef"
        class="ui-overlay-panel ui-hover-card nv-presence"
        :class="getSurfaceClass('auto', 'overlay')"
        data-surface="auto"
        role="dialog"
        :aria-label="props.ariaLabel"
        :inert="!expandedOpen"
        v-bind="presence('fade', 'top')"
        @pointerenter="clearTimers"
        @pointerleave="scheduleClose"
        @focusin="clearTimers"
        @toggle="onPanelToggle"
      >
        <div class="ui-hover-card__content">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
