<script setup lang="ts">
import { startViewTransition } from '@neoverse-ui/motion';
import { useLayoutWidthMotion } from '@neoverse-ui/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { type Locale, localize, localized } from '../../content/playground-content';
import type { LayoutPreviewRole } from '../../runtime/playground-types';
import { layoutRoleTokens } from '../foundations/lab-data';

const props = defineProps<{ locale: Locale }>();

const copy = {
  hint: localized(
    'Select any layout role below to smoothly morph the highlight onto the region it controls.',
    '点击下方任意布局角色，使用平滑切换动效在页面结构图中实时定位它控制的区域与解析尺寸。',
  ),
  rolesGroup: localized('Page layout roles', '页面布局角色'),
  header: localized('Header', '顶栏'),
  sidebar: localized('Sidebar', '侧栏'),
  drawer: localized('Drawer', '抽屉'),
  content: localized('Content', '内容区'),
  reading: localized('Reading', '阅读列'),
  wide: localized('Wide reading', '宽阅读列'),
} as const;

const activeRole = ref<LayoutPreviewRole>('page');
const summaryRoot = ref<HTMLElement | null>(null);
const blueprintStage = ref<HTMLElement | null>(null);
const measureHost = ref<HTMLElement | null>(null);
const measured = reactive<Record<string, string>>({});

// biome-ignore lint/correctness/useHookAtTopLevel: Vue composables belong at <script setup> top level; the playground's React dependency makes Biome apply React hook rules here.
useLayoutWidthMotion({
  root: summaryRoot,
  targets: '[data-layout-role-pill]',
  trigger: () => `${activeRole.value}:${props.locale}`,
});

const activeToken = computed(
  () =>
    layoutRoleTokens.find((token) => token.layoutRole === activeRole.value) ?? layoutRoleTokens[0],
);

function selectRole(role: LayoutPreviewRole): void {
  if (role === activeRole.value) return;
  void startViewTransition(
    async () => {
      activeRole.value = role;
      await nextTick();
    },
    {
      variant: 'morph',
      target: blueprintStage.value,
      background: 'shared',
    },
  );
}

function measureRoles(): void {
  const host = measureHost.value;
  if (host === null) return;
  for (const probe of host.querySelectorAll<HTMLElement>('[data-role-probe]')) {
    const role = probe.dataset.roleProbe;
    if (role !== undefined) {
      measured[role] = `${Math.round(Number.parseFloat(getComputedStyle(probe).inlineSize))}px`;
    }
  }
}

onMounted(() => {
  requestAnimationFrame(measureRoles);
  window.addEventListener('resize', measureRoles);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', measureRoles);
});
</script>

<template>
  <div class="layout-roles" data-layout-roles>
    <div ref="measureHost" class="layout-roles__probes" aria-hidden="true">
      <span
        v-for="token in layoutRoleTokens"
        :key="token.variable"
        :data-role-probe="token.layoutRole"
        :style="{ inlineSize: `var(${token.variable})` }"
      />
    </div>

    <div ref="summaryRoot" class="layout-roles__summary">
      <p class="text-caption text-secondary">{{ localize(copy.hint, props.locale) }}</p>
      <div v-if="activeToken" data-layout-role-pill class="layout-roles__active-pill">
        <strong class="text-label-sm font-label text-primary">
          {{ localize(activeToken.label, props.locale) }}
        </strong>
        <code class="text-code text-secondary">{{ activeToken.className }}</code>
        <code class="layout-roles__active-value text-code">{{
          measured[activeToken.layoutRole] ?? '—'
        }}</code>
      </div>
    </div>

    <div
      ref="blueprintStage"
      class="layout-blueprint"
      :data-active-role="activeRole"
      data-layout-roles-stage
      aria-hidden="true"
    >
      <div class="layout-blueprint__page">
        <div
          data-neoverse-page-morph="layout-role-spotlight"
          class="layout-blueprint__spotlight"
          :data-role="activeRole"
        />
        <div class="layout-blueprint__band-inline" />
        <div class="layout-blueprint__band-block" />
        <div class="layout-blueprint__drawer">
          <span class="layout-blueprint__tag">{{ localize(copy.drawer, props.locale) }}</span>
        </div>

        <header class="layout-blueprint__header">
          <span class="layout-blueprint__tag">{{ localize(copy.header, props.locale) }}</span>
        </header>

        <div class="layout-blueprint__body">
          <aside class="layout-blueprint__sidebar">
            <span class="layout-blueprint__tag">{{ localize(copy.sidebar, props.locale) }}</span>
            <span class="layout-blueprint__bar" />
            <span class="layout-blueprint__bar layout-blueprint__bar--short" />
          </aside>

          <div class="layout-blueprint__content">
            <span class="layout-blueprint__tag">{{ localize(copy.content, props.locale) }}</span>
            <div class="layout-blueprint__reading-wide">
              <span class="layout-blueprint__tag">{{ localize(copy.wide, props.locale) }}</span>
              <div class="layout-blueprint__reading">
                <span class="layout-blueprint__tag">{{
                  localize(copy.reading, props.locale)
                }}</span>
                <span class="layout-blueprint__bar" />
                <span class="layout-blueprint__bar layout-blueprint__bar--short" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <fieldset class="layout-roles__grid">
      <legend class="sr-only">{{ localize(copy.rolesGroup, props.locale) }}</legend>
      <button
        v-for="token in layoutRoleTokens"
        :key="token.variable"
        type="button"
        class="playground-token-choice layout-role-card"
        data-token-preview="layout"
        :aria-pressed="activeRole === token.layoutRole"
        @click="selectRole(token.layoutRole)"
      >
        <span
          class="playground-layout-preview layout-role-card__thumb shrink-0"
          :data-layout-role="token.layoutRole"
          aria-hidden="true"
        >
          <span class="playground-layout-preview__page">
            <span class="playground-layout-preview__header" />
            <span class="playground-layout-preview__body">
              <span class="playground-layout-preview__sidebar" />
              <span class="playground-layout-preview__content">
                <span class="playground-layout-preview__reading">
                  <span />
                  <span />
                  <span />
                </span>
              </span>
            </span>
            <span class="playground-layout-preview__padding-inline" />
            <span class="playground-layout-preview__padding-block" />
            <span class="playground-layout-preview__drawer" />
          </span>
        </span>
        <span class="layout-role-card__meta">
          <span class="layout-role-card__head">
            <span class="text-label-sm font-label">{{
              localize(token.label, props.locale)
            }}</span>
            <code class="layout-role-card__value text-code">{{
              measured[token.layoutRole] ?? '—'
            }}</code>
          </span>
          <code class="text-code text-secondary">{{ token.className }}</code>
          <code class="text-code text-secondary">{{ token.variable }}</code>
        </span>
      </button>
    </fieldset>
  </div>
</template>

<style scoped src="./layout-roles-example.css"></style>
