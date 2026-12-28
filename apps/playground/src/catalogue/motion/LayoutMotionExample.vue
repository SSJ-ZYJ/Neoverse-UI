<script setup lang="ts">
import { attachScopedLayoutReflow } from '@neoverse-ui/motion';
import { UiButton, UiSurface } from '@neoverse-ui/vue';
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { type Locale, localize, localized } from '../../content/locale';
import '../layout/layout-demo.css';
import './layout-reflow-demo.css';

const props = defineProps<{ locale: Locale }>();
const inReview = ref(false);
const stage = ref<HTMLElement>();
let motion: ReturnType<typeof attachScopedLayoutReflow> | undefined;
const copy = {
  board: localized('Release board', '发布看板'),
  ready: localized('Ready', '待审核'),
  review: localized('In review', '审核中'),
  ticket: localized('Release notes', '更新日志'),
  forward: localized('Send to review', '送审'),
  back: localized('Return to ready', '退回待审核'),
} as const;
const t = (key: keyof typeof copy) => localize(copy[key], props.locale);

onMounted(() => {
  if (stage.value) motion = attachScopedLayoutReflow(stage.value);
});
onBeforeUnmount(() => motion?.dispose());

async function moveTicket() {
  motion?.capture();
  inReview.value = !inReview.value;
  await nextTick();
  motion?.reconcile();
}
</script>

<template>
  <section class="layout-demo-panel layout-demo-board" :aria-label="t('board')">
    <header class="layout-demo-toolbar">
      <h3 class="text-title-md font-title text-primary">{{ t('board') }}</h3>
      <UiButton
        size="sm"
        variant="secondary"
        data-contract-layout-motion-toggle
        @click="moveTicket"
      >
        <span class="layout-demo-board-action">
          <span :aria-hidden="inReview">{{ t('forward') }}</span>
          <span :aria-hidden="!inReview">{{ t('back') }}</span>
        </span>
      </UiButton>
    </header>
    <div
      ref="stage"
      class="layout-demo-reflow"
      :data-review="inReview || undefined"
      data-contract-layout-motion
    >
      <UiSurface surface="auto" class="layout-demo-lane" data-contract-static-lane>{{
        t('ready')
      }}</UiSurface>
      <UiSurface surface="auto" class="layout-demo-lane" data-contract-static-lane>{{
        t('review')
      }}</UiSurface>
      <div class="layout-demo-ticket" data-neoverse-layout-item data-contract-reflow-item>
        <span class="layout-demo-index">UI-06</span>
        <strong>{{ t('ticket') }}</strong>
        <span class="layout-demo-visually-hidden" aria-live="polite">
          {{ t(inReview ? 'review' : 'ready') }}
        </span>
      </div>
    </div>
  </section>
</template>
