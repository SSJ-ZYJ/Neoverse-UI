<script setup lang="ts">
import {
  animateDisclosure,
  attachSelectionPlate,
  type DisclosureAnimation,
} from '@neoverse-ui/motion';
import { glassMaterial } from '@neoverse-ui/tokens';
import { UiIconButton, UiInput, UiNavigationItem, UiSegmentedControl } from '@neoverse-ui/vue';
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import {
  appCopy,
  catalogueSecondary,
  type Locale,
  localize,
  localized,
} from '../../content/playground-content';
import { vScrollEdges } from '../../runtime/scroll-edges';
import { vRails } from '../../runtime/scrollbars';
import {
  browsableSpecimensForFamily,
  type DomainId,
  type LabFamilyEntry,
  type LabSpecimen,
  labDomains,
  labFamilies,
  type ResolvedLabHash,
} from '../catalogue/lab-modules';
import LabIcon from '../workspace/LabIcon.vue';
import CatalogueLabel from './CatalogueLabel.vue';

type ExplorerFamily = LabFamilyEntry & { readonly pages: readonly LabSpecimen[] };
type DomainFilter = 'all' | DomainId;

const props = defineProps<{
  locale: Locale;
  persistent: boolean;
  route: ResolvedLabHash | null;
  homeHref: string;
}>();
const emit = defineEmits<{ close: []; navigate: [event: MouseEvent, hash: string | null] }>();

const searchLabel = localized('Search components and pages', '搜索组件与页面');
const searchHint = localized('Name, API, or tag…', '名称、API 或标签…');
const filterLabel = localized('Filter by domain', '按领域筛选');
const allFilterLabel = localized('All', '全部');
const familiesLabel = localized('families', '个分类');
const pagesLabel = localized('pages', '个页面');
const noResults = localized(
  'No components or pages match your search.',
  '没有与搜索匹配的组件或页面。',
);

const domainTabs = [
  { id: 'all' as const, label: allFilterLabel },
  { id: 'foundations' as const, label: localized('Base', '基础') },
  { id: 'components' as const, label: localized('UI', '组件') },
  { id: 'compositions' as const, label: localized('Scenes', '场景') },
  { id: 'lab' as const, label: localized('Lab', '实验') },
] as const;

const domainOptions = computed(() =>
  domainTabs.map((tab) => ({
    value: tab.id,
    label: localize(tab.label, props.locale),
  })),
);

const search = ref('');
const activeDomain = ref<DomainFilter>('all');
const navRef = ref<HTMLElement | null>(null);
const selectionRef = ref<HTMLElement | null>(null);
let disposeSelection: (() => void) | undefined;
const terms = computed(() => search.value.toLowerCase().trim().split(/\s+/).filter(Boolean));
const searching = computed(() => terms.value.length > 0);
const collapsed = reactive(
  new Set<string>(
    labFamilies.map((family) => family.id).filter((id) => id !== props.route?.familyId),
  ),
);

const families: ExplorerFamily[] = labFamilies.map((family) => ({
  ...family,
  pages: browsableSpecimensForFamily(family.id),
}));
const pageCount = families.reduce((count, family) => count + family.pages.length, 0);

function matches(values: readonly string[]): boolean {
  const text = values.join(' ').toLowerCase();
  return terms.value.every((term) => text.includes(term));
}

function pageTerms(page: LabSpecimen): string[] {
  return [
    page.id,
    page.label.en,
    page.label.zh,
    ...page.apiNames,
    ...page.tags,
    ...(page.tags.includes('glass') ? [glassMaterial.name.en, glassMaterial.name.zh] : []),
  ];
}

const results = computed<ExplorerFamily[]>(() => {
  return families.flatMap((family) => {
    if (!searching.value && activeDomain.value !== 'all' && family.domain !== activeDomain.value) {
      return [];
    }
    const familyMatches = matches([family.id, family.label.en, family.label.zh]);
    const pages = searching.value
      ? familyMatches
        ? family.pages
        : family.pages.filter((page) => matches(pageTerms(page)))
      : family.pages;
    if (pages.length === 0) return [];
    return [{ ...family, pages }];
  });
});

const groupedResults = computed(() =>
  labDomains.flatMap((domain) => {
    const domainFamilies = results.value.filter((family) => family.domain === domain.id);
    return domainFamilies.length === 0 ? [] : [{ ...domain, families: domainFamilies }];
  }),
);

function familyActive(family: ExplorerFamily): boolean {
  return family.id === props.route?.familyId;
}

function selectDomain(value: string): void {
  if (
    value !== 'all' &&
    value !== 'foundations' &&
    value !== 'components' &&
    value !== 'compositions' &&
    value !== 'lab'
  ) {
    return;
  }
  activeDomain.value = value;
  if (value !== 'all') {
    for (const family of families) {
      if (family.domain === value) collapsed.delete(family.id);
    }
  }
}

watch(searching, (active) => {
  if (active) collapsed.clear();
});
watch(
  () => props.route?.familyId,
  (id) => {
    if (id === undefined) return;
    collapsed.delete(id);
    const activeFamily = families.find((family) => family.id === id);
    if (
      activeFamily !== undefined &&
      activeDomain.value !== 'all' &&
      activeFamily.domain !== activeDomain.value
    ) {
      activeDomain.value = 'all';
    }
  },
);

const listElements = new Map<string, HTMLElement>();
const listAnimations = new Map<string, DisclosureAnimation>();
const previousExpanded = new Map<string, boolean>();

function isFamilyExpanded(id: string): boolean {
  return searching.value || !collapsed.has(id);
}

function registerList(id: string, element: unknown): void {
  if (element instanceof HTMLElement) {
    const isNew = listElements.get(id) !== element;
    listElements.set(id, element);
    if (isNew) {
      const expanded = isFamilyExpanded(id);
      previousExpanded.set(id, expanded);
      listAnimations.get(id)?.cancel();
      listAnimations.set(id, animateDisclosure(element, expanded, { animate: false }));
    }
  } else {
    listAnimations.get(id)?.cancel();
    listAnimations.delete(id);
    listElements.delete(id);
    previousExpanded.delete(id);
  }
}

function syncDisclosures(animate: boolean): void {
  for (const [id, element] of listElements) {
    const expanded = isFamilyExpanded(id);
    if (animate && previousExpanded.get(id) === expanded) continue;
    previousExpanded.set(id, expanded);
    if (!expanded && element.contains(element.ownerDocument.activeElement)) {
      element.ownerDocument.getElementById(`explorer-family-${id}`)?.focus({ preventScroll: true });
    }
    listAnimations.set(id, animateDisclosure(element, expanded, { animate }));
  }
}

function toggle(id: string): void {
  if (!collapsed.delete(id)) collapsed.add(id);
}

watch(
  () => [searching.value, activeDomain.value, [...collapsed].sort().join(',')],
  () => syncDisclosures(true),
  { flush: 'post' },
);

onMounted(() => {
  syncDisclosures(false);
  if (navRef.value && selectionRef.value) {
    disposeSelection = attachSelectionPlate(
      navRef.value,
      selectionRef.value,
      '.ui-navigation-item--active',
      { groupSelector: '[data-neoverse-selection-group]' },
    );
  }
});

onBeforeUnmount(() => {
  disposeSelection?.();
  for (const animation of listAnimations.values()) animation.cancel();
  listAnimations.clear();
  listElements.clear();
  previousExpanded.clear();
});
</script>

<template>
  <div class="ui-scroll-top">
    <header class="playground-shell__panel-header ui-scroll-top__header">
      <div class="playground-shell__panel-title">
        <h2 id="explorer-title" class="text-title-sm font-title text-primary">
          {{ localize(appCopy.navigation.label, locale) }}
        </h2>
        <UiIconButton
          v-if="!persistent"
          variant="ghost"
          surface="none"
          size="sm"
          :label="localize(appCopy.navigation.close, locale)"
          @click="emit('close')"
        >
          <LabIcon name="close" />
        </UiIconButton>
      </div>
      <UiInput
        v-model="search"
        data-specimen-search
        type="search"
        :aria-label="localize(searchLabel, locale)"
        :placeholder="localize(searchHint, locale)"
      />
      <UiSegmentedControl
        class="playground-explorer__domains"
        data-explorer-domain-filter
        :stretch="locale === 'zh'"
        size="sm"
        shape="rounded"
        surface="auto"
        :aria-label="localize(filterLabel, locale)"
        :model-value="activeDomain"
        :options="domainOptions"
        @update:model-value="selectDomain"
      />
    </header>

    <nav
      v-scroll-edges
      ref="navRef"
      data-neoverse-layout-handoff="explorer-body"
      v-rails:both
      class="playground-shell__panel-body playground-explorer ui-navigation-selection-track ui-navigation-selection-track--accent ui-scroll-top__viewport ui-scrollbar-gutter"
      :aria-label="localize(appCopy.navigation.modulesLabel, locale)"
    >
      <span
        ref="selectionRef"
        class="ui-navigation-selection"
        aria-hidden="true"
        data-ready="false"
      />
      <UiNavigationItem
        :href="homeHref"
        tabindex="0"
        :label="localize(appCopy.navigation.overview, locale)"
        :active="route === null"
        :wrap-label="locale === 'en'"
        stretch
        indicator-placement="start"
        class="playground-explorer__link playground-explorer__overview"
        @click="emit('navigate', $event, null)"
      >
        <template #icon><LabIcon name="home" /></template>
      </UiNavigationItem>

      <p v-if="groupedResults.length === 0" role="status" class="p-2 text-body-sm text-secondary">
        {{ localize(noResults, locale) }}
      </p>

      <div
        v-for="group in groupedResults"
        :key="group.id"
        class="playground-explorer__domain-group"
        :data-domain="group.id"
      >
        <p
          v-if="activeDomain === 'all'"
          class="playground-explorer__domain-eyebrow"
          :data-domain-eyebrow="group.id"
        >
          {{ localize(group.label, locale) }}
        </p>

        <section
          v-for="family in group.families"
          :key="family.id"
          class="playground-explorer__section"
          data-neoverse-selection-group=""
          :data-active="familyActive(family) || undefined"
          :aria-labelledby="`explorer-family-${family.id}`"
        >
          <h3 class="playground-explorer__heading">
            <button
              :id="`explorer-family-${family.id}`"
              type="button"
              class="playground-explorer__section-toggle ui-hover-wash"
              :aria-controls="`explorer-pages-${family.id}`"
              :aria-expanded="searching || !collapsed.has(family.id)"
              @click="toggle(family.id)"
            >
              <CatalogueLabel
                :label="family.label"
                :locale="locale"
                class="playground-explorer__section-label"
              />
              <span
                v-if="family.pages.length > 0"
                class="playground-explorer__count"
                aria-hidden="true"
              >
                {{ family.pages.length }}
              </span>
              <LabIcon name="chevron" class="playground-explorer__chevron" />
            </button>
          </h3>

          <ul
            v-if="family.pages.length > 0"
            :id="`explorer-pages-${family.id}`"
            :ref="(el) => registerList(family.id, el)"
            class="playground-explorer__specimens"
          >
            <li v-for="page in family.pages" :key="page.id">
              <UiNavigationItem
                :href="`#${page.id}`"
                tabindex="0"
                :label="localize(page.label, locale)"
                :active="route?.specimenId === page.id"
                wrap-label
                :aria-current="route?.specimenId === page.id ? 'location' : undefined"
                stretch
                indicator-placement="start"
                class="playground-explorer__link playground-explorer__leaf"
                @click="emit('navigate', $event, page.id)"
              >
                <template v-if="catalogueSecondary(page.label, locale)" #suffix>
                  <span class="playground-catalogue-label__secondary" lang="en" aria-hidden="true">
                    {{ catalogueSecondary(page.label, locale) }}
                  </span>
                </template>
              </UiNavigationItem>
            </li>
          </ul>
        </section>
      </div>
    </nav>
  </div>
  <footer class="playground-explorer__totals">
    <span><b>{{ families.length }}</b> {{ localize(familiesLabel, locale) }}</span>
    <span><b>{{ pageCount }}</b> {{ localize(pagesLabel, locale) }}</span>
  </footer>
</template>
