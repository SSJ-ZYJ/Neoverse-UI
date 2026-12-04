<script setup lang="ts">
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

function select() {
  if (props.disabled) return;
  emit('update:selected', !props.selected);
}
</script>

<template>
  <span
    class="ui-tag"
    data-neoverse-size-motion
    :data-variant="props.variant"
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
      @click.stop="emit('remove')"
    >
      <svg class="ui-tag__remove-glyph" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m6 6 12 12M18 6 6 18" />
      </svg>
    </button>
  </span>
</template>
