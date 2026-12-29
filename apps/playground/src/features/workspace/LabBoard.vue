<script setup lang="ts">
import { UiScrollbar } from '@neoverse-ui/vue';
import { computed, onBeforeUnmount, onMounted, provide, shallowRef } from 'vue';
import { applyFrameContextFromDocument, frameLocale } from '../../app/frame-state';
import { preloadComponent, preloadPreview } from '../../app/lazy-component';
import { localize } from '../../content/playground-content';
import { appearanceControls, applyPlaygroundLocale } from '../../runtime/playground-appearance';
import { applyThemeMode } from '../../runtime/theme-runtime';
import {
  familyById,
  isStageModule,
  type LabModule,
  labModules,
  moduleById,
  resolveGalleryHash,
  resolveLabHash,
  specimenById,
} from '../catalogue/lab-modules';
import LabDocsPage from '../docs/LabDocsPage.vue';
import LabSection from '../stage/LabSection.vue';

const defaultGallery = labModules.find(
  (module) => module.canvas === 'stage' && module.component !== undefined,
);
const locale = frameLocale;
const initialRoute = routeFromHash();
const initialGallery = initialRoute === null ? galleryFromHash() : null;
const activeRoute = shallowRef(initialRoute);
const activeGallery = shallowRef<LabModule | undefined>(
  initialRoute === null
    ? initialGallery === null
      ? defaultGallery
      : moduleById(initialGallery.moduleId)
    : undefined,
);
const activeSpecimen = computed(() => {
  const id = activeRoute.value?.specimenId;
  return id === undefined ? undefined : specimenById(id);
});
const activeFamily = computed(() =>
  activeRoute.value === null ? undefined : familyById(activeRoute.value.familyId),
);
const stageGallery = computed(() =>
  isStageModule(activeGallery.value) ? activeGallery.value : undefined,
);
const pageSession = computed(() => {
  const preview = activeSpecimen.value?.preview;
  return typeof preview === 'object' ? preview.createSession() : undefined;
});
const PagePreview = () => {
  const preview = activeSpecimen.value?.preview;
  return typeof preview === 'function'
    ? preview(locale.value)
    : pageSession.value?.render(locale.value);
};

let attributeObserver: MutationObserver | undefined;

document.documentElement.lang = locale.value === 'zh' ? 'zh-CN' : 'en';

provide(appearanceControls, {
  setTheme(value, origin) {
    applyThemeMode(value, true, origin);
  },
  setLocale(value) {
    applyPlaygroundLocale(locale, value);
  },
});

function hashValue(): string {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return window.location.hash.slice(1);
  }
}

function routeFromHash() {
  return resolveLabHash(hashValue());
}

function galleryFromHash() {
  return resolveGalleryHash(hashValue());
}

async function syncActive(): Promise<void> {
  const nextRoute = routeFromHash();
  if (nextRoute !== null) {
    await preloadPreview(specimenById(nextRoute.specimenId)?.preview);
    activeRoute.value = nextRoute;
    activeGallery.value = undefined;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    return;
  }

  const nextGallery = galleryFromHash();
  const nextModule = nextGallery === null ? defaultGallery : moduleById(nextGallery.moduleId);
  if (isStageModule(nextModule)) await preloadComponent(nextModule.component);
  activeRoute.value = null;
  activeGallery.value = nextModule;
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

function handleHashChange(): void {
  void syncActive();
}

onMounted(() => {
  window.addEventListener('hashchange', handleHashChange);

  // Keep the isolated frame reactive when test tooling mutates theme or language.
  attributeObserver = new MutationObserver(applyFrameContextFromDocument);
  attributeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'lang'],
  });
});

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', handleHashChange);
  attributeObserver?.disconnect();
});
</script>

<template>
  <main
    :data-design-lab-region="stageGallery ? 'module' : undefined"
    class="mx-auto flex max-w-content flex-col gap-grid px-page-inline py-3"
  >
    <template v-if="activeRoute && activeSpecimen">
      <LabDocsPage
        v-if="activeRoute.canvas === 'docs'"
        :key="`docs-${activeSpecimen.id}`"
        :locale="locale"
        :family="activeFamily"
        :specimen="activeSpecimen"
        :session="pageSession"
        :preview-pending="false"
      />
      <LabSection
        v-else
        :key="`page-${activeSpecimen.id}`"
        :id="activeSpecimen.id"
        :title="localize(activeSpecimen.label, locale)"
        :description="
          localize(
            activeSpecimen.description ?? activeFamily?.description ?? activeSpecimen.label,
            locale,
          )
        "
      >
        <PagePreview />
      </LabSection>
    </template>
    <LabSection
      v-else-if="stageGallery"
      :id="stageGallery.id"
      :title="localize(stageGallery.label, locale)"
      :description="localize(stageGallery.description, locale)"
    >
      <component :is="stageGallery.component" :locale="locale" />
    </LabSection>
  </main>
  <Teleport to="body">
    <UiScrollbar data-ui-scrollbar-fixture />
  </Teleport>
</template>
