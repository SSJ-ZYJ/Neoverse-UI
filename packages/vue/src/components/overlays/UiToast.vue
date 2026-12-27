<script setup lang="ts">
import { bridgePortalMaterialScope } from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, onMounted, ref, useSlots, useTemplateRef, watch, watchPostEffect } from 'vue';
import type { ToastProps } from '../../types';
import UiPresence from '../motion/UiPresence.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ToastProps>(), {
  open: false,
  variant: 'neutral',
  dismissLabel: 'Dismiss',
});
const emit = defineEmits<{ 'update:open': [value: boolean]; action: [] }>();
const mounted = ref(false);
const materialSource = useTemplateRef<HTMLSpanElement>('materialSource');
const host = useTemplateRef<HTMLDivElement>('host');
const slots = useSlots();
const presentation = () => props.presentation ?? (slots.action ? 'action' : 'compact');
const actionOnly = computed(() => props.presentation === 'action-only');
const duration = computed(
  () => props.duration ?? (props.presentation === 'notification' || actionOnly.value ? 0 : 4000),
);
const visibleMessage = computed<string>((previous) =>
  props.open ? props.message : (previous ?? props.message),
);
const hovered = ref(false);
const focused = ref(false);

watch(
  [mounted, () => props.open, duration, () => props.resetKey, hovered, focused],
  (_, __, onCleanup) => {
    if (!props.open) {
      hovered.value = false;
      focused.value = false;
      return;
    }
    if (!mounted.value || hovered.value || focused.value || duration.value <= 0) return;
    const timer = setTimeout(() => emit('update:open', false), duration.value);
    onCleanup(() => clearTimeout(timer));
  },
);
watchPostEffect((onCleanup) => {
  if (!materialSource.value || !host.value) return;
  const disconnect = bridgePortalMaterialScope(materialSource.value, host.value);
  if (disconnect) onCleanup(disconnect);
});
onMounted(() => {
  mounted.value = true;
});
</script>

<template>
  <span v-if="mounted" ref="materialSource" hidden />
  <Teleport v-if="mounted" to="body">
    <div ref="host" class="ui-toast-container">
      <div
        v-bind="$attrs"
        class="ui-toast"
        :class="`ui-toast--${variant}`"
        :data-presentation="presentation()"
        :role="variant === 'danger' ? 'alert' : 'status'"
        @pointerenter="hovered = true"
        @pointerleave="hovered = false"
        @focusin="focused = true"
        @focusout="focused = false"
      >
        <UiPresence
          :show="open"
          variant="rise"
          class="ui-toast__surface"
          :class="getSurfaceClass('auto', 'overlay')"
          data-surface="auto"
          data-neoverse-glass-occluder="topmost"
          data-neoverse-surface-overflow="visible"
          data-neoverse-surface-hover="static"
        >
          <button
            v-if="actionOnly"
            class="ui-toast__single-action"
            type="button"
            @click="emit('action')"
          >
            {{ visibleMessage }}
          </button>
          <template v-else>
            <span class="ui-toast__indicator" aria-hidden="true" />
            <div class="ui-toast__message"><slot>{{ visibleMessage }}</slot></div>
            <div v-if="$slots.action" class="ui-toast__action"><slot name="action" /></div>
          </template>
        </UiPresence>
        <UiPresence
          v-if="!actionOnly"
          as="button"
          :show="open"
          variant="rise"
          class="ui-toast__dismiss"
          :class="getSurfaceClass('auto', 'overlay')"
          type="button"
          data-surface="auto"
          data-neoverse-glass-occluder="topmost"
          data-neoverse-surface-overflow="visible"
          data-neoverse-surface-hover="static"
          :aria-label="dismissLabel"
          @click="emit('update:open', false)"
        >
          <span class="ui-toast__dismiss-wash" aria-hidden="true" />
          <svg
            class="ui-toast__dismiss-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </UiPresence>
      </div>
    </div>
  </Teleport>
</template>
