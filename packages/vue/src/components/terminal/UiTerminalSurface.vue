<script setup lang="ts">
import { attachLayoutSizeMotion } from '@neoverse-ui/motion';
import { computed, onBeforeUnmount, onMounted, ref, useAttrs } from 'vue';
import type { TerminalSurfaceProps, TerminalWindowAction } from '../../types';
import UiIconButton from '../actions/UiIconButton.vue';
import UiSurface from '../surfaces/UiSurface.vue';
import TerminalSegmentIconGlyph from './TerminalSegmentIconGlyph.vue';
import TerminalWindowControls from './TerminalWindowControls.vue';
import {
  readTerminalNavigatorHints,
  resolveTerminalTitlebar,
  type TerminalNavigatorHints,
} from './terminal-environment';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TerminalSurfaceProps>(), {
  density: 'compact',
  surface: 'auto',
  titlebar: 'default',
  maximized: undefined,
  showExpand: true,
  maximizeLabel: 'Expand terminal',
  restoreLabel: 'Restore terminal',
});
const emit = defineEmits<{ windowAction: [action: TerminalWindowAction] }>();
const attrs = useAttrs();
const browserHints = ref<TerminalNavigatorHints>();
const internalMaximized = ref(false);
const expanded = computed(() => props.maximized ?? internalMaximized.value);
const body = ref<HTMLElement>();
let detachMotion: (() => void) | undefined;
onMounted(() => {
  browserHints.value = readTerminalNavigatorHints();
  const root = body.value?.parentElement;
  if (root) {
    detachMotion = attachLayoutSizeMotion(root, {
      targets: ':scope > .ui-terminal-surface__body',
      attributes: ['data-maximized'],
      rootAttributesOnly: true,
      singleLineLabels: false,
    });
  }
});
onBeforeUnmount(() => detachMotion?.());
const activeTitlebar = computed(() => resolveTerminalTitlebar(props.titlebar, browserHints.value));
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, 'data-neoverse-size-motion': _sizeMotion, ...rest } = attrs;
  return rest;
});
function toggleExpansion() {
  if (props.maximized === undefined) internalMaximized.value = !expanded.value;
  emit('windowAction', 'maximize');
}
</script>

<template>
  <UiSurface
    as="section"
    v-bind="forwardedAttrs"
    :class="['ui-terminal-surface', attrs.class]"
    :style="attrs.style"
    :surface="props.surface"
    :aria-label="props.ariaLabel ?? props.title"
    :data-density="props.density"
    :data-titlebar="activeTitlebar"
    :data-maximized="expanded ? 'true' : undefined"
    :data-neoverse-size-motion="undefined"
  >
    <header class="ui-terminal-surface__header">
      <slot name="header">
        <TerminalWindowControls v-if="activeTitlebar === 'macos'" />
        <div class="ui-terminal-surface__title-group">
          <span
            v-if="activeTitlebar !== 'macos'"
            class="ui-terminal-surface__app-icon"
            aria-hidden="true"
          >
            <TerminalSegmentIconGlyph name="terminal" />
          </span>
          <span class="ui-terminal-surface__title">{{ props.title }}</span>
          <div v-if="$slots.status" class="ui-terminal-surface__status"><slot name="status" /></div>
        </div>
        <div
          v-if="$slots.actions || props.showExpand"
          class="ui-terminal-surface__actions"
          role="toolbar"
          :aria-label="`${props.title} actions`"
        >
          <slot name="actions" />
          <UiIconButton
            v-if="props.showExpand"
            variant="ghost"
            size="sm"
            :label="expanded ? props.restoreLabel : props.maximizeLabel"
            :title="expanded ? props.restoreLabel : props.maximizeLabel"
            :aria-expanded="expanded"
            data-window-action="maximize"
            @click="toggleExpansion"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path v-if="expanded" d="M8 3v5H3m18 0h-5V3M3 16h5v5m8 0v-5h5" />
              <path v-else d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
            </svg>
          </UiIconButton>
        </div>
      </slot>
    </header>
    <div ref="body" class="ui-terminal-surface__body"><slot /></div>
  </UiSurface>
</template>
