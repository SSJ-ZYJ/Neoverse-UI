<script setup lang="ts">
import { type ToastProps, UiButton, UiNotice, UiToast, UiTooltipSurface } from '@neoverse-ui/vue';
import { ref } from 'vue';
import { localize, localized, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { toastPresentationOptions, toastPreviewCopy } from '../../features/specimens/status';
import LabSpecimenSection from '../../features/stage/LabSpecimenSection.vue';
import QaPreviewMatrix from '../../features/stage/QaPreviewMatrix.vue';
import AnchoredTooltipPreview from './AnchoredTooltipPreview.vue';
import BadgeModule from './BadgeModule.vue';
import SkeletonModule from './SkeletonModule.vue';
import StatusIndicatorModule from './StatusIndicatorModule.vue';

const props = defineProps<LabModuleProps>();
const toastOpen = ref(false);
const toastSequence = ref(0);
const toastPresentation = ref<NonNullable<ToastProps['presentation']>>('compact');
const toastDetails = ref(false);

function showToast(presentation: NonNullable<ToastProps['presentation']>) {
  toastPresentation.value = presentation;
  toastSequence.value += 1;
  toastDetails.value = false;
  toastOpen.value = true;
}

function revealToastDetails() {
  toastDetails.value = true;
  toastOpen.value = false;
}

const noticeVariants = ['neutral', 'info', 'success', 'warning', 'danger'] as const;
const copy = {
  notice: {
    label: localized('Notice', '提示'),
    description: localized(
      'Semantic feedback keeps content and optional actions in one stable layout.',
      '语义反馈将内容与可选操作保持在统一、稳定的布局中。',
    ),
    action: localized('Review', '查看'),
    messages: {
      neutral: localized('A neutral notice for supporting context.', '用于补充上下文的中性提示。'),
      info: localized(
        'A new design-system validation report is available.',
        '新的设计系统校验报告已生成。',
      ),
      success: localized(
        'All component contracts passed the focused checks.',
        '所有组件契约均通过了聚焦检查。',
      ),
      warning: localized(
        'This component state needs review before shipping.',
        '该组件状态需要在发布前完成复核。',
      ),
      danger: localized(
        'The consumer contract is incompatible with the current component state.',
        '消费端契约与当前组件状态不兼容。',
      ),
    },
  },
  tooltip: {
    label: localized('TooltipSurface', '工具提示表面'),
    description: localized(
      'Hover or focus either action to see why it is unavailable. Press Escape to dismiss the tooltip.',
      '将指针移到操作上或用键盘聚焦，查看不可用的原因。按 Escape 隐藏提示。',
    ),
    neutral: localized('Neutral tooltip surface', '中性工具提示表面'),
    accent: localized('Accent tooltip surface', '强调工具提示表面'),
  },
} as const;
</script>

<template>
  <div class="grid gap-grid">
    <LabSpecimenSection
      id="status-feedback-badge"
      :title="localize(moduleCopy.badge.label, props.locale)"
      :description="localize(moduleCopy.badge.description, props.locale)"
    >
      <BadgeModule :locale="props.locale" />
    </LabSpecimenSection>

    <LabSpecimenSection
      id="status-feedback-indicator"
      :title="localize(moduleCopy.statusIndicator.label, props.locale)"
      :description="localize(moduleCopy.statusIndicator.description, props.locale)"
    >
      <StatusIndicatorModule :locale="props.locale" />
    </LabSpecimenSection>

    <LabSpecimenSection
      id="status-feedback-skeleton"
      :title="localize(moduleCopy.skeleton.label, props.locale)"
      :description="localize(moduleCopy.skeleton.description, props.locale)"
    >
      <SkeletonModule :locale="props.locale" />
    </LabSpecimenSection>

    <LabSpecimenSection
      id="status-feedback-notice"
      :title="localize(copy.notice.label, props.locale)"
      :description="localize(copy.notice.description, props.locale)"
    >
      <div class="grid gap-2">
        <UiNotice
          v-for="variant in noticeVariants"
          :key="variant"
          :variant="variant"
          :as="variant === 'success' ? 'section' : 'div'"
          :role="variant === 'success' ? 'status' : undefined"
        >
          {{ localize(copy.notice.messages[variant], props.locale) }}
          <template v-if="variant === 'info'" #action>
            <UiButton size="sm" variant="ghost" surface="none">
              {{ localize(copy.notice.action, props.locale) }}
            </UiButton>
          </template>
        </UiNotice>
      </div>
    </LabSpecimenSection>

    <LabSpecimenSection
      id="status-feedback-tooltip"
      :title="localize(copy.tooltip.label, props.locale)"
      :description="localize(copy.tooltip.description, props.locale)"
    >
      <QaPreviewMatrix :locale="props.locale">
        <UiTooltipSurface variant="neutral" role="tooltip">
          {{ localize(copy.tooltip.neutral, props.locale) }}
        </UiTooltipSurface>
        <UiTooltipSurface variant="accent" role="tooltip">
          {{ localize(copy.tooltip.accent, props.locale) }}
        </UiTooltipSurface>
      </QaPreviewMatrix>
      <AnchoredTooltipPreview :locale="props.locale" />
    </LabSpecimenSection>
    <LabSpecimenSection
      id="status-feedback-toast"
      :title="localize(localized('Toast', '短暂反馈'), props.locale)"
      :description="
        localize(
          localized(
            'Repeat a notification to restart its timer, or show just one action.',
            '重复触发通知以重新计时，或仅显示一个操作。',
          ),
          props.locale,
        )
      "
    >
      <div class="flex flex-wrap justify-center gap-2">
        <UiButton
          v-for="{ value, label } in toastPresentationOptions"
          :key="value"
          :data-toast-open="value"
          @click="showToast(value)"
        >
          {{ localize(label, props.locale) }}
        </UiButton>
      </div>
      <p v-if="toastDetails" data-toast-details role="status">
        {{ localize(toastPreviewCopy.details, props.locale) }}
      </p>
      <UiToast
        v-model:open="toastOpen"
        :reset-key="toastSequence"
        @action="revealToastDetails"
        :presentation="toastPresentation"
        variant="success"
        :message="
          !toastOpen
            ? ''
            : localize(
                toastPresentation === 'notification'
                  ? toastPreviewCopy.notification
                  : toastPresentation === 'action-only'
                    ? toastPreviewCopy.action
                    : localized('Changes saved.', '修改已保存。'),
                props.locale,
              )
        "
        :dismiss-label="localize(localized('Dismiss notification', '关闭通知'), props.locale)"
      >
        <template v-if="toastPresentation === 'action'" #action>
          <button type="button" data-toast-action @click="revealToastDetails">
            {{ localize(toastPreviewCopy.action, props.locale) }}
          </button>
        </template>
      </UiToast>
    </LabSpecimenSection>
  </div>
</template>
