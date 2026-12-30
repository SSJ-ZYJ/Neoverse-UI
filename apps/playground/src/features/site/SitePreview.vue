<script setup lang="ts">
import { ref } from 'vue';
import { isPreviewLoaded, preloadPreview } from '../../app/lazy-component';
import type { Locale } from '../../content/playground-content';
import type { LabFamilyEntry, LabSpecimen } from '../catalogue/lab-modules';
import LabPreviewReveal from '../stage/LabPreviewReveal.vue';

const props = defineProps<{ specimen: LabSpecimen; family: LabFamilyEntry; locale: Locale }>();
const preview = props.specimen.preview;
const session = typeof preview === 'object' ? preview.createSession() : undefined;
const RenderPreview = () =>
  typeof preview === 'function' ? preview(props.locale) : session?.render(props.locale);
const pending = ref(!isPreviewLoaded(preview));
const failed = ref(false);
if (pending.value) {
  void preloadPreview(preview)
    .catch(() => {
      failed.value = true;
    })
    .finally(() => {
      pending.value = false;
    });
}
</script>

<template>
  <LabPreviewReveal
    :specimen="specimen"
    :family="family"
    :locale="locale"
    :pending="pending"
    :failed="failed"
    class="playground-docs__body library-preview"
  >
    <RenderPreview />
  </LabPreviewReveal>
</template>
