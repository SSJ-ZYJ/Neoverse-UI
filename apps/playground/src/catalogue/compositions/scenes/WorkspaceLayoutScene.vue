<script setup lang="ts">
import {
  type BreadcrumbItem,
  type TreeNode,
  UiAction,
  UiAppShell,
  UiBreadcrumb,
  UiButton,
  UiCollapse,
  UiNavigationItem,
  UiScrollArea,
  UiSidebar,
  UiSplitPane,
  UiStack,
  UiTree,
} from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import { type Locale, localize } from '../../../content/playground-content';
import { labDomains, labFamilies } from '../../../features/catalogue/lab-families';
import { browsableSpecimensForFamily } from '../../../features/catalogue/lab-modules';
import LabIcon from '../../../features/workspace/LabIcon.vue';

const props = defineProps<{ locale: Locale }>();

const collapsed = ref(false);
const defaultSplit = 36;
const splitRatio = ref(defaultSplit);
const expandedIds = ref<string[]>(['domain-foundations']);
const selectedIds = ref<string[]>(['layout-elevation']);
const selectedPage = ref('');
const domains = labDomains.filter(({ id }) => id === 'foundations' || id === 'components');
const treeItems = computed<readonly TreeNode[]>(() =>
  domains.map((domain) => ({
    id: `domain-${domain.id}`,
    label: localize(domain.label, props.locale),
    children: labFamilies
      .filter((family) => family.domain === domain.id)
      .map((family) => ({
        id: family.id,
        label: localize(family.label, props.locale),
      })),
  })),
);
const family = computed(() => labFamilies.find((entry) => entry.id === selectedIds.value[0]));
const domain = computed(() =>
  domains.find(
    (entry) => entry.id === family.value?.domain || `domain-${entry.id}` === selectedIds.value[0],
  ),
);
const pages = computed(() =>
  family.value
    ? browsableSpecimensForFamily(family.value.id)
    : labFamilies
        .filter((entry) => entry.domain === domain.value?.id)
        .flatMap((entry) => browsableSpecimensForFamily(entry.id)),
);
const activePage = computed(
  () => pages.value.find((page) => page.id === selectedPage.value) ?? pages.value[0],
);
const breadcrumbs = computed<readonly BreadcrumbItem[]>(() => [
  { label: 'Neoverse UI' },
  ...(domain.value ? [{ label: localize(domain.value.label, props.locale) }] : []),
  ...(family.value ? [{ label: localize(family.value.label, props.locale) }] : []),
]);
const copy = computed(() =>
  props.locale === 'zh'
    ? {
        sidebarLabel: '工作区导航',
        sidebarTitle: '模块',
        treeLabel: '模块树',
        splitLabel: '调整示例列表和详情的宽度',
        resetSplit: '复位分栏',
        examples: '示例',
        open: '打开示例',
        collapse: '收起目录',
        expand: '展开目录',
      }
    : {
        sidebarLabel: 'Workspace navigation',
        sidebarTitle: 'Modules',
        treeLabel: 'Module tree',
        splitLabel: 'Resize examples and details',
        resetSplit: 'Reset split',
        examples: 'Examples',
        open: 'Open example',
        collapse: 'Collapse modules',
        expand: 'Expand modules',
      },
);
</script>

<template>
  <div class="ui-layout-query-scope min-w-0" data-composition-scene="workspace-layout">
    <UiAppShell responsive-to="container" :gap="4">
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-3 px-2" data-workspace-header>
          <UiBreadcrumb :items="breadcrumbs" :aria-label="copy.sidebarLabel" />
          <UiButton
            v-if="splitRatio !== defaultSplit"
            variant="ghost"
            size="sm"
            @click="splitRatio = defaultSplit"
          >
            {{ copy.resetSplit }}
          </UiButton>
        </div>
      </template>

      <template #sidebar>
        <UiSidebar
          v-model:collapsed="collapsed"
          :aria-label="copy.sidebarLabel"
          :expand-label="copy.expand"
          :collapse-label="copy.collapse"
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
                :selected-ids="selectedIds"
                @update:selected-ids="
                  (ids) => {
                    if (ids.length) selectedIds = ids;
                  }
                "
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
          :default-size="defaultSplit"
          :min-primary="28"
          :min-secondary="30"
          stack-below="md"
          responsive-to="container"
          :aria-label="copy.splitLabel"
          class="h-full"
        >
          <template #primary>
            <UiScrollArea
              max-height="24rem"
              :aria-label="copy.examples"
              data-workspace-pane="primary"
            >
              <template #header>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h3 class="text-label font-label text-primary">{{ copy.examples }}</h3>
                  <span class="text-caption text-secondary tabular-nums">{{ pages.length }}</span>
                </div>
              </template>
              <UiStack :gap="1" class="p-2">
                <UiNavigationItem
                  v-for="page in pages"
                  :key="page.id"
                  as="button"
                  indicator-placement="start"
                  class="justify-start text-start"
                  stretch
                  wrap-label
                  :active="page.id === activePage?.id"
                  :label="localize(page.label, props.locale)"
                  @click="selectedPage = page.id"
                />
              </UiStack>
            </UiScrollArea>
          </template>

          <template #secondary>
            <UiStack
              v-if="activePage"
              :gap="4"
              class="items-start p-3"
              data-workspace-pane="secondary"
            >
              <h3 class="text-subtitle font-heading text-primary">
                {{ localize(activePage.label, props.locale) }}
              </h3>
              <p v-if="activePage.description" class="text-body-sm text-secondary">
                {{ localize(activePage.description, props.locale) }}
              </p>
              <div v-if="activePage.apiNames.length" class="flex flex-wrap gap-x-3 gap-y-1">
                <code
                  v-for="api in activePage.apiNames"
                  :key="api"
                  class="text-code text-secondary wrap-anywhere"
                  >{{
                    api
                  }}</code
                >
              </div>
              <UiAction :href="`#${activePage.id}`" size="sm">
                {{ copy.open }}
                <template #trailing><LabIcon name="arrow-right" /></template>
              </UiAction>
            </UiStack>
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
