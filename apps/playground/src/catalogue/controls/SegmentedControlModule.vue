<script setup lang="ts">
import type { SegmentOption } from '@neoverse-ui/vue';
import { UiSegmentedControl } from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import {
  appCopy,
  formatLocalized,
  localize,
  localized,
  moduleCopy,
} from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import QaPreviewMatrix from '../../features/stage/QaPreviewMatrix.vue';
import StateRow from '../../features/stage/StateRow.vue';
import { languageSegments } from '../../runtime/preference-segments';
import { themeModes } from '../../runtime/theme-runtime';
import { themeSegments } from '../../runtime/vue-theme-segments';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.segmentedControl;
const segmentedValue = ref('overview');
const segmentedOptions = computed<readonly SegmentOption[]>(() => [
  { value: 'overview', label: localize(copy.options.overview, props.locale) },
  { value: 'details', label: localize(copy.options.details, props.locale), disabled: true },
  { value: 'activity', label: localize(copy.options.activity, props.locale) },
]);
const themeOptions = computed(() => themeSegments(themeModes, props.locale));
const paletteOptions = computed(() => themeSegments(['light', 'dark'], props.locale));
function markOrigin(value: string, button: HTMLButtonElement) {
  button.dataset.segmentedOrigin = value;
}
const languageOptions = computed(() => languageSegments(props.locale));
const ariaOptions = computed<readonly SegmentOption[]>(() => [
  {
    value: 'a',
    label: localize(copy.options.sectionA, props.locale),
    ariaLabel: localize(copy.controls.sectionA, props.locale),
  },
  {
    value: 'b',
    label: localize(copy.options.sectionB, props.locale),
    ariaLabel: localize(copy.controls.sectionB, props.locale),
  },
  {
    value: 'c',
    label: localize(copy.options.sectionC, props.locale),
    ariaLabel: localize(copy.controls.sectionC, props.locale),
  },
]);
const shapeValue = ref('w');
const shapeOptions = computed<readonly SegmentOption[]>(() => [
  { value: 'd', label: 'D', ariaLabel: props.locale === 'zh' ? '按天' : 'Day' },
  { value: 'w', label: 'W', ariaLabel: props.locale === 'zh' ? '按周' : 'Week' },
  { value: 'm', label: 'M', ariaLabel: props.locale === 'zh' ? '按月' : 'Month' },
]);
const shapeCopy = {
  label: localized('Shapes', '形态'),
  hint: localized(
    'Pill is the default recessed capsule; rounded preserves concentric control corners for denser layouts.',
    '胶囊形态为默认内嵌样式；圆角矩形形态保留同心控件圆角以适配紧凑布局。',
  ),
} as const;
const surfaceCopy = {
  label: localized('Surface ownership', 'Surface 归属'),
  hint: localized(
    'surface="none" lets a grouped parent own the chrome without duplicating material layers.',
    'surface="none" 允许分组父级负责 Chrome，避免重复叠加材质层。',
  ),
} as const;
const stretchHint = localized(
  'Stretch divides the row equally between options.',
  '等宽选项占满整行。',
);
const focusCopy = {
  label: localized('Focus', '焦点'),
  hint: localized(
    'Tab to the active option to inspect the keyboard focus ring.',
    'Tab 到当前选项以查看键盘焦点环。',
  ),
} as const;
const qaCopy = {
  label: localized('Canonical QA', '规范 QA'),
  hint: localized(
    'The standalone well and selected plate are compared against the same three backdrop contexts.',
    '在三种一致的背景环境中检查独立分段控件的底槽与选中层。',
  ),
} as const;
</script>

<template>
  <StateRow
    :label="copy.states.default"
    :hint="copy.hints.keyboard"
    :locale="props.locale"
    contract-state="default"
  >
    <UiSegmentedControl
      v-model="segmentedValue"
      :aria-label="localize(copy.aria.view, props.locale)"
      :options="segmentedOptions"
    />
    <span class="basis-full text-center text-caption text-secondary">
      {{ formatLocalized(copy.controls.selected, props.locale, { value: segmentedValue }) }}
    </span>
  </StateRow>
  <StateRow :label="shapeCopy.label" :hint="shapeCopy.hint" :locale="props.locale">
    <UiSegmentedControl
      v-model="shapeValue"
      shape="pill"
      :aria-label="localize(copy.aria.view, props.locale)"
      :options="shapeOptions"
    />
    <UiSegmentedControl
      v-model="shapeValue"
      shape="rounded"
      :aria-label="localize(copy.aria.view, props.locale)"
      :options="shapeOptions"
    />
  </StateRow>
  <StateRow :label="appCopy.theme.label" :locale="props.locale">
    <UiSegmentedControl
      data-segmented-example="icon"
      variant="icon"
      default-value="light"
      :aria-label="localize(appCopy.theme.label, props.locale)"
      :options="themeOptions"
    />
    <UiSegmentedControl
      data-segmented-example="icon-label"
      variant="icon-label"
      default-value="dark"
      stretch
      :aria-label="localize(appCopy.theme.example, props.locale)"
      :options="paletteOptions"
      @option-select="markOrigin"
    />
  </StateRow>
  <StateRow :label="appCopy.language.label" :locale="props.locale">
    <UiSegmentedControl
      data-segmented-example="language"
      variant="language"
      :aria-label="localize(appCopy.language.label, props.locale)"
      :options="languageOptions"
    />
  </StateRow>
  <StateRow :label="copy.states.sizes" :hint="stretchHint" :locale="props.locale">
    <UiSegmentedControl
      :aria-label="localize(copy.controls.small, props.locale)"
      data-segmented-example="stretch"
      size="sm"
      stretch
      :options="segmentedOptions"
    />
  </StateRow>
  <StateRow
    :label="focusCopy.label"
    :hint="focusCopy.hint"
    :locale="props.locale"
    contract-state="focus"
  >
    <UiSegmentedControl
      :aria-label="localize(copy.aria.view, props.locale)"
      :options="segmentedOptions"
    />
  </StateRow>
  <StateRow :label="copy.states.disabled" :locale="props.locale" contract-state="disabled">
    <UiSegmentedControl
      :aria-label="localize(copy.controls.disabled, props.locale)"
      disabled
      :options="segmentedOptions"
    />
  </StateRow>
  <StateRow :label="copy.states.aria" :locale="props.locale">
    <UiSegmentedControl
      :aria-label="localize(copy.aria.view, props.locale)"
      :options="ariaOptions"
    />
  </StateRow>
  <StateRow :label="surfaceCopy.label" :hint="surfaceCopy.hint" :locale="props.locale">
    <UiSegmentedControl
      surface="none"
      :aria-label="localize(copy.aria.view, props.locale)"
      :options="ariaOptions"
    />
  </StateRow>
  <StateRow :label="qaCopy.label" :hint="qaCopy.hint" :locale="props.locale">
    <QaPreviewMatrix :locale="props.locale">
      <UiSegmentedControl
        :aria-label="localize(copy.aria.view, props.locale)"
        :options="ariaOptions"
      />
    </QaPreviewMatrix>
  </StateRow>
</template>
