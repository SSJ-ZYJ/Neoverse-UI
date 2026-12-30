<script setup lang="ts">
import { startViewTransition } from '@neoverse-ui/motion';
import { layoutBreakpoints } from '@neoverse-ui/tokens';
import { UiButton, UiDrawer } from '@neoverse-ui/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { EditorFrame } from '../../app/app-views';
import { isPreviewLoaded } from '../../app/lazy-component';
import { changePage } from '../../app/page-change';
import { appCopy, localized } from '../../content/playground-content';
import { createAppearance } from '../../runtime/createAppearance';
import { readPreferences, writePreferences } from '../../runtime/playground-preferences';
import { restoreScrollPosition, saveScrollPosition } from '../../runtime/scroll-restoration';
import { vRails } from '../../runtime/scrollbars';
import {
  familyById,
  preloadLabRoute,
  resolveLabHash,
  specimenById,
} from '../catalogue/lab-modules';
import LabDocsPage from '../docs/LabDocsPage.vue';
import { createDrafts } from '../editor/drafts';
import EditorInspector from '../editor/EditorInspector.vue';
import SourceDock from '../editor/SourceDock.vue';
import LabExplorer from '../explorer/LabExplorer.vue';
import LabInspector from '../inspector/LabInspector.vue';
import { standards } from '../site/design-standards';
import LabStage from '../stage/LabStage.vue';
import {
  defaultOverviewBackground,
  defaultStageBackground,
  isStageBackground,
  type StageBackground,
} from '../stage/stage-background';
import { clearExample, createWorkspaceExample, workspaceExample } from '../usage/example-route';
import FrameworkSwitch from '../usage/FrameworkSwitch.vue';
import LabIcon from './LabIcon.vue';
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
  const url = new URL(location.href);
  clearExample(url);
  url.hash = hash ?? '';
  return `${url.pathname}${url.search}${url.hash}`;
}

const emit = defineEmits<{ reference: [href: string] }>();
const initialHash = readHash();
const initialRoute = resolveLabHash(initialHash);
const route = shallowRef(initialRoute);
const { adapter, example, reference, switchAdapter, restoreExample } = createWorkspaceExample(
  initialRoute?.specimenId,
);
const revision = ref(0);
const initialNeedsPreload =
  !example.value &&
  initialRoute !== null &&
  !isPreviewLoaded(specimenById(initialRoute.specimenId)?.preview);
const previewPending = ref(initialNeedsPreload);
const previewFailed = ref(false);
let previewRequest = 0;

async function loadRoutePreview(ready: Promise<void>): Promise<void> {
  const request = ++previewRequest;
  let failed = false;
  try {
    await ready;
  } catch {
    failed = true;
  }
  if (request !== previewRequest) return;
  previewFailed.value = failed;
  previewPending.value = false;
}

const initialPreview = initialNeedsPreload
  ? loadRoutePreview(preloadLabRoute(window.location.hash))
  : undefined;
if (window.location.hash !== '' && route.value?.canonicalHash !== initialHash) {
  window.history.replaceState(null, '', hrefFor(route.value?.canonicalHash ?? null));
}
let lastHash = window.location.hash;
const family = computed(() =>
  route.value === null ? undefined : familyById(route.value.familyId),
);
const canvas = computed(() => (example.value ? 'stage' : (route.value?.canvas ?? 'overview')));
const inspectable = computed(() => canvas.value !== 'docs');
const specimenId = computed(() => route.value?.specimenId);
const specimen = computed(() =>
  specimenId.value === undefined ? undefined : specimenById(specimenId.value),
);
// Editing is intentionally page-lifetime state: leaving the specimen or
// reloading the document starts again from the specimen's initial fields.
const session = computed(() => {
  if (example.value) return;
  const preview = specimen.value?.preview;
  return typeof preview === 'object' ? preview.createSession() : undefined;
});

const preferences = readPreferences();
const showFps = new URLSearchParams(window.location.search).get('fps') !== '0';
const { locale, requestedLocale, theme, material, setTheme, setMaterial, setLocale } =
  createAppearance(preferences);
const reset = localized('Reset example', '重置示例');
const drafts = computed(() => {
  if (!example.value) return;
  return { ...createDrafts(example.value, locale.value), revision: revision.value };
});
const draft = computed(() => drafts.value?.open(adapter.value));
function openReference(hash: string) {
  emit(
    'reference',
    `/?lang=${locale.value}&theme=${theme.value}&material=${material.value}${hash}`,
  );
}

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

type Panel = 'explorer' | 'inspector';
const desktopQuery = window.matchMedia(`(min-width: ${layoutBreakpoints.xl}px)`);
const desktop = ref(desktopQuery.matches);
const persistent = computed(() => desktop.value && canvas.value !== 'overview');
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
  desktop.value = event.matches;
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
  closePanel(false);
  const nextExample = workspaceExample(next?.specimenId);
  const ready =
    next && !nextExample && !isPreviewLoaded(specimenById(next.specimenId)?.preview)
      ? preloadLabRoute(next.canonicalHash)
      : undefined;
  // An initial deep link has no live content to retain. Keep its skeleton
  // responsive to history even if the first chunk is still in flight.
  if (previewPending.value && ready) {
    restoreExample(nextExample);
    route.value = next;
    focusRoute();
    void loadRoutePreview(ready);
    return;
  }
  previewRequest++;
  void changePage(ready, (failed) => {
    restoreExample(nextExample);
    previewFailed.value = failed;
    previewPending.value = false;
    route.value = next;
    focusRoute();
  });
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
  if (location.pathname === '/') return;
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
  if (!previewPending.value && readHash() === (route.value?.canonicalHash ?? '')) {
    saveScrollPosition(workspace.value);
  }
}

onMounted(async () => {
  document.title = appCopy.pageTitle[locale.value];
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
    :data-example="example?.id"
    :data-focus-reveal="focusReveal || undefined"
  >
    <LabToolbar
      :locale="locale"
      :requested-locale="requestedLocale"
      :theme="theme"
      :material="material"
      :persistent="persistent"
      :open-panel="openPanel"
      :show-inspector="inspectable"
      :reference="reference"
      :show-fps="showFps"
      :specimen="family?.domain === 'lab' ? undefined : specimen"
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
        :preview-pending="!example && previewPending"
        :preview-failed="!example && previewFailed"
        :background="stageBackground"
        :surface="sampleSurface"
        :example-title="example?.topic ? standards[example.topic].label[locale] : undefined"
        @navigate="navigate"
        @background="setStageBackground"
      >
        <template v-if="draft" #tools>
          <div class="playground-example-tools">
            <FrameworkSwitch
              :locale="locale"
              :model-value="adapter"
              @update:model-value="switchAdapter"
            />
            <UiButton size="sm" variant="ghost" surface="none" @click="revision++">
              <template #leading><LabIcon name="replay" /></template>
              {{ reset[locale] }}
            </UiButton>
          </div>
        </template>
        <template v-if="example && drafts && draft" #default>
          <div
            :key="`${example.id}-${locale}-${drafts.revision}`"
            class="playground-live"
            :aria-busy="draft.pending"
          >
            <p
              v-if="draft.pending && !draft.components.length"
              role="status"
              class="text-secondary text-body-sm"
            >
              {{ appCopy.loadingPreview[locale] }}
            </p>
            <EditorFrame
              v-for="file in drafts.files"
              v-show="file === draft"
              :key="file.adapter"
              :draft="file"
              :locale="locale"
              :material="material"
              @reference="openReference"
            />
          </div>
        </template>
      </LabStage>
      <SourceDock v-if="draft" :draft="draft" :locale="locale" />
    </main>
    <UiDrawer
      v-if="inspectable"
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
      <!-- Replace the scroll host with its rails, not the fragment next to a removed rail. -->
      <div :key="draft?.filename" class="ui-scroll-top">
        <EditorInspector
          v-if="draft"
          :draft="draft"
          :persistent="persistent"
          :locale="locale"
          @close="closePanel()"
        />
        <LabInspector
          v-else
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
