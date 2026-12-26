<script setup lang="ts">
import {
  type BreadcrumbItem,
  type TreeNode,
  UiAppShell,
  UiBadge,
  UiBreadcrumb,
  UiButton,
  UiCard,
  UiCollapse,
  UiScrollArea,
  UiSidebar,
  UiSplitPane,
  UiStack,
  UiSurface,
  UiTree,
} from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import type { Locale } from '../../../content/playground-content';

const props = defineProps<{ locale: Locale }>();

const collapsed = ref(false);
const splitRatio = ref(58);
const expandedIds = ref<string[]>(['workspace', 'packages']);
const selectedIds = ref<string[]>(['layout']);

const treeItems: readonly TreeNode[] = [
  {
    id: 'workspace',
    label: 'neoverse-ui',
    children: [
      {
        id: 'packages',
        label: 'packages',
        children: [
          { id: 'layout', label: 'layout-primitives', description: 'UiGrid · UiSplitPane' },
          { id: 'motion', label: 'declarative-motion', description: 'UiReveal · UiStagger' },
          { id: 'expansion', label: 'expansion', description: 'UiTree · UiCarousel' },
        ],
      },
      { id: 'contracts', label: 'contracts', description: 'Matrix & parity' },
    ],
  },
];

const copy = computed(() =>
  props.locale === 'zh'
    ? {
        sidebarLabel: '工作区导航',
        sidebarTitle: '工作区目录',
        treeLabel: '模块树',
        splitLabel: '编辑区与检查区分隔条',
        inspector: '上下文检查面板',
        resetSplit: '复位分栏',
        primaryTitle: '主工作区内容',
        secondaryTitle: '实时契约摘要',
        scrollTitle: '滚动上下文',
        scrollBody: '应用页面壳组合侧栏、树导航、分栏器与局部滚动区域，不接管路由或全局滚动。',
      }
    : {
        sidebarLabel: 'Workspace sidebar',
        sidebarTitle: 'Explorer',
        treeLabel: 'Module tree',
        splitLabel: 'Resize editor and inspector panes',
        inspector: 'Context inspector',
        resetSplit: 'Reset split',
        primaryTitle: 'Primary workspace canvas',
        secondaryTitle: 'Live contract summary',
        scrollTitle: 'Scrollable region',
        scrollBody:
          'Application shell composes sidebar, tree navigation, split pane, and local scroll area without owning routes.',
      },
);

const activeId = computed(() => selectedIds.value[0] ?? 'layout');

const breadcrumbs = computed<readonly BreadcrumbItem[]>(() => [
  { id: 'root', label: 'Neoverse UI', href: '#composition-workspace-layout' },
  { id: 'section', label: 'packages', href: '#composition-workspace-layout' },
  { id: 'current', label: activeId.value, current: true },
]);
</script>

<template>
  <div class="ui-layout-query-scope min-w-0" data-composition-scene="workspace-layout">
    <UiAppShell responsive-to="container" :gap="4">
      <template #header>
        <UiSurface
          surface="auto"
          class="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          data-workspace-header
        >
          <UiBreadcrumb :items="breadcrumbs" />
          <div class="flex shrink-0 items-center gap-2">
            <UiBadge variant="info" size="sm">{{ Math.round(splitRatio) }}%</UiBadge>
            <UiButton variant="ghost" size="sm" @click="splitRatio = 58">
              {{ copy.resetSplit }}
            </UiButton>
          </div>
        </UiSurface>
      </template>

      <template #sidebar>
        <UiSidebar
          v-model:collapsed="collapsed"
          :aria-label="copy.sidebarLabel"
          data-workspace-sidebar
        >
          <template #header>
            <span class="ui-sidebar__label truncate text-label font-label text-primary">
              {{ copy.sidebarTitle }}
            </span>
          </template>
          <UiCollapse :open="!collapsed">
            <div class="workspace-tree" :class="{ 'workspace-tree--closing': collapsed }">
              <UiTree
                v-model:expanded-ids="expandedIds"
                v-model:selected-ids="selectedIds"
                :items="treeItems"
                show-lines
                :aria-label="copy.treeLabel"
              />
            </div>
          </UiCollapse>
        </UiSidebar>
      </template>

      <div class="ui-layout-query-scope h-full min-w-0" data-workspace-split-scope>
        <UiSplitPane
          v-model="splitRatio"
          :default-size="58"
          :min-primary="35"
          :min-secondary="30"
          stack-below="md"
          responsive-to="container"
          :aria-label="copy.splitLabel"
          class="h-full"
          :style="{ minBlockSize: '15rem' }"
        >
          <template #primary>
            <UiCard class="h-full" data-workspace-pane="primary">
              <UiStack :gap="3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h4 class="text-subtitle font-heading text-primary">{{ copy.primaryTitle }}</h4>
                  <UiBadge variant="success" size="sm" class="shrink-0">{{ activeId }}</UiBadge>
                </div>
                <UiScrollArea max-height="11rem" :aria-label="copy.scrollTitle">
                  <p class="text-body-sm text-secondary">{{ copy.scrollBody }}</p>
                </UiScrollArea>
              </UiStack>
            </UiCard>
          </template>

          <template #secondary>
            <UiCard class="h-full" data-workspace-pane="secondary">
              <UiStack :gap="2">
                <h4 class="text-subtitle font-heading text-primary">{{ copy.secondaryTitle }}</h4>
                <p class="text-caption text-secondary">{{ copy.inspector }}</p>
                <p class="text-body-sm text-primary">{{ activeId }}</p>
              </UiStack>
            </UiCard>
          </template>
        </UiSplitPane>
      </div>
    </UiAppShell>
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .workspace-tree {
    /* Keep a reading width while the rail narrows; measuring a tree with
       one character per line would stretch the disclosure on expansion. */
    min-inline-size: calc(
      var(--neoverse-layout-sidebar-width) -
      2 *
      var(--neoverse-sidebar-padding-inline) -
      var(--neoverse-border-width-thin)
    );
    transition: opacity var(--neoverse-motion-state-duration) var(--neoverse-motion-state-easing);
  }

  .workspace-tree--closing {
    opacity: 0;
    transition-duration: var(--neoverse-motion-exit-duration);
  }

  @starting-style {
    .workspace-tree {
      opacity: 0;
    }
  }
}
</style>
