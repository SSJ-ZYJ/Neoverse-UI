<script setup lang="ts">
import { useId } from 'vue';
import type { ProfileCardProps } from '../../types/profile';
import UiCard from '../surfaces/UiCard.vue';
import UiAvatar from './UiAvatar.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ProfileCardProps>(), {
  src: '',
  tone: 'accent',
  layout: 'row',
  surface: 'auto',
});
const nameId = `${useId()}-profile-name`;
</script>

<template>
  <UiCard
    :aria-labelledby="$attrs['aria-label'] ? undefined : nameId"
    v-bind="$attrs"
    as="section"
    :surface="props.surface"
    class="ui-profile-card"
    :data-layout="props.layout"
    :data-tone="props.tone"
  >
    <span class="ui-profile-avatar" :data-tone="props.tone" aria-hidden="true">
      <UiAvatar :name="props.name" :src="props.src" shape="circle" size="lg" />
    </span>
    <div class="ui-profile-card__body">
      <h2 :id="nameId" class="ui-profile-card__name" data-neoverse-size-motion-label="flow">
        {{ props.name }}
      </h2>
      <p
        v-if="props.subtitle"
        class="ui-profile-card__subtitle"
        data-neoverse-size-motion-label="flow"
      >
        {{ props.subtitle }}
      </p>
      <div v-if="$slots.status" class="ui-profile-card__status"><slot name="status" /></div>
      <p
        v-if="props.description"
        class="ui-profile-card__description"
        data-neoverse-size-motion-label="flow"
      >
        {{ props.description }}
      </p>
    </div>
    <div v-if="$slots.actions" class="ui-profile-card__actions"><slot name="actions" /></div>
  </UiCard>
</template>
