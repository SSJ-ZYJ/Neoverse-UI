<script setup lang="ts">
import { animateDisclosure, type DisclosureAnimation } from '@neoverse-ui/motion';
import { UiBadge, UiButton, UiCard, UiNavigationItem } from '@neoverse-ui/vue';
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { localize, localized, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import LabIcon from '../../features/workspace/LabIcon.vue';

const props = withDefaults(
  defineProps<
    LabModuleProps & {
      expanded?: boolean;
      animate?: boolean;
    }
  >(),
  {
    expanded: true,
    animate: true,
  },
);
const emit = defineEmits<{ 'update:expanded': [value: boolean] }>();

const copy = moduleCopy.motion.disclosure;
const extraCopy = {
  accordionTitle: localized('Accordion panels', '手风琴折叠面板'),
  accordionHint: localized(
    'Opening a section smoothly collapses the previous panel; rapid switches continue from the current height.',
    '展开某一项时平滑收起前一项；快速连点会从当前可见高度直接接续。',
  ),
  accordionItems: [
    {
      id: 'height',
      title: localized('Natural height measurement', '自然高度测量'),
      body: localized(
        'Measures the real mounted content height without hardcoded max-height guesses or clipped tails.',
        '直接测量已挂载内容的真实高度，无需手写 max-height 估算值，也不会裁切尾行。',
      ),
    },
    {
      id: 'inert',
      title: localized('Keyboard & inert guard', '键盘与 inert 保护'),
      body: localized(
        'Closing immediately applies inert and aria-hidden so focus never lands inside a collapsing region.',
        '收起瞬间立即施加 inert 与 aria-hidden，防止焦点落入正在收起的不可见区域。',
      ),
    },
    {
      id: 'reduced',
      title: localized('Reduced-motion parity', '减少动效适配'),
      body: localized(
        'When reduced motion is preferred or animation is disabled, the target open/closed state commits immediately.',
        '当系统偏好减少动效或关闭高度动画时，目标展开/收起状态会立即提交。',
      ),
    },
  ],
  drawerTitle: localized('Expandable detail tray', '卡片详情展开'),
  drawerToggleOpen: localized('Hide details', '收起详情'),
  drawerToggleClosed: localized('Show details', '展开详情'),
  drawerSummary: localized('Release v0.5.0 · 3 material families', '版本 v0.5.0 · 三材质体系'),
  drawerBody: localized(
    'Card containers smoothly accommodate inline metadata, filter rows, or validation details without layout snaps.',
    '卡片容器内联展开元数据、筛选条件或校验详情时平滑过渡高度，避免下方布局突然跳动。',
  ),
} as const;

const items = [
  { id: 'overview', label: copy.items.overview },
  { id: 'tokens', label: copy.items.tokens },
  { id: 'reduced', label: copy.items.reduced },
] as const;

// biome-ignore lint/correctness/useHookAtTopLevel: Vue's useId belongs at <script setup> top level; the playground's React dependency makes Biome apply React hook rules here.
const listId = `${useId()}-disclosure-list`;
// biome-ignore lint/correctness/useHookAtTopLevel: Vue's useId belongs at <script setup> top level; the playground's React dependency makes Biome apply React hook rules here.
const detailId = `${useId()}-disclosure-detail`;

const list = ref<HTMLElement | null>(null);
const detailTray = ref<HTMLElement | null>(null);
const accordionPanels = ref<(HTMLElement | null)[]>([]);
const expanded = ref(props.expanded);
const detailOpen = ref(false);
const activeAccordion = ref<string>('height');

let listAnimation: DisclosureAnimation | undefined;
let detailAnimation: DisclosureAnimation | undefined;
const accordionAnimations = new Map<string, DisclosureAnimation>();

function setExpanded(next: boolean): void {
  expanded.value = next;
  emit('update:expanded', next);
}

watch(
  () => props.expanded,
  (value) => {
    expanded.value = value;
  },
);

function applyList(value: boolean, animate: boolean): void {
  if (list.value === null) return;
  listAnimation?.cancel();
  listAnimation = animateDisclosure(list.value, value, { animate });
}

function applyDetail(value: boolean, animate: boolean): void {
  if (detailTray.value === null) return;
  detailAnimation?.cancel();
  detailAnimation = animateDisclosure(detailTray.value, value, { animate });
}

function applyAccordion(animate: boolean): void {
  extraCopy.accordionItems.forEach((item, index) => {
    const panel = accordionPanels.value[index];
    if (panel === null || panel === undefined) return;
    accordionAnimations.get(item.id)?.cancel();
    accordionAnimations.set(
      item.id,
      animateDisclosure(panel, activeAccordion.value === item.id, { animate }),
    );
  });
}

function toggleAccordion(id: string): void {
  activeAccordion.value = activeAccordion.value === id ? '' : id;
}

watch(
  () => expanded.value,
  (value) => applyList(value, props.animate),
  { flush: 'post' },
);
watch(
  () => detailOpen.value,
  (value) => applyDetail(value, props.animate),
  { flush: 'post' },
);
watch(
  () => activeAccordion.value,
  () => applyAccordion(props.animate),
  { flush: 'post' },
);

onMounted(() => {
  applyList(expanded.value, false);
  applyDetail(detailOpen.value, false);
  applyAccordion(false);
});

onBeforeUnmount(() => {
  listAnimation?.cancel();
  detailAnimation?.cancel();
  for (const animation of accordionAnimations.values()) animation.cancel();
  accordionAnimations.clear();
});
</script>

<template>
  <div class="grid w-full min-w-0 max-w-reading-wide gap-4">
    <!-- 1. Mounted navigation leaf list -->
    <UiCard class="grid w-full min-w-0">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <UiButton
          data-motion-disclosure-toggle
          size="sm"
          variant="secondary"
          :aria-expanded="expanded"
          :aria-controls="listId"
          @click="setExpanded(!expanded)"
        >
          {{ localize(expanded ? copy.collapse : copy.expand, props.locale) }}
        </UiButton>
        <code class="text-code text-secondary">animateDisclosure(list, expanded)</code>
      </div>

      <ul
        :id="listId"
        ref="list"
        data-motion-disclosure-list
        class="playground-explorer__specimens grid gap-1"
      >
        <li v-for="(item, index) in items" :key="item.id" class="first:pt-3">
          <UiNavigationItem
            as="span"
            size="sm"
            stretch
            indicator-placement="start"
            class="playground-explorer__link playground-explorer__leaf"
            :label="localize(item.label, props.locale)"
            :active="index === 0"
          />
        </li>
      </ul>

      <p class="mt-3 text-caption text-secondary">{{ localize(copy.hint, props.locale) }}</p>
    </UiCard>

    <!-- 2. Accordion group -->
    <UiCard class="grid w-full min-w-0 gap-3">
      <div class="grid gap-1">
        <h3 class="text-label font-label text-primary">
          {{ localize(extraCopy.accordionTitle, props.locale) }}
        </h3>
        <p class="text-caption text-secondary">
          {{ localize(extraCopy.accordionHint, props.locale) }}
        </p>
      </div>

      <div class="grid divide-y divide-subtle">
        <div v-for="(item, index) in extraCopy.accordionItems" :key="item.id" class="grid">
          <button
            type="button"
            class="disclosure-accordion__trigger"
            :aria-expanded="activeAccordion === item.id"
            @click="toggleAccordion(item.id)"
          >
            <span class="text-label-sm font-label text-primary">
              {{ localize(item.title, props.locale) }}
            </span>
            <LabIcon
              name="chevron"
              class="disclosure-accordion__chevron"
              :data-open="activeAccordion === item.id || undefined"
            />
          </button>
          <div
            :ref="
              (el) => {
                accordionPanels[index] = el as HTMLElement | null;
              }
            "
          >
            <p class="px-1 pb-3 text-body-sm text-secondary">
              {{ localize(item.body, props.locale) }}
            </p>
          </div>
        </div>
      </div>
    </UiCard>

    <!-- 3. Expandable card detail tray -->
    <UiCard class="grid w-full min-w-0 gap-0">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="grid gap-1">
          <span class="text-caption text-muted">{{
            localize(extraCopy.drawerTitle, props.locale)
          }}</span>
          <div class="flex flex-wrap items-center gap-2">
            <strong class="text-label-sm font-label text-primary">
              {{ localize(extraCopy.drawerSummary, props.locale) }}
            </strong>
            <UiBadge size="sm" variant="info">WAAPI</UiBadge>
          </div>
        </div>
        <UiButton
          size="sm"
          variant="secondary"
          :aria-expanded="detailOpen"
          :aria-controls="detailId"
          @click="detailOpen = !detailOpen"
        >
          {{
            localize(
              detailOpen ? extraCopy.drawerToggleOpen : extraCopy.drawerToggleClosed,
              props.locale,
            )
          }}
        </UiButton>
      </div>
      <div :id="detailId" ref="detailTray">
        <p class="mt-3 border-t border-subtle pt-3 text-body-sm text-secondary">
          {{ localize(extraCopy.drawerBody, props.locale) }}
        </p>
      </div>
    </UiCard>
  </div>
</template>

<style scoped>
.disclosure-accordion__trigger {
  display: flex;
  inline-size: 100%;
  align-items: center;
  justify-content: space-between;
  gap: var(--neoverse-space-2);
  padding: var(--neoverse-space-3) var(--neoverse-space-2);
  border: 0;
  border-radius: var(--neoverse-radius-control-inner);
  background: transparent;
  text-align: start;
  cursor: pointer;
  transition: background-color var(--neoverse-motion-feedback-duration)
    var(--neoverse-motion-feedback-easing);
}

@media (hover: hover) {
  .disclosure-accordion__trigger:hover {
    background-color: var(--neoverse-control-ghost-hover-background);
  }
}

.disclosure-accordion__trigger:focus-visible {
  outline: var(--neoverse-focus-ring-width) solid var(--neoverse-color-focus-ring);
  outline-offset: calc(-1 * var(--neoverse-focus-ring-offset));
}

.disclosure-accordion__chevron {
  flex: none;
  color: var(--neoverse-color-text-muted);
  transition: rotate var(--neoverse-motion-state-duration) var(--neoverse-motion-state-easing);
}

.disclosure-accordion__chevron[data-open] {
  rotate: 90deg;
}

@media (prefers-reduced-motion: reduce) {
  .disclosure-accordion__chevron {
    transition: none;
  }
}
</style>
