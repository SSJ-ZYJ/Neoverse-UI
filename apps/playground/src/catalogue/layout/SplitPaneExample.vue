<script setup lang="ts">
import type { LayoutBreakpoint, SplitPaneOrientation } from '@neoverse-ui/tokens';
import {
  UiBadge,
  UiButton,
  UiCard,
  UiContainer,
  UiSegmentedControl,
  UiSlider,
  UiSplitPane,
  UiStack,
} from '@neoverse-ui/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { type Locale, localize, localized } from '../../content/locale';
import './layout-demo.css';
import { vRails } from '../../runtime/scrollbars';
import { attachPresetLayoutMotion } from './preset-layout-motion';

const props = defineProps<{ locale: Locale }>();

const size = ref(38);
const width = ref(52);
const orientation = ref<SplitPaneOrientation>('horizontal');
const stackBelow = ref<'none' | LayoutBreakpoint>('md');
const motionRoot = ref<HTMLElement>();
let layoutMotion: ReturnType<typeof attachPresetLayoutMotion> | undefined;

onMounted(() => {
  if (motionRoot.value) layoutMotion = attachPresetLayoutMotion(motionRoot.value, '.ui-split-pane');
});
onBeforeUnmount(() => layoutMotion?.dispose());

watch([orientation, stackBelow], async () => {
  layoutMotion?.capture();
  await nextTick();
  layoutMotion?.reconcile();
});

const splitStyle = computed(() =>
  orientation.value === 'vertical' ? { blockSize: '22rem' } : { minBlockSize: '12rem' },
);

const copy = {
  title: localized('Split pane workspace', '可调分栏工作区'),
  hint: localized(
    'Drag the divider, use arrow keys (Shift for 5× step), Home/End for bounds, or press Enter / double-click to restore.',
    '拖拽分隔条，或用方向键（Shift 五倍步长）、Home/End 到达边界，按 Enter 或双击恢复默认比例。',
  ),
  stackHint: localized(
    'Responsive stacking applies to horizontal panes; vertical panes keep the saved ratio.',
    '响应式堆叠仅作用于左右分栏；上下分栏保持已保存的比例。',
  ),
  width: localized('Container width', '容器宽度'),
  ratio: localized('Primary pane', '主栏比例'),
  reset: localized('Restore 38%', '恢复 38%'),
  orientation: localized('Orientation', '分栏方向'),
  horizontal: localized('Horizontal', '左右分栏'),
  vertical: localized('Vertical', '上下分栏'),
  stack: localized('Stack below', '窄容器堆叠'),
  none: localized('Never', '不堆叠'),
  primaryTitle: localized('Outline & filters', '目录与筛选'),
  primaryBody: localized(
    'Minimum 20%. When stacked below the container breakpoint, the divider hides and restores this split once widened.',
    '最小宽度 20%。容器窄于断点时自动纵向堆叠并隐藏分隔条，拉宽后保持原有比例。',
  ),
  secondaryTitle: localized('Document inspector', '内容主视图'),
  secondaryBody: localized(
    'Minimum 25%. Both panes keep min-inline-size: 0 so long identifiers wrap without breaking the split.',
    '最小宽度 25%。两栏均设置 min-inline-size: 0，长词换行不撑破布局。',
  ),
} as const;

const t = (key: keyof typeof copy) => localize(copy[key], props.locale);

const orientationOptions = computed(() => [
  { value: 'horizontal', label: t('horizontal') },
  { value: 'vertical', label: t('vertical') },
]);

const stackOptions = computed(() => [
  { value: 'none', label: t('none') },
  { value: 'md', label: 'md (40rem)' },
  { value: 'lg', label: 'lg (56rem)' },
]);

function restoreDefault(): void {
  size.value = 38;
}
</script>

<template>
  <section class="layout-demo-panel" data-contract-split-pane>
    <header class="layout-demo-heading">
      <div class="layout-demo-toolbar">
        <h4>{{ t('title') }}</h4>
        <div class="flex flex-wrap items-center gap-2">
          <UiBadge size="sm" variant="info" data-split-ratio>{{ Math.round(size) }}%</UiBadge>
          <UiButton size="sm" variant="secondary" data-split-reset @click="restoreDefault">
            {{ t('reset') }}
          </UiButton>
        </div>
      </div>
      <p>{{ t('hint') }}</p>
    </header>

    <UiStack
      :direction="{ base: 'column', md: 'row' }"
      :gap="3"
      align="center"
      justify="between"
      wrap="wrap"
    >
      <UiSegmentedControl
        v-model="orientation"
        size="sm"
        :options="orientationOptions"
        :aria-label="t('orientation')"
        data-contract-split-orientation
      />
      <UiSegmentedControl
        v-model="stackBelow"
        size="sm"
        :options="stackOptions"
        :aria-label="t('stack')"
        :disabled="orientation === 'vertical'"
        data-contract-split-stack
      />
    </UiStack>
    <p v-if="orientation === 'vertical'" class="text-caption text-secondary" data-split-stack-hint>
      {{ t('stackHint') }}
    </p>

    <div class="grid gap-1">
      <div class="layout-demo-width">
        <span class="text-caption text-secondary">{{ t('width') }}</span>
        <output class="layout-demo-index">{{ width }} rem</output>
      </div>
      <UiSlider v-model="width" :min="20" :max="64" :step="1" :aria-label="t('width')" />
    </div>

    <UiContainer
      width="full"
      :padded="false"
      query-scope
      class="layout-demo-scope"
      :style="{ inlineSize: `min(100%, ${width}rem)` }"
    >
      <div ref="motionRoot" class="min-w-0">
        <UiSplitPane
          v-model="size"
          :default-size="38"
          :min-primary="20"
          :min-secondary="25"
          :step="4"
          :orientation="orientation"
          :stack-below="stackBelow === 'none' ? undefined : stackBelow"
          responsive-to="container"
          :style="splitStyle"
          data-contract-split-pane-root
        >
          <template #primary>
            <UiCard v-rails:vertical class="grid h-full content-start gap-2 overflow-y-auto">
              <strong class="text-label font-label text-primary">{{ t('primaryTitle') }}</strong>
              <p class="text-body-sm text-secondary">{{ t('primaryBody') }}</p>
            </UiCard>
          </template>
          <template #secondary>
            <UiCard v-rails:vertical class="grid h-full content-start gap-2 overflow-y-auto">
              <strong class="text-label font-label text-primary">{{ t('secondaryTitle') }}</strong>
              <p class="text-body-sm text-secondary">{{ t('secondaryBody') }}</p>
            </UiCard>
          </template>
        </UiSplitPane>
      </div>
    </UiContainer>
  </section>
</template>
