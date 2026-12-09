<script setup lang="ts">
import { UiStack } from '@neoverse-ui/vue';
import { type Locale, localize, moduleCopy } from '../../../content/playground-content';

const props = defineProps<{
  id: string;
  scene: keyof typeof moduleCopy.composition.scenes;
  locale: Locale;
  wide?: boolean;
}>();
const scenes = moduleCopy.composition.scenes;
</script>

<template>
  <UiStack
    as="section"
    :id="props.id"
    :gap="2"
    :class="{ 'md:col-span-2': props.wide }"
    :aria-labelledby="`${props.id}-title`"
  >
    <UiStack as="header" :gap="1">
      <h3 :id="`${props.id}-title`" class="text-subtitle font-heading tracking-heading">
        {{ localize(scenes[props.scene].label, props.locale) }}
      </h3>
      <p class="text-caption text-secondary">
        {{ localize(scenes[props.scene].description, props.locale) }}
      </p>
    </UiStack>
    <slot />
  </UiStack>
</template>
