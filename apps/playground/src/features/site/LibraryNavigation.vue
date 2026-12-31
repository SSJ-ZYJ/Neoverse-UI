<script setup lang="ts">
import { layoutBreakpoints } from '@neoverse-ui/tokens';
import {
  UiButton,
  UiDrawer,
  UiIconButton,
  UiNavigationItem,
  UiScrollbar,
  UiSearchBox,
} from '@neoverse-ui/vue';
import { computed, onBeforeUnmount, onMounted, ref, watch, watchPostEffect } from 'vue';
import { type Locale, localized } from '../../content/playground-content';
import { vScrollEdges } from '../../runtime/scroll-edges';
import LabIcon from '../workspace/LabIcon.vue';
import { createCatalogue } from './catalogue';
import { standards, standardsTitle } from './design-standards';
import { referenceHref } from './navigation';

const props = defineProps<{
  locale: Locale;
  current: string | undefined;
  section: 'components' | 'foundations';
}>();
// The parent keys the directory by section, not the selected page.
const design = props.section === 'foundations';
const directoryId = design ? 'design-directory' : 'component-directory';
const title = design
  ? localized('Design navigation', '规范目录')
  : localized('Component navigation', '组件目录');
const overview = localized('All components', '全部组件');
const close = localized('Close navigation', '关闭目录');
const { query, results, search, clear, empty } = createCatalogue(props.section);
const placeholder = design ? localized('Search rules and examples', '搜索规范与示例') : search;
const topics = computed(() => {
  if (!design) return [];
  const term = query.value.trim().toLowerCase();
  return Object.entries(standards).filter(
    ([id, guide]) =>
      !term ||
      id.includes(term) ||
      [guide.label, guide.title, ...guide.rules, guide.exercise].some(
        (text) => text.en.toLowerCase().includes(term) || text.zh.includes(term),
      ),
  );
});
const wide = window.matchMedia(`(min-width: ${layoutBreakpoints.lg}px)`);
const desktop = ref(wide.matches);
const open = ref(false);
const list = ref<HTMLElement | null>(null);

function choose() {
  open.value = false;
  query.value = '';
}
function resize() {
  desktop.value = wide.matches;
  open.value = false;
}
onMounted(() => wide.addEventListener('change', resize));
onBeforeUnmount(() => wide.removeEventListener('change', resize));
watch(() => props.current, choose);

// Scroll only the list, never the document or the preview alongside it.
watchPostEffect(() => {
  if ((!desktop.value && !open.value) || !list.value || query.value) return;
  const port = list.value;
  const selected = props.current && port.querySelector<HTMLElement>('[aria-current="page"]');
  if (!selected) {
    port.scrollTop = 0;
    return;
  }
  const item = selected.getBoundingClientRect();
  const bounds = port.getBoundingClientRect();
  const inset = Number.parseFloat(getComputedStyle(port).scrollPaddingBlockStart);
  if (item.top < bounds.top + inset || item.bottom > bounds.bottom - inset) {
    port.scrollTop += item.top - bounds.top - (port.clientHeight - item.height) / 2;
  }
});
</script>

<template>
  <UiButton
    v-if="!desktop"
    class="library-directory-trigger"
    variant="ghost"
    surface="none"
    size="sm"
    aria-haspopup="dialog"
    :aria-expanded="open"
    :aria-controls="directoryId"
    @click="open = true"
  >
    <template #leading><LabIcon name="menu" /></template>
    {{ title[locale] }}
  </UiButton>
  <component
    :is="desktop ? 'aside' : UiDrawer"
    :id="directoryId"
    class="library-directory"
    :aria-label="title[locale]"
    v-bind="desktop ? {} : { open, side: 'left' }"
    @update:open="open = $event"
  >
    <div v-if="!design || !desktop" class="library-directory__heading">
      <strong v-if="design">{{ standardsTitle[locale] }}</strong>
      <UiNavigationItem
        v-else
        href="#/components"
        :label="overview[locale]"
        :active="!current"
        indicator-placement="start"
        @click="open = false"
      >
        <template #icon><LabIcon name="material" /></template>
      </UiNavigationItem>
      <UiIconButton
        v-if="!desktop"
        :label="close[locale]"
        variant="ghost"
        surface="none"
        @click="open = false"
        ><LabIcon name="close" /></UiIconButton
      >
    </div>
    <UiSearchBox
      v-if="design || current || !desktop"
      v-model="query"
      :aria-label="placeholder[locale]"
      :placeholder="placeholder[locale]"
      :clear-label="clear[locale]"
    />
    <div class="library-directory__viewport ui-scroll-top">
      <nav
        ref="list"
        v-scroll-edges
        class="library-directory__list ui-scroll-top__viewport ui-scrollbar-gutter"
        :aria-label="title[locale]"
      >
        <p v-if="!results.length && !topics.length" role="status" class="text-secondary">
          {{
            design
              ? localized('No matching rules or examples.', '未找到相关规范或示例。')[locale]
              : empty[locale]
          }}
        </p>
        <section v-if="topics.length">
          <h2>{{ localized('Guidelines', '设计原则')[locale] }}</h2>
          <ul>
            <li v-for="[ id, item ] in topics" :key="id">
              <UiNavigationItem
                :href="`#/foundations/${id}`"
                :label="item.label[locale]"
                :active="id === current"
                indicator-placement="start"
                stretch
                wrap-label
                @click="choose"
              />
            </li>
          </ul>
        </section>
        <section v-for="{ family, pages } in results" :key="family.id">
          <h2>{{ family.label[locale] }}</h2>
          <ul>
            <li v-for="page in pages" :key="page.id">
              <UiNavigationItem
                :href="referenceHref(page.id, design)"
                :label="page.label[locale]"
                :active="page.id === current"
                indicator-placement="start"
                stretch
                wrap-label
                @click="choose"
              />
            </li>
          </ul>
        </section>
      </nav>
      <UiScrollbar :target="list" />
    </div>
  </component>
</template>
