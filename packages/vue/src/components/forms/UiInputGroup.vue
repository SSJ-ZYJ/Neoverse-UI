<script setup lang="ts">
import { useSlots } from 'vue';
import type { InputGroupProps } from '../../types';

const props = withDefaults(defineProps<InputGroupProps>(), {
  disabled: false,
  validation: 'none',
});
const slots = useSlots();
</script>

<template>
  <fieldset
    class="ui-input-group"
    :aria-label="props.ariaLabel"
    :data-disabled="props.disabled ? '' : undefined"
    :data-validation="props.validation"
  >
    <span v-if="slots.prefix" class="ui-input-group__addon ui-input-group__addon--prefix"
      ><slot name="prefix" /></span
    >
    <div class="ui-input-group__control"><slot /></div>
    <span v-if="slots.suffix" class="ui-input-group__addon ui-input-group__addon--suffix"
      ><slot name="suffix" /></span
    >
  </fieldset>
</template>
