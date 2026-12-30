<script setup lang="ts">
import { useAttrs } from 'vue';
import type { TerminalEchoProps, TerminalPromptSegment } from '../../types';
import TerminalPromptSegments from './TerminalPromptSegments.vue';
import TerminalScrollRow from './TerminalScrollRow.vue';

defineOptions({ name: 'UiTerminalEcho', inheritAttrs: false });

const props = withDefaults(defineProps<TerminalEchoProps>(), {
  symbol: '❯',
  segments: () => [],
  preset: 'tokyo-night',
  error: false,
});
defineSlots<{ segment?: (props: { segment: TerminalPromptSegment }) => unknown }>();
const attrs = useAttrs();
</script>

<template>
  <div
    v-bind="attrs"
    :class="['ui-terminal-echo', attrs.class]"
    :style="attrs.style"
    :data-preset="props.preset"
    :data-error="props.error ? 'true' : 'false'"
    data-readonly="true"
  >
    <TerminalScrollRow
      v-if="props.segments.length > 0"
      viewport-class="ui-terminal-prompt__context"
    >
      <TerminalPromptSegments :segments="props.segments">
        <template v-if="$slots.segment" #segment="{ segment }">
          <slot name="segment" :segment="segment" />
        </template>
      </TerminalPromptSegments>
    </TerminalScrollRow>
    <div class="ui-terminal-echo__entry">
      <span class="ui-terminal-prompt__symbol" aria-hidden="true">{{ props.symbol }}</span>
      <span class="ui-terminal-echo__text">{{ props.text }}</span>
    </div>
  </div>
</template>
