<script setup lang="ts">
import { observePresenceExit, presenceVanishClassName } from '@neoverse-ui/motion';
import { ref, watchPostEffect } from 'vue';
import type { TagProps } from '../../types';

const props = withDefaults(defineProps<TagProps>(), {
  variant: 'neutral',
  size: 'md',
  selected: false,
  interactive: false,
  removable: false,
  disabled: false,
  removeLabel: 'Remove',
});
const emit = defineEmits<{
  'update:selected': [value: boolean];
  remove: [];
}>();

const tag = ref<HTMLElement | null>(null);
const leaving = ref(false);

function remove() {
  if (props.disabled || leaving.value) return;
  // An entrance preset (including Stagger) does not own removal.
  if (tag.value?.hasAttribute('data-neoverse-managed-exit')) emit('remove');
  else leaving.value = true;
}

watchPostEffect((onCleanup) => {
  if (!leaving.value) return;
  if (props.disabled || !props.removable) {
    leaving.value = false;
    return;
  }
  const dispose = observePresenceExit(tag.value, () => {
    leaving.value = false;
    emit('remove');
  });
  if (dispose) onCleanup(dispose);
});

function select() {
  if (props.disabled) return;
  emit('update:selected', !props.selected);
}
</script>

<template>
  <span
    ref="tag"
    class="ui-tag"
    :class="leaving ? presenceVanishClassName : undefined"
    data-neoverse-size-motion
    :data-variant="props.variant"
    :data-ui-radius="props.radius"
    :data-size="props.size"
    :data-selected="props.selected ? 'true' : undefined"
    :data-interactive="props.interactive ? '' : undefined"
    :data-disabled="props.disabled ? '' : undefined"
  >
    <button
      v-if="props.interactive"
      class="ui-tag__action"
      type="button"
      :disabled="props.disabled"
      :aria-pressed="props.selected"
      @click="select"
    >
      <span class="ui-tag__label" data-neoverse-size-motion-label><slot /></span>
    </button>
    <span v-else class="ui-tag__label" data-neoverse-size-motion-label><slot /></span>
    <button
      v-if="props.removable"
      class="ui-tag__remove"
      type="button"
      :disabled="props.disabled"
      :aria-label="props.removeLabel"
      :title="props.removeLabel"
      @click.stop="remove"
    >
      <svg class="ui-tag__remove-glyph" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m6 6 12 12M18 6 6 18" />
      </svg>
    </button>
  </span>
</template>
