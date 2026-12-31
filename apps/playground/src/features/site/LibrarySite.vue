<script setup lang="ts">
import { surfaceOcclusionProps } from '@neoverse-ui/glass-runtime';
import { UiAction, UiButton, UiIconButton, UiScrollbar, UiSurface, UiTabs } from '@neoverse-ui/vue';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId as vueId,
  watchEffect,
} from 'vue';
import { lazyComponent } from '../../app/lazy-component';
import { changePage, vPageEntry } from '../../app/page-change';
import { appCopy, localized } from '../../content/playground-content';
import { createAppearance } from '../../runtime/createAppearance';
import { defaultThemeMode, themeModes } from '../../runtime/theme-runtime';
import LabPreviewError from '../stage/LabPreviewError.vue';
import { clearExample, exampleRoute } from '../usage/example-route';
import { componentExamples } from '../usage/examples';
import LabIcon from '../workspace/LabIcon.vue';
import LabOverviewGuide from '../workspace/LabOverviewGuide.vue';
import DesignStandards from './DesignStandards.vue';
import { relatedStandard, standards, standardsTitle } from './design-standards';
import LibraryExample from './LibraryExample.vue';
import LibraryIndex from './LibraryIndex.vue';
import LibraryNavigation from './LibraryNavigation.vue';
import { sections, siteRoute } from './navigation';
import { preparePage } from './prepare-page';

const { locale, requestedLocale, theme, material, setTheme, setLocale, setMaterial } =
  createAppearance();
const hash = ref(location.hash);
const route = computed(() => siteRoute(hash.value));
const sectionPanel = vueId();
const sectionTabs = computed(() =>
  sections.map(({ id, label }) => ({
    id: `${sectionPanel}-${id}`,
    value: id,
    label: label[locale.value],
  })),
);
const activeTab = computed(() =>
  sectionTabs.value.find((tab) => tab.value === route.value.section?.id),
);
const directory = computed(() => {
  const id = route.value.section?.id;
  return id === 'components' || id === 'foundations' ? id : undefined;
});
const topic = computed(() => route.value.topic ?? 'interaction');
const guidance = computed(() => {
  const { family, specimen } = route.value;
  return family && specimen && relatedStandard(family.id, specimen.id);
});
const example = computed(
  () => route.value.specimen && componentExamples(locale.value)[route.value.specimen.id],
);
const LibraryApi = lazyComponent(() => import('./LibraryApi.vue'));
const playgroundHome = computed(
  () => `/playground?lang=${locale.value}&theme=${theme.value}&material=${material.value}`,
);
const playground = computed(() => {
  const url = new URL(playgroundHome.value, location.origin);
  const query = url.searchParams;
  const page = route.value.specimen;
  const design = directory.value === 'foundations';
  const recipe = page ? example.value && page.id : design ? topic.value : undefined;
  let target = page?.id;
  if (recipe) {
    const link = exampleRoute(recipe, design);
    target = link.specimen;
    query.set('example', link.id);
    if (design && !link.topic) query.set('directory', 'foundations');
  }
  url.hash = target ?? '';
  return `${url.pathname}${url.search}${url.hash}`;
});
const nextTheme = computed(
  () => themeModes[(themeModes.indexOf(theme.value) + 1) % themeModes.length] ?? defaultThemeMode,
);
const main = ref<HTMLElement>();
const previewFailed = ref(false);

function openSection(value: string) {
  location.hash = `#/${value}`;
}

function navigate() {
  if (location.pathname !== '/') return;
  if (location.hash && !location.hash.startsWith('#/')) {
    // Previews also contain local article anchors and links to other specimens.
    const target = `#/view/${location.hash.slice(1)}`;
    if (!siteRoute(target).specimen) {
      history.replaceState(null, '', hash.value);
      return;
    }
    history.replaceState(null, '', target);
  }
  const url = new URL(location.href);
  clearExample(url);
  if (location.href !== url.href) history.replaceState(history.state, '', url);
  void changePage(preparePage(url.hash, locale.value), (failed) => {
    if (url.hash !== location.hash || location.pathname !== '/') return;
    previewFailed.value = failed;
    hash.value = url.hash;
    void nextTick().then(() => {
      if (document.activeElement?.id !== activeTab.value?.id) {
        main.value?.focus({ preventScroll: true });
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    });
  });
}
watchEffect(() => {
  const label =
    directory.value === 'foundations' && !route.value.specimen
      ? standards[topic.value].label
      : (route.value.specimen?.label ?? route.value.section?.label);
  document.title = label ? `${label[locale.value]} · Neoverse UI` : 'Neoverse UI';
});
onMounted(() => {
  window.addEventListener('hashchange', navigate);
});
onBeforeUnmount(() => window.removeEventListener('hashchange', navigate));
</script>

<template>
  <div class="library-site" :class="{ 'library-site--directory': directory }">
    <div class="library-header-wrap" data-neoverse-material="glass">
      <UiSurface
        as="header"
        class="library-header ui-surface-floating"
        v-bind="surfaceOcclusionProps"
        surface="auto"
        content-overflow="visible"
        radius="pill"
      >
        <a href="#/">
          <span class="playground-shell__brand-wordmark" aria-hidden="true" />
          <span class="sr-only">Neoverse UI</span>
        </a>
        <UiTabs
          class="library-header__tabs"
          variant="pill"
          :options="sectionTabs"
          :model-value="activeTab?.value ?? null"
          v-bind="{
            ariaLabel: localized('Main navigation', '主导航')[locale],
            ...(activeTab && { panelId: sectionPanel }),
          }"
          @update:model-value="openSection"
          @reselect="openSection"
        />
        <div class="library-header__preferences">
          <UiAction
            data-playground-link
            :href="playgroundHome"
            variant="ghost"
            surface="none"
            size="sm"
          >
            Playground
            <template #trailing><LabIcon name="arrow-up-right" /></template>
          </UiAction>
          <UiButton
            variant="ghost"
            surface="none"
            size="sm"
            @click="setLocale(requestedLocale === 'zh' ? 'en' : 'zh')"
          >
            <template #leading><LabIcon name="languages" /></template>
            {{ requestedLocale === 'zh' ? 'EN' : '中文' }}
          </UiButton>
          <UiIconButton
            size="sm"
            surface="none"
            variant="ghost"
            :label="`${appCopy.theme.label[locale]}: ${appCopy.theme.options[nextTheme][locale]}`"
            @click="setTheme(nextTheme)"
            ><LabIcon :name="theme" /></UiIconButton
          >
        </div>
      </UiSurface>
    </div>
    <LibraryNavigation
      v-if="directory"
      :key="directory"
      :section="directory"
      :locale="locale"
      :current="route.specimen?.id ?? (directory === 'foundations' ? topic : undefined)"
    />
    <main :key="hash" ref="main" v-page-entry tabindex="-1">
      <LabOverviewGuide v-if="!route.section" :locale="locale" />
      <div v-else :id="sectionPanel" role="tabpanel" :aria-labelledby="activeTab?.id">
        <LabPreviewError v-if="previewFailed" :locale="locale" />
        <article
          v-else-if="route.specimen && route.family"
          :id="route.specimen.id"
          class="library-page"
        >
          <header class="library-detail">
            <a class="playground-guide__link" :href="`#/${route.section.id}`"
              >{{ route.section.label[locale] }} / {{ route.family.label[locale] }}</a
            >
            <div class="library-detail__title">
              <h1>{{ route.specimen.label[locale] }}</h1>
              <code v-if="example" class="library-api">{{
                route.specimen.apiNames.join(' · ')
              }}</code>
            </div>
            <p v-if="route.specimen.description" class="text-secondary">
              {{ route.specimen.description[locale] }}
            </p>
          </header>
          <LibraryExample
            :locale="locale"
            :specimen="route.specimen"
            :family="route.family"
            :example="example"
            :material="material"
            :playground="playground"
            @material="setMaterial"
          />
          <LibraryApi
            v-if="example && route.specimen.apiNames.length"
            :locale="locale"
            :names="route.specimen.apiNames"
          />
          <aside v-if="guidance" class="library-guidance">
            <a :href="`#/foundations/${guidance}`"
              >{{ standardsTitle[locale] }} · {{ standards[guidance].label[locale] }}
              <LabIcon name="arrow-right" /></a
            >
            <span>{{ standards[guidance].title[locale] }}</span>
          </aside>
        </article>
        <DesignStandards
          v-else-if="directory === 'foundations'"
          :locale="locale"
          :topic="topic"
          :playground="playground"
        />
        <LibraryIndex v-else :locale="locale" :section="route.section" />
      </div>
    </main>
  </div>
  <UiScrollbar />
</template>
