<script setup lang="ts">
import { UiSkeleton, UiSurface } from '@neoverse-ui/vue';
import { localize, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.skeleton;
</script>

<template>
  <div class="grid gap-grid sm:grid-cols-2 lg:grid-cols-3">
    <UiSurface as="article" surface="none" class="playground-specimen-panel grid gap-3">
      <h3 class="text-label font-label text-primary">
        {{ localize(copy.controls.text, props.locale) }}
      </h3>
      <UiSkeleton variant="text" class="w-full" />
    </UiSurface>
    <UiSurface as="article" surface="none" class="playground-specimen-panel grid gap-3">
      <h3 class="text-label font-label text-primary">
        {{ localize(copy.controls.title, props.locale) }}
      </h3>
      <UiSkeleton variant="title" class="w-4/5" />
    </UiSurface>
    <UiSurface as="article" surface="none" class="playground-specimen-panel grid gap-3">
      <h3 class="text-label font-label text-primary">
        {{ localize(copy.controls.rect, props.locale) }}
      </h3>
      <UiSkeleton
        variant="rect"
        width="100%"
        height="var(--neoverse-space-24)"
        radius="var(--neoverse-radius-xl)"
      />
    </UiSurface>
    <UiSurface as="article" surface="none" class="playground-specimen-panel grid gap-3">
      <h3 class="text-label font-label text-primary">
        {{ localize(copy.controls.circle, props.locale) }}
      </h3>
      <UiSkeleton variant="circle" class="size-16" />
    </UiSurface>
    <UiSurface as="article" surface="none" class="playground-specimen-panel grid gap-3">
      <h3 class="text-label font-label text-primary">
        {{ localize(copy.controls.avatar, props.locale) }}
      </h3>
      <div class="flex items-center gap-3">
        <UiSkeleton variant="avatar" effect="pulse" class="size-12 shrink-0" />
        <div class="grid min-w-0 flex-1 gap-2">
          <UiSkeleton variant="title" class="w-3/5" />
          <UiSkeleton variant="text" class="w-full" />
        </div>
      </div>
    </UiSurface>
    <UiSurface as="article" surface="none" class="playground-specimen-panel grid gap-3">
      <h3 class="text-label font-label text-primary">
        {{ localize(copy.controls.lines, props.locale) }}
      </h3>
      <UiSkeleton :lines="3" class="text-body-sm" />
    </UiSurface>
  </div>
  <UiSurface surface="none" class="playground-specimen-panel grid self-start gap-2 sm:grid-cols-2">
    <div class="grid gap-2">
      <h3 class="text-label font-label text-primary">
        {{ localize(copy.controls.pulse, props.locale) }}
      </h3>
      <UiSkeleton effect="pulse" class="w-4/5" />
    </div>
    <div class="grid gap-2">
      <h3 class="text-label font-label text-primary">
        {{ localize(copy.controls.static, props.locale) }}
      </h3>
      <UiSkeleton effect="none" class="w-3/5" />
    </div>
  </UiSurface>
  <p class="text-body-sm text-secondary">{{ localize(copy.body, props.locale) }}</p>
</template>
