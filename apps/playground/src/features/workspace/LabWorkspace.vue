<script setup lang="ts">
import { type PageTransitionOrigin, startViewTransition } from '@neoverse-ui/motion';
import { isMaterial, layoutBreakpoints } from '@neoverse-ui/tokens';
import { UiDrawer } from '@neoverse-ui/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef } from 'vue';
import { isPreviewLoaded } from '../../app/lazy-component';
import { isLocale, resolveWorkspaceLocale } from '../../content/locale';
import {
  applyMaterialMode,
  persistMaterialMode,
  resolveInitialMaterialMode,
} from '../../runtime/material-runtime';
import { appearanceControls, applyPlaygroundLocale } from '../../runtime/playground-appearance';
import { readPreferences, writePreferences } from '../../runtime/playground-preferences';
import { restoreScrollPosition, saveScrollPosition } from '../../runtime/scroll-restoration';
import { vRails } from '../../runtime/scrollbars';
import {
  applyThemeMode,
  isThemeMode,
  observeSystemTheme,
  persistThemeMode,
  resolveInitialThemeMode,
} from '../../runtime/theme-runtime';
import {
  familyById,
  preloadLabRoute,
  resolveLabHash,
  specimenById,
} from '../catalogue/lab-modules';
import LabDocsPage from '../docs/LabDocsPage.vue';
import LabExplorer from '../explorer/LabExplorer.vue';
import LabInspector from '../inspector/LabInspector.vue';
import LabStage from '../stage/LabStage.vue';
import {
  defaultOverviewBackground,
  defaultStageBackground,
  isStageBackground,
  type StageBackground,
} from '../stage/stage-background';
import LabToolbar from './LabToolbar.vue';
import {
  defaultShowcaseSurface,
  isShowcaseSurface,
  type ShowcaseSurface,
} from './showcase-surface';

function readHash(): string {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return window.location.hash.slice(1);
  }
}

function hrefFor(hash: string | null): string {
  const { pathname, search } = window.location;
  return `${pathname}${search}${hash === null ? '' : `#${hash}`}`;
}

const initialHash = readHash();
const initialRoute = resolveLabHash(initialHash);
const route = shallowRef(initialRoute);
const initialNeedsPreload =
  initialRoute !== null && !isPreviewLoaded(specimenById(initialRoute.specimenId)?.preview);
const previewPending = ref(initialNeedsPreload);
const previewFailed = ref(false);
let previewRequest = 0;

async function loadRoutePreview(hash: string): Promise<void> {
  const request = ++previewRequest;
  let failed = false;
  try {
    await preloadLabRoute(hash);
  } catch {
    failed = true;
  }
  if (request !== previewRequest) return;
  previewFailed.value = failed;
  previewPending.value = false;
}

const initialPreview = initialNeedsPreload ? loadRoutePreview(window.location.hash) : undefined;
if (window.location.hash !== '' && route.value?.canonicalHash !== initialHash) {
  window.history.replaceState(null, '', hrefFor(route.value?.canonicalHash ?? null));
}
let lastHash = window.location.hash;
const family = computed(() =>
  route.value === null ? undefined : familyById(route.value.familyId),
);
const canvas = computed(() => route.value?.canvas ?? 'overview');
const specimenId = computed(() => route.value?.specimenId);
const specimen = computed(() =>
  specimenId.value === undefined ? undefined : specimenById(specimenId.value),
);
// Editing is intentionally page-lifetime state: leaving the specimen or
// reloading the document starts again from the specimen's initial fields.
const session = computed(() => {
  const preview = specimen.value?.preview;
  return typeof preview === 'object' ? preview.createSession() : undefined;
});

const preferences = readPreferences();
const parameters = new URLSearchParams(window.location.search);
const queryLocale = parameters.get('lang');
const showFps = parameters.get('fps') === '1';
const fadeTheme = parameters.get('theme-motion') === 'fade';
const locale = ref(resolveWorkspaceLocale(queryLocale, preferences.locale, navigator.language));
// Selection follows the user immediately; translated copy waits for the snapshot.
const requestedLocale = ref(locale.value);
const theme = ref(resolveInitialThemeMode());
applyThemeMode(theme.value, false);
const material = ref(resolveInitialMaterialMode());
applyMaterialMode(material.value, false);
const savedBackground = ref<StageBackground | undefined>(
  isStageBackground(preferences.stageBackground) ? preferences.stageBackground : undefined,
);
const stageBackground = computed(
  () =>
    savedBackground.value ??
    (canvas.value === 'overview' ? defaultOverviewBackground : defaultStageBackground),
);
const showcaseSurface = ref<ShowcaseSurface>(
  isShowcaseSurface(preferences.showcaseSurface)
    ? preferences.showcaseSurface
    : defaultShowcaseSurface,
);
const sampleSurface = computed(() =>
  material.value === 'glass' ? showcaseSurface.value : material.value,
);
document.documentElement.lang = locale.value === 'zh' ? 'zh-CN' : 'en';

function setTheme(value: string, origin?: PageTransitionOrigin): void {
  if (!isThemeMode(value)) return;
  theme.value = value;
  applyThemeMode(value, true, origin, fadeTheme);
  persistThemeMode(value);
}

function setMaterial(value: string): void {
  if (!isMaterial(value) || value === material.value) return;
  material.value = value;
  applyMaterialMode(value, true);
  persistMaterialMode(value);
}

function setStageBackground(value: string): void {
  if (!isStageBackground(value)) return;
  savedBackground.value = value;
  writePreferences({ stageBackground: value });
}

function setShowcaseSurface(value: string): void {
  if (!isShowcaseSurface(value)) return;
  showcaseSurface.value = value;
  writePreferences({ showcaseSurface: value });
}

function setLocale(value: string): void {
  if (!isLocale(value) || value === requestedLocale.value) return;
  requestedLocale.value = value;
  writePreferences({ locale: value });
  const url = new URL(window.location.href);
  url.searchParams.set('lang', value);
  window.history.replaceState(null, '', url);
  applyPlaygroundLocale(locale, value);
}

provide(appearanceControls, { setTheme, setLocale });

type Panel = 'explorer' | 'inspector';
const desktopQuery = window.matchMedia(`(min-width: ${layoutBreakpoints.xl}px)`);
const persistent = ref(desktopQuery.matches);
const openPanel = ref<Panel | null>(null);
const workspace = ref<HTMLElement | null>(null);
// Focus moves to the stage for deep links and history too. Only keyboard
// navigation should paint the focus ring, so the shell tracks the modality
// instead of relying on the browser's programmatic-focus heuristic.
const focusReveal = ref(false);
let returnFocus: HTMLElement | null = null;
let focusFrame = 0;

function editPreview(update: () => void, fade: boolean): void {
  if (!fade) {
    update();
    return;
  }

  const region = workspace.value?.querySelector<HTMLElement>('[data-specimen-variant-region]');
  const target = region?.querySelector<HTMLElement>('[data-specimen-variant-target]') ?? region;
  if (!target?.getClientRects().length) {
    update();
    return;
  }

  void startViewTransition(
    async () => {
      update();
      await nextTick();
    },
    {
      variant: 'fade',
      scope: 'region',
      target,
      contentTarget: target,
      resizeTarget: null,
      nativeSnapshot: false,
    },
  );
}

function revealFocus(): void {
  focusReveal.value = true;
}

function concealFocus(): void {
  focusReveal.value = false;
}

function showPanel(panel: Panel, event: MouseEvent): void {
  if (persistent.value) return;
  returnFocus = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  openPanel.value = panel;
}

function closePanel(restoreFocus = true): void {
  if (openPanel.value === null) return;
  openPanel.value = null;
  const trigger = returnFocus;
  returnFocus = null;
  if (restoreFocus) void nextTick().then(() => trigger?.focus({ preventScroll: true }));
}

function syncLayout(event: MediaQueryListEvent): void {
  closePanel(false);
  persistent.value = event.matches;
}

function focusRoute(): void {
  cancelAnimationFrame(focusFrame);
  const selectedRoute = route.value;
  focusFrame = requestAnimationFrame(() => {
    const stage = workspace.value;
    if (stage === null || route.value !== selectedRoute) return;
    stage.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (selectedRoute?.specimenId !== undefined) {
      stage
        .querySelector<HTMLElement>(
          '[data-design-lab-region="docs"], [data-design-lab-region="specimen"]',
        )
        ?.focus({ preventScroll: true });
    } else {
      stage.querySelector<HTMLElement>('[data-stage-heading]')?.focus({ preventScroll: true });
    }
  });
}

function applyRoute(next: ReturnType<typeof resolveLabHash>): void {
  const needsPreload = next !== null && !isPreviewLoaded(specimenById(next.specimenId)?.preview);
  previewRequest += 1;
  previewFailed.value = false;
  previewPending.value = needsPreload;
  route.value = next;
  closePanel(false);
  focusRoute();
  if (needsPreload && next !== null) {
    void loadRoutePreview(`#${next.canonicalHash}`);
  }
}

function navigate(hash: string | null): void {
  const next = hash === null ? null : resolveLabHash(hash);
  if (hash !== null && next === null) return;
  const target = next?.canonicalHash ?? hash;
  if (readHash() !== (target ?? '')) window.history.pushState(null, '', hrefFor(target));
  lastHash = window.location.hash;
  applyRoute(next);
}

function navigateLink(event: MouseEvent, hash: string | null): void {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return;
  event.preventDefault();
  navigate(hash);
}

function syncLocation(): void {
  const rawHash = window.location.hash;
  if (rawHash === lastHash) return;
  lastHash = rawHash;
  const hash = readHash();
  const next = resolveLabHash(hash);
  if (hash !== '' && next === null) {
    // Direct-rendered modules still own their unregistered in-page anchors.
    if (route.value === null) window.history.replaceState(null, '', hrefFor(null));
    return;
  }
  applyRoute(next);
}

function saveWorkspace(): void {
  if (!previewPending.value) saveScrollPosition(workspace.value);
}

let stopThemeObservation: (() => void) | undefined;
onMounted(async () => {
  stopThemeObservation = observeSystemTheme();
  desktopQuery.addEventListener('change', syncLayout);
  window.addEventListener('pointerdown', concealFocus, true);
  window.addEventListener('keydown', revealFocus, true);
  window.addEventListener('popstate', syncLocation);
  window.addEventListener('hashchange', syncLocation);
  window.addEventListener('pagehide', saveWorkspace);
  if (initialPreview !== undefined) {
    await initialPreview;
    await nextTick();
  }
  // Restore only after the initial preview gives the stage its scroll height.
  if (route.value === initialRoute && workspace.value !== null) {
    if (!restoreScrollPosition(workspace.value) && initialRoute?.specimenId !== undefined) {
      focusRoute();
    }
  }
});

onBeforeUnmount(() => {
  stopThemeObservation?.();
  desktopQuery.removeEventListener('change', syncLayout);
  window.removeEventListener('pointerdown', concealFocus, true);
  window.removeEventListener('keydown', revealFocus, true);
  window.removeEventListener('popstate', syncLocation);
  window.removeEventListener('hashchange', syncLocation);
  window.removeEventListener('pagehide', saveWorkspace);
  cancelAnimationFrame(focusFrame);
});
</script>

<template>
  <div
    class="playground-shell"
    :data-persistent="persistent || undefined"
    :data-canvas="canvas"
    :data-focus-reveal="focusReveal || undefined"
  >
    <LabToolbar
      :locale="locale"
      :requested-locale="requestedLocale"
      :theme="theme"
      :material="material"
      :persistent="persistent"
      :open-panel="openPanel"
      :show-inspector="canvas !== 'docs'"
      :show-fps="showFps"
      @theme="setTheme"
      @material="setMaterial"
      @locale="setLocale"
      @panel="showPanel"
    />
    <UiDrawer
      id="design-lab-navigation"
      data-playground-navigation
      :open="persistent || openPanel === 'explorer'"
      :modal="!persistent"
      side="left"
      class="playground-shell__panel playground-shell__explorer ui-surface-floating"
      data-neoverse-surface-overflow="visible"
      aria-labelledby="explorer-title"
      :role="persistent ? 'complementary' : undefined"
      @update:open="(open) => !open && openPanel === 'explorer' && closePanel()"
    >
      <LabExplorer
        :locale="locale"
        :persistent="persistent"
        :route="route"
        :home-href="hrefFor(null)"
        @close="closePanel()"
        @navigate="navigateLink"
      />
    </UiDrawer>
    <main
      ref="workspace"
      data-design-lab-workspace
      v-rails:both
      class="playground-shell__workspace nv-scroll-smooth"
      :data-stage-background="stageBackground"
      aria-labelledby="stage-title"
    >
      <LabDocsPage
        v-if="canvas === 'docs'"
        :key="specimen?.id ?? 'docs'"
        :locale="locale"
        :family="family"
        :specimen="specimen"
        :session="session"
        :preview-pending="previewPending"
        :preview-failed="previewFailed"
        :background="stageBackground"
        @background="setStageBackground"
      />
      <LabStage
        v-else
        :locale="locale"
        :family="family"
        :specimen="specimen"
        :session="session"
        :preview-pending="previewPending"
        :preview-failed="previewFailed"
        :background="stageBackground"
        :surface="sampleSurface"
        @navigate="navigate"
        @background="setStageBackground"
      />
    </main>
    <UiDrawer
      v-if="canvas !== 'docs'"
      id="design-lab-inspector"
      class="playground-shell__panel playground-shell__inspector ui-surface-floating"
      data-neoverse-surface-overflow="visible"
      :open="persistent || openPanel === 'inspector'"
      :modal="!persistent"
      side="right"
      width="calc(var(--neoverse-layout-sidebar-drawer-width) + var(--neoverse-space-6))"
      aria-labelledby="inspector-title"
      :role="persistent ? 'complementary' : undefined"
      @update:open="(open) => !open && openPanel === 'inspector' && closePanel()"
    >
      <div class="ui-scroll-top">
        <LabInspector
          :locale="locale"
          :material="material"
          :persistent="persistent"
          :family="family"
          :specimen="specimen"
          :session="session"
          :surface="sampleSurface"
          @surface="setShowcaseSurface"
          @close="closePanel()"
          @edit-preview="editPreview"
        />
      </div>
    </UiDrawer>
  </div>
</template>
