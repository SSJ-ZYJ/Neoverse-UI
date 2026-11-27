<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, provide, shallowRef } from 'vue';
import { applyFrameContextFromDocument, frameLocale } from '../../app/frame-state';
import { preloadComponent } from '../../app/lazy-component';
import { localize } from '../../content/playground-content';
import { appearanceControls, applyPlaygroundLocale } from '../../runtime/playground-appearance';
import { applyThemeMode } from '../../runtime/theme-runtime';
import {
  labModules,
  type ModuleId,
  resolveLabHash,
  type SpecimenId,
} from '../catalogue/lab-modules';
import LabSection from '../stage/LabSection.vue';

const defaultModule: ModuleId = labModules[0].id;
const locale = frameLocale;
const initialRoute = routeFromHash();
const activeModule = shallowRef(
  labModules.find((module) => module.id === (initialRoute?.moduleId ?? defaultModule)),
);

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

function routeFromHash() {
  let value = '';
  try {
    value = decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return null;
  }
  return resolveLabHash(value);
}

function focusSpecimen(specimenId: SpecimenId): void {
  void nextTick(() => {
    window.requestAnimationFrame(() => {
      document.getElementById(specimenId)?.scrollIntoView({
        block: 'start',
        inline: 'nearest',
        behavior: 'auto',
      });
    });
  });
}

async function syncActiveModule(): Promise<void> {
  const nextRoute = routeFromHash();
  if (nextRoute === null) {
    return;
  }

  const nextModule = labModules.find((module) => module.id === nextRoute.moduleId);
  await preloadComponent(nextModule?.component);
  activeModule.value = nextModule;
  if (nextRoute.specimenId !== undefined) {
    focusSpecimen(nextRoute.specimenId);
  }
}

function handleHashChange(): void {
  void syncActiveModule();
}

onMounted(() => {
  window.addEventListener('hashchange', handleHashChange);
  if (initialRoute?.specimenId !== undefined) {
    focusSpecimen(initialRoute.specimenId);
  }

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
    data-design-lab-region="module"
    class="mx-auto flex max-w-content flex-col gap-grid px-page-inline py-3"
  >
    <LabSection
      v-if="activeModule"
      :id="activeModule.id"
      :title="localize(activeModule.label, locale)"
      :description="localize(activeModule.description, locale)"
    >
      <component :is="activeModule.component" :locale="locale" />
    </LabSection>
  </main>
</template>
