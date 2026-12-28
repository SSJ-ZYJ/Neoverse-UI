<script setup lang="ts">
import {
  type FormControlValue,
  UiButton,
  UiInput,
  UiNumberInput,
  UiSelect,
  UiSlider,
  UiSwitch,
} from '@neoverse-ui/vue';
import { computed } from 'vue';
import { type Locale, localize, localized } from '../../content/playground-content';
import type { SpecimenField } from '../specimens/lab-specimen-config';

const props = defineProps<{ field: SpecimenField; locale: Locale }>();
const emit = defineEmits<{ edit: [value: unknown] }>();
const id = computed(() => `inspector-control-${props.field.source}-${props.field.key}`);
const inheritOption = -1;
const copy = {
  default: localized('Component default', '组件默认值'),
  modified: localized('Modified', '已修改'),
  inherit: localized('Use component default', '使用组件默认值'),
  increase: localized('Increase value', '增加数值'),
  decrease: localized('Decrease value', '减少数值'),
};
const label = computed(() => localize(props.field.label, props.locale));
const inlineStatus = computed(
  () => props.field.kind === 'select' || (props.field.kind === 'number' && !props.field.inherits),
);
const options = computed(() => {
  const { field, locale } = props;
  if (field.kind !== 'select') return [];
  const choices = field.options.map(({ value, label }) => ({
    value,
    label: localize(label, locale),
  }));
  return field.inherits
    ? [{ value: inheritOption, label: localize(copy.default, locale) }, ...choices]
    : choices;
});

function choose(value: FormControlValue): void {
  emit('edit', value === inheritOption ? undefined : value);
}
</script>

<template>
  <div class="grid min-w-0 gap-1" :data-specimen-control="field.key" data-neoverse-size-motion>
    <UiSwitch
      v-if="field.kind === 'boolean'"
      :model-value="field.value === true"
      :disabled="field.disabled"
      @update:model-value="emit('edit', $event)"
    >
      {{ label }}
    </UiSwitch>
    <template v-else>
      <div v-if="inlineStatus" class="playground-inspector__field-header">
        <label v-if="field.kind === 'select'" :for="id" class="min-w-0 text-body-sm text-primary">
          {{ label }}
        </label>
        <span v-else class="min-w-0 truncate text-body-sm text-primary">{{ label }}</span>
        <span
          class="playground-inspector__field-status text-caption text-secondary"
          data-neoverse-static-readout
          >{{
            field.edited ? localize(copy.modified, locale) : '\u00a0'
          }}</span
        >
      </div>
      <span v-else-if="field.kind === 'number'" class="text-body-sm text-primary">{{ label }}</span>
      <label v-else :for="id" class="text-body-sm text-primary">{{ label }}</label>
      <UiSelect
        v-if="field.kind === 'select'"
        :id="id"
        :aria-label="label"
        :model-value="typeof field.value === 'string' ? field.value : inheritOption"
        :options="options"
        :disabled="field.disabled"
        class="w-full min-w-0"
        @update:model-value="choose"
      />
      <UiInput
        v-else-if="field.kind === 'text'"
        :id="id"
        :model-value="typeof field.value === 'string' ? field.value : ''"
        :disabled="field.disabled"
        @update:model-value="emit('edit', $event)"
      />
      <UiNumberInput
        v-else-if="field.kind === 'number' && field.editor !== 'slider'"
        :aria-label="label"
        :min="field.min"
        :max="field.max"
        :step="field.step ?? 1"
        :precision="field.precision ?? 0"
        :model-value="typeof field.value === 'number' ? field.value : null"
        :placeholder="field.inherits ? localize(copy.default, locale) : ''"
        :increment-label="localize(copy.increase, locale)"
        :decrement-label="localize(copy.decrease, locale)"
        :disabled="field.disabled"
        class="w-full min-w-0"
        @update:model-value="typeof $event === 'number' && emit('edit', $event)"
      />
      <UiSlider
        v-else
        :input-id="id"
        :aria-label="label"
        :min="field.min"
        :max="field.max"
        :step="field.step ?? 'any'"
        :model-value="typeof field.value === 'number' ? field.value : (field.min + field.max) / 2"
        :disabled="field.disabled"
        @update:model-value="typeof $event === 'number' && emit('edit', $event)"
      />
    </template>
    <p v-if="field.edited && !inlineStatus" class="text-caption text-secondary">
      {{ localize(copy.modified, locale) }}
    </p>
    <template v-if="field.inherits && field.kind !== 'select'">
      <UiButton
        v-if="field.edited"
        size="sm"
        variant="ghost"
        surface="none"
        class="justify-self-start"
        @click="emit('edit', undefined)"
      >
        {{ localize(copy.inherit, locale) }}
      </UiButton>
      <p v-else class="text-caption text-secondary">{{ localize(copy.default, locale) }}</p>
    </template>
  </div>
</template>
