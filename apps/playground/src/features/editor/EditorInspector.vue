<script setup lang="ts">
import { surfaceOcclusionProps } from '@neoverse-ui/glass-runtime';
import { UiIconButton, UiInput, UiNumberInput, UiSelect, UiSwitch } from '@neoverse-ui/vue';
import {
  appCopy,
  type Locale,
  type LocalizedText,
  localized,
} from '../../content/playground-content';
import { vScrollEdges } from '../../runtime/scroll-edges';
import { vRails } from '../../runtime/scrollbars';
import {
  buttonVariantOptions,
  disabled,
  loading,
  shapeLabel,
  shapeOptions,
  sizeLabel,
  sizeOptions,
  surfaceLabel,
  surfaceOptions,
  variantLabel,
} from '../specimens/shared';
import LabIcon from '../workspace/LabIcon.vue';
import type { Draft } from './drafts';

const props = defineProps<{ locale: Locale; draft: Draft; persistent: boolean }>();
const emit = defineEmits<{ close: [] }>();
const labels: Record<string, LocalizedText> = {
  variant: variantLabel,
  size: sizeLabel,
  surface: surfaceLabel,
  shape: shapeLabel,
  disabled: disabled.label,
  stretch: localized('Full width', '占满宽度'),
  validation: localized('Validation', '校验状态'),
  orientation: localized('Orientation', '方向'),
  width: localized('Width', '宽度'),
  gap: localized('Gap', '间距'),
  align: localized('Alignment', '对齐'),
  responsiveTo: localized('Responsive to', '响应依据'),
  loading: loading.label,
  placeholder: localized('Placeholder', '占位文本'),
  title: localized('Title', '标题'),
  label: localized('Label', '标签'),
  'aria-label': localized('Accessible name', '无障碍名称'),
  ariaLabel: localized('Accessible name', '无障碍名称'),
};
const options = [...buttonVariantOptions, ...sizeOptions, ...shapeOptions, ...surfaceOptions];
function option(value: string) {
  const choice = options.find((item) => item.value === value);
  return { value, label: choice?.label[props.locale] ?? value };
}

const empty = localized(
  'Edit expressions, events and state in the source file.',
  '表达式、事件和状态请直接在源码中编辑。',
);
const properties = localized('Properties', '组件属性');
const increase = localized('Increase value', '增加数值');
const decrease = localized('Decrease value', '减少数值');
</script>

<template>
  <header class="playground-shell__panel-header ui-scroll-top__header">
    <div class="playground-shell__panel-title">
      <h2 id="inspector-title" class="text-title-sm font-title text-primary">
        {{ properties[locale] }}
      </h2>
      <UiIconButton
        v-if="!persistent"
        variant="ghost"
        surface="none"
        size="sm"
        :label="appCopy.inspector.close[locale]"
        @click="emit('close')"
      >
        <LabIcon name="close" />
      </UiIconButton>
      <span v-else class="font-mono text-caption text-secondary">{{ draft.filename }}</span>
    </div>
  </header>
  <div
    v-scroll-edges
    v-rails:both
    v-bind="surfaceOcclusionProps"
    class="playground-shell__panel-body playground-inspector ui-scroll-top__viewport ui-scrollbar-gutter"
  >
    <section v-for="(component, index) in draft.components" :key="`${index}-${component.name}`">
      <h3 class="text-title-sm font-title text-primary">{{ component.name }}</h3>
      <div
        v-for="field in component.fields"
        :key="field.key"
        :data-specimen-control="field.key"
        class="grid min-w-0 gap-1"
      >
        <UiSwitch
          v-if="typeof field.value === 'boolean'"
          :model-value="field.value"
          @update:model-value="draft.source = field.update($event)"
        >
          {{ labels[field.key]?.[locale] ?? field.key }}
        </UiSwitch>
        <template v-else>
          <span class="text-body-sm text-primary">{{
            labels[field.key]?.[locale] ?? field.key
          }}</span>
          <UiSelect
            v-if="field.choices"
            :aria-label="labels[field.key]?.[locale] ?? field.key"
            :options="field.choices.map(option)"
            :model-value="field.value"
            @update:model-value="draft.source = field.update($event)"
          />
          <UiNumberInput
            v-else-if="typeof field.value === 'number'"
            :aria-label="labels[field.key]?.[locale] ?? field.key"
            :model-value="field.value"
            :increment-label="increase[locale]"
            :decrement-label="decrease[locale]"
            @update:model-value="
              typeof $event === 'number' && (draft.source = field.update($event))
            "
          />
          <UiInput
            v-else
            :aria-label="labels[field.key]?.[locale] ?? field.key"
            :model-value="field.value"
            @update:model-value="draft.source = field.update($event)"
          />
        </template>
      </div>
    </section>
    <p class="text-body-sm text-secondary">{{ empty[locale] }}</p>
  </div>
</template>
