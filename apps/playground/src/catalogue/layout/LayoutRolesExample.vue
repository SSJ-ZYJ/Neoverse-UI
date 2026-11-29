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
        class="layout-role-card"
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
            <span class="text-label-sm font-label text-primary">{{
              localize(token.label, props.locale)
            }}</span>
            <code class="layout-role-card__value text-code">{{
              measured[token.layoutRole] ?? '—'
            }}</code>
          </span>
          <code class="text-code text-secondary">{{ token.className }}</code>
          <code class="text-code text-muted">{{ token.variable }}</code>
        </span>
      </button>
    </fieldset>
  </div>
</template>

<style scoped>
.layout-roles {
  position: relative;
  display: grid;
  gap: var(--neoverse-space-3);
}

.layout-roles__probes {
  position: absolute;
  inset-block-start: 0;
  inset-inline-start: 0;
  block-size: 0;
  visibility: hidden;
  pointer-events: none;
}

.layout-roles__probes > span {
  display: block;
}

.layout-roles__summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--neoverse-space-2);
}

.layout-roles__active-pill {
  display: inline-flex;
  max-inline-size: 100%;
  flex-wrap: nowrap;
  align-items: baseline;
  gap: var(--neoverse-space-2);
  padding: var(--neoverse-space-1) var(--neoverse-space-3);
  border: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-subtle);
  border-radius: var(--neoverse-radius-pill);
  background: var(--neoverse-color-surface-subtle);
  white-space: nowrap;
}

.layout-roles__active-value,
.layout-role-card__value {
  color: var(--neoverse-color-accent-primary);
  font-variant-numeric: tabular-nums;
}

.layout-blueprint {
  padding: var(--neoverse-space-3);
  border: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-subtle);
  border-radius: var(--neoverse-radius-panel);
  background: var(--neoverse-playground-stage-color-field), var(--neoverse-color-surface-canvas);
}

.layout-blueprint__page {
  position: relative;
  display: grid;
  inline-size: 94%;
  min-block-size: 13.5rem;
  margin-inline: auto;
  grid-template-rows: 2.25rem minmax(0, 1fr);
  overflow: hidden;
  border: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-default);
  border-radius: var(--neoverse-radius-card);
  background: var(--neoverse-color-surface-raised);
}

/* Single morphing spotlight frame driven by @neoverse-ui/motion's PPT Morph preset. */
.layout-blueprint__spotlight {
  position: absolute;
  z-index: 2;
  inset: 0;
  border: var(--neoverse-border-width-strong) solid var(--neoverse-color-accent-primary);
  border-radius: var(--neoverse-radius-card);
  background: color-mix(in srgb, var(--neoverse-color-accent-primary) 14%, transparent);
  pointer-events: none;
}

.layout-blueprint__spotlight[data-role='header'] {
  inset: 0 0 auto 0;
  block-size: 2.25rem;
  border-radius: var(--neoverse-radius-card) var(--neoverse-radius-card) 0 0;
}

.layout-blueprint__spotlight[data-role='sidebar'] {
  inset: 2.25rem auto 0 0;
  inline-size: 24%;
  border-radius: 0 0 0 var(--neoverse-radius-card);
}

.layout-blueprint__spotlight[data-role='content'] {
  inset: 2.25rem 0 0 24%;
  border-radius: 0 0 var(--neoverse-radius-card) 0;
}

.layout-blueprint__spotlight[data-role='reading-wide'] {
  inset-block: 4rem 0.75rem;
  inset-inline: 29.5% 5.5%;
  border-radius: var(--neoverse-radius-control);
}

.layout-blueprint__spotlight[data-role='reading'] {
  inset-block: 5.5rem 1.25rem;
  inset-inline: 38% 14%;
  border-radius: var(--neoverse-radius-control-inner);
}

.layout-blueprint__spotlight[data-role='padding-inline'] {
  inset-block: 0;
  inset-inline: 10%;
  border-style: dashed;
  border-radius: 0;
  background: transparent;
}

.layout-blueprint__spotlight[data-role='padding-block'] {
  inset-block: 14%;
  inset-inline: 0;
  border-style: dashed;
  border-radius: 0;
  background: transparent;
}

.layout-blueprint__spotlight[data-role='sidebar-drawer'] {
  inset: 0 auto 0 0;
  inline-size: 36%;
  border-radius: var(--neoverse-radius-card) 0 0 var(--neoverse-radius-card);
}

.layout-blueprint__header {
  display: flex;
  align-items: center;
  padding-inline: var(--neoverse-space-3);
  border-block-end: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-subtle);
  background: var(--neoverse-color-surface-subtle);
}

.layout-blueprint__body {
  display: grid;
  grid-template-columns: 24% minmax(0, 1fr);
  min-block-size: 0;
}

.layout-blueprint__sidebar {
  display: grid;
  align-content: start;
  gap: var(--neoverse-space-2);
  padding: var(--neoverse-space-3);
  border-inline-end: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-subtle);
  background: var(--neoverse-color-surface-subtle);
}

.layout-blueprint__content {
  display: grid;
  align-content: start;
  gap: var(--neoverse-space-2);
  padding: var(--neoverse-space-3);
}

.layout-blueprint__reading-wide {
  display: grid;
  inline-size: 86%;
  margin-inline: auto;
  gap: var(--neoverse-space-2);
  padding: var(--neoverse-space-2);
  border: var(--neoverse-border-width-thin) dashed var(--neoverse-color-border-default);
  border-radius: var(--neoverse-radius-control);
}

.layout-blueprint__reading {
  display: grid;
  inline-size: 74%;
  margin-inline: auto;
  gap: var(--neoverse-space-1);
  padding: var(--neoverse-space-2);
  border: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-subtle);
  border-radius: var(--neoverse-radius-control-inner);
  background: var(--neoverse-color-surface-subtle);
}

.layout-blueprint__bar {
  display: block;
  block-size: var(--neoverse-space-1);
  border-radius: var(--neoverse-radius-pill);
  background: var(--neoverse-color-border-default);
}

.layout-blueprint__bar--short {
  inline-size: 64%;
}

.layout-blueprint__tag {
  color: var(--neoverse-color-text-muted);
  font-size: var(--neoverse-font-size-2xs);
  font-weight: var(--neoverse-font-weight-medium);
}

.layout-blueprint__band-inline,
.layout-blueprint__band-block,
.layout-blueprint__drawer {
  position: absolute;
  z-index: 1;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--neoverse-motion-state-duration) var(--neoverse-motion-state-easing);
}

.layout-blueprint__band-inline {
  inset: 0;
  background: linear-gradient(
    to right,
    var(--neoverse-color-accent-soft) 0 10%,
    transparent 10% 90%,
    var(--neoverse-color-accent-soft) 90% 100%
  );
}

.layout-blueprint__band-block {
  inset: 0;
  background: linear-gradient(
    to bottom,
    var(--neoverse-color-accent-soft) 0 14%,
    transparent 14% 86%,
    var(--neoverse-color-accent-soft) 86% 100%
  );
}

.layout-blueprint__drawer {
  inset-block: 0;
  inset-inline-start: 0;
  inline-size: 36%;
  padding: var(--neoverse-space-3);
  border-inline-end: var(--neoverse-border-width-strong) solid var(--neoverse-color-accent-primary);
  background: color-mix(
    in srgb,
    var(--neoverse-color-accent-soft) 88%,
    var(--neoverse-color-surface-raised)
  );
  box-shadow: var(--neoverse-shadow-overlay);
  transform: translateX(-100%);
  transition:
    opacity var(--neoverse-motion-state-duration) var(--neoverse-motion-state-easing),
    transform var(--neoverse-motion-state-duration) var(--neoverse-motion-state-easing);
}

.layout-blueprint[data-active-role='padding-inline'] .layout-blueprint__band-inline,
.layout-blueprint[data-active-role='padding-block'] .layout-blueprint__band-block {
  opacity: 1;
}

.layout-blueprint[data-active-role='sidebar-drawer'] .layout-blueprint__drawer {
  opacity: 1;
  transform: translateX(0);
}

.layout-roles__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: var(--neoverse-space-2);
  margin: 0;
  border: 0;
  padding: 0;
}

.layout-role-card {
  display: flex;
  min-inline-size: 0;
  align-items: center;
  gap: var(--neoverse-space-3);
  padding: var(--neoverse-space-2) var(--neoverse-space-3);
  border: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-subtle);
  border-radius: var(--neoverse-radius-control);
  background: var(--neoverse-color-surface-subtle);
  text-align: start;
  cursor: pointer;
  transition:
    border-color var(--neoverse-motion-feedback-duration) var(--neoverse-motion-feedback-easing),
    background-color var(--neoverse-motion-feedback-duration) var(--neoverse-motion-feedback-easing);
}

.layout-role-card:hover {
  border-color: var(--neoverse-color-border-default);
}

.layout-role-card:focus-visible {
  outline: var(--neoverse-focus-ring-width) solid var(--neoverse-color-focus-ring);
  outline-offset: var(--neoverse-focus-ring-offset);
}

.layout-role-card[aria-pressed='true'] {
  border-color: var(--neoverse-color-accent-primary);
  background: var(--neoverse-color-accent-soft);
}

.layout-role-card__meta {
  display: grid;
  min-inline-size: 0;
  flex: 1;
  gap: var(--neoverse-space-1);
}

.layout-role-card__meta > code {
  overflow-wrap: anywhere;
  white-space: normal;
}

.layout-role-card__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--neoverse-space-2);
}

@media (prefers-reduced-motion: reduce) {
  .layout-blueprint__band-inline,
  .layout-blueprint__band-block,
  .layout-blueprint__drawer,
  .layout-role-card {
    transition: none;
  }
}
</style>
