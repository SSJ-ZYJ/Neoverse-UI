<script setup lang="ts">
import { UiProgress } from '@neoverse-ui/vue';
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { resolveWorkspaceLocale } from '../content/locale';
import { appCopy } from '../content/playground-content';
import { preloadLabRoute } from '../features/catalogue/lab-modules';
import { readPreferences } from '../runtime/playground-preferences';
import { EditorFrame, LabBoard, LabWorkspace, LibrarySite } from './app-views';
import { frameView } from './frame-state';
import { preloadComponent } from './lazy-component';
import { changePage, pageLoading } from './page-change';

const root = document.documentElement;
const site = ref(root.dataset.playgroundView === 'site');

async function prepareView(url: URL) {
  if (url.pathname === '/') {
    const locale = resolveWorkspaceLocale(
      url.searchParams.get('lang'),
      readPreferences().locale,
      navigator.language,
    );
    const [{ preparePage }] = await Promise.all([
      import('../features/site/prepare-page'),
      preloadComponent(LibrarySite),
    ]);
    const adapter = url.searchParams.get('framework') === 'react' ? 'react' : 'vue';
    return preparePage(url.hash, locale, adapter);
  }
  await Promise.all([
    preloadComponent(LabWorkspace),
    url.searchParams.has('example') ? preloadComponent(EditorFrame) : preloadLabRoute(url.hash),
  ]);
}

function switchView(href: string, push = true) {
  const url = new URL(href, location.origin);
  const source = location.href;
  function commit(failed: boolean) {
    if (location.href !== source) return;
    if (failed) {
      // A stale deployment may have removed the requested entry chunk.
      if (push) location.assign(url);
      else location.reload();
      return;
    }
    if (push) history.pushState(null, '', url);
    site.value = url.pathname === '/';
    root.dataset.playgroundView = site.value ? 'site' : 'shell';
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (site.value || !url.hash) {
      const target = site.value ? '.library-site > main' : '[data-stage-heading]';
      void nextTick().then(() =>
        document.querySelector<HTMLElement>(target)?.focus({ preventScroll: true }),
      );
    }
  }
  void changePage(prepareView(url), commit, url.pathname === '/' ? 'down' : 'up');
}

function followLink(event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  ) {
    return;
  }
  const link = event.target.closest<HTMLAnchorElement>('a[data-playground-link]');
  if (!link || link.target || link.hasAttribute('download') || link.origin !== location.origin) {
    return;
  }
  event.preventDefault();
  switchView(link.href);
}

function restoreView() {
  if ((location.pathname === '/') !== site.value) switchView(location.href, false);
}

onMounted(() => {
  if (frameView) return;
  history.scrollRestoration = 'manual';
  window.addEventListener('click', followLink);
  window.addEventListener('popstate', restoreView);
});
onBeforeUnmount(() => {
  window.removeEventListener('click', followLink);
  window.removeEventListener('popstate', restoreView);
});
</script>

<template>
  <LabBoard v-if="frameView" />
  <LibrarySite v-else-if="site" />
  <LabWorkspace v-else @reference="switchView" />
  <UiProgress
    v-if="pageLoading"
    class="playground-route-progress"
    size="sm"
    indeterminate
    :aria-label="appCopy.loadingPreview[root.lang === 'zh-CN' ? 'zh' : 'en']"
  />
</template>
