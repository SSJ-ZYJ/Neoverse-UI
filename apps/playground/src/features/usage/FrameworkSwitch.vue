<script setup lang="ts">
import { Icon } from '@iconify/vue/offline';
import react from '@iconify-icons/logos/react';
import vue from '@iconify-icons/logos/vue';
import { UiSegmentedControl } from '@neoverse-ui/vue';
import { h } from 'vue';
import { type Locale, localized } from '../../content/playground-content';
import type { Adapter } from './example-route';

defineProps<{ locale: Locale }>();
const adapter = defineModel<Adapter>({ required: true });
const label = localized('Framework', '选择框架');
const options = [
  { value: 'vue', label: 'Vue', icon: () => h(Icon, { icon: vue }) },
  { value: 'react', label: 'React', icon: () => h(Icon, { icon: react }) },
];
</script>

<template>
  <UiSegmentedControl
    size="sm"
    shape="rounded"
    variant="icon-label"
    :options="options"
    :model-value="adapter"
    :aria-label="label[locale]"
    @update:model-value="adapter = $event === 'react' ? 'react' : 'vue'"
  />
</template>
