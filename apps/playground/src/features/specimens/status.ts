import {
  type BadgeProps,
  type BadgeVariant,
  type NoticeProps,
  type NoticeVariant,
  type SkeletonProps,
  type SkeletonVariant,
  type StatusIndicatorProps,
  type StatusIndicatorStatus,
  type ToastProps,
  type TooltipSurfaceProps,
  UiBadge,
  UiButton,
  UiNotice,
  UiSkeleton,
  UiStatusIndicator,
  UiToast,
} from '@neoverse-ui/vue';
import { h } from 'vue';
import AnchoredTooltipPreview from '../../catalogue/feedback/AnchoredTooltipPreview.vue';
import {
  type LocalizedText,
  localize,
  localized,
  moduleCopy,
} from '../../content/playground-content';
import { defineSpecimen } from './lab-specimen-config';
import { radius, sizeLabel, statusVariantOptions, variantLabel } from './shared';

const badgeCopy = moduleCopy.badge;
const badgeLabels: Record<BadgeVariant, LocalizedText> = {
  neutral: badgeCopy.controls.neutral,
  info: badgeCopy.controls.info,
  success: badgeCopy.controls.success,
  warning: badgeCopy.controls.warning,
  danger: badgeCopy.controls.danger,
};
const badgeSizeOptions = [
  { value: 'sm', label: badgeCopy.controls.small },
  { value: 'md', label: badgeCopy.controls.medium },
  { value: 'lg', label: badgeCopy.controls.large },
] as const;

/** The editable Badge specimen */
export const badge = defineSpecimen<BadgeProps>()({
  initialProps: { variant: 'neutral', size: 'md' },
  initialState: () => ({}),
  controls: {
    props: {
      variant: { kind: 'select', label: variantLabel, options: statusVariantOptions },
      size: { kind: 'select', label: sizeLabel, options: badgeSizeOptions },
      radius,
    },
  },
  render: ({ props, locale }) =>
    h(UiBadge, { ...props }, () => localize(badgeLabels[props.variant ?? 'neutral'], locale)),
});

const indicatorCopy = moduleCopy.statusIndicator;
const indicatorLabels: Record<StatusIndicatorStatus, LocalizedText> = {
  neutral: indicatorCopy.controls.neutral,
  info: indicatorCopy.controls.info,
  success: indicatorCopy.controls.success,
  warning: indicatorCopy.controls.warning,
  danger: indicatorCopy.controls.danger,
};
const indicatorSizeOptions = [
  { value: 'sm', label: indicatorCopy.controls.small },
  { value: 'md', label: indicatorCopy.controls.medium },
] as const;

/** The editable StatusIndicator specimen */
export const indicator = defineSpecimen<StatusIndicatorProps>()({
  initialProps: { status: 'neutral', size: 'md', pulse: false, loading: false },
  initialState: () => ({}),
  controls: {
    props: {
      status: {
        kind: 'select',
        label: localized('Status', '状态'),
        options: statusVariantOptions,
      },
      size: { kind: 'select', label: sizeLabel, options: indicatorSizeOptions },
      pulse: { kind: 'boolean', label: localized('Pulse', '脉冲') },
      loading: { kind: 'boolean', label: localized('Loading', '加载中') },
    },
  },
  render: ({ props, locale }) =>
    h(UiStatusIndicator, { ...props }, () =>
      localize(indicatorLabels[props.status ?? 'neutral'], locale),
    ),
});

const skeletonCopy = moduleCopy.skeleton;
const skeletonVariantOptions = [
  { value: 'text', label: skeletonCopy.controls.text },
  { value: 'title', label: skeletonCopy.controls.title },
  { value: 'avatar', label: skeletonCopy.controls.avatar },
  { value: 'circle', label: skeletonCopy.controls.circle },
  { value: 'rect', label: skeletonCopy.controls.rect },
] as const;
const skeletonEffectOptions = [
  { value: 'shimmer', label: localized('Shimmer', '微光') },
  { value: 'pulse', label: skeletonCopy.controls.pulse },
  { value: 'none', label: skeletonCopy.controls.static },
] as const;

function skeletonSize(variant: SkeletonVariant | undefined): Record<string, string> {
  switch (variant) {
    case 'avatar':
      return { width: '3rem' };
    case 'circle':
      return { width: '4rem' };
    case 'rect':
      return { width: '12rem', height: '6rem', radius: 'var(--neoverse-radius-xl)' };
    default:
      return { width: '16rem' };
  }
}

/** The editable Skeleton specimen */
export const skeleton = defineSpecimen<SkeletonProps>()({
  initialProps: { variant: 'rect', effect: 'shimmer' },
  initialState: () => ({}),
  controls: {
    props: {
      variant: { kind: 'select', label: variantLabel, options: skeletonVariantOptions },
      effect: {
        kind: 'select',
        label: localized('Effect', '效果'),
        options: skeletonEffectOptions,
      },
    },
  },
  render: ({ props }) =>
    h('div', { class: 'grid w-full justify-items-center' }, [
      h(UiSkeleton, { ...props, ...skeletonSize(props.variant) }),
    ]),
});

const statusMessages: Record<NoticeVariant, LocalizedText> = {
  neutral: localized('A neutral notice for supporting context.', '用于补充上下文的中性提示。'),
  info: localized(
    'An informational notice keeps the next step visible.',
    '信息提示保持下一步可见。',
  ),
  success: localized('Changes were saved successfully.', '修改已成功保存。'),
  warning: localized('Review this warning before continuing.', '继续前请查看此警告。'),
  danger: localized('This action cannot be undone.', '此操作无法撤销。'),
};

/** The editable Notice specimen */
export const notice = defineSpecimen<Pick<NoticeProps, 'variant' | 'radius'>>()({
  initialProps: { variant: 'neutral' },
  initialState: () => ({}),
  controls: {
    props: {
      variant: { kind: 'select', label: variantLabel, options: statusVariantOptions },
      radius,
    },
  },
  render: ({ props, locale }) =>
    h(UiNotice, { ...props }, () => localize(statusMessages[props.variant ?? 'neutral'], locale)),
});

export const toastPresentationOptions = [
  { value: 'compact', label: localized('Brief feedback', '简短反馈') },
  { value: 'action', label: localized('Feedback with action', '带操作反馈') },
  { value: 'action-only', label: localized('Single action', '单独操作') },
  { value: 'notification', label: localized('Multiline notification', '多行通知') },
] as const;

export const toastPreviewCopy = {
  action: localized('View details', '查看详情'),
  details: localized(
    'The saved changes are available in this preview.',
    '保存的修改已在此预览中生效。',
  ),
  notification: localized(
    'Your changes are saved. Review the preview before sharing it with your team.',
    '修改已保存。分享给团队之前，请先检查桌面端与移动端预览，确认状态反馈无误。',
  ),
};

const toastCopy = {
  trigger: localized('Show feedback', '显示反馈'),
  dismiss: localized('Dismiss notification', '关闭通知'),
  visible: localized('Visible', '可见'),
};

/** The editable Toast specimen */
export const toast = defineSpecimen<
  Pick<ToastProps, 'variant' | 'presentation'>,
  { open: boolean; details: boolean; sequence: number }
>()({
  initialProps: { variant: 'success', presentation: 'compact' },
  initialState: () => ({ open: false, details: false, sequence: 0 }),
  controls: {
    props: {
      variant: { kind: 'select', label: variantLabel, options: statusVariantOptions },
      presentation: {
        kind: 'select',
        label: localized('Layout', '布局'),
        options: toastPresentationOptions,
      },
    },
    state: { open: { kind: 'boolean', label: toastCopy.visible } },
  },
  render: ({ props, state, setState, locale }) => {
    const revealDetails = () => {
      setState('details', true);
      setState('open', false);
    };
    return h('div', { class: 'grid justify-items-center' }, [
      h(
        UiButton,
        {
          'data-toast-open': '',
          onClick: () => {
            setState('details', false);
            setState('sequence', state.sequence + 1);
            setState('open', true);
          },
        },
        () => localize(toastCopy.trigger, locale),
      ),
      h(
        UiToast,
        {
          open: state.open,
          resetKey: state.sequence,
          onAction: revealDetails,
          variant: props.variant ?? 'success',
          presentation: props.presentation ?? 'compact',
          message: localize(
            props.presentation === 'notification'
              ? toastPreviewCopy.notification
              : props.presentation === 'action-only'
                ? toastPreviewCopy.action
                : statusMessages[props.variant ?? 'neutral'],
            locale,
          ),
          dismissLabel: localize(toastCopy.dismiss, locale),
          'onUpdate:open': (value: boolean) => setState('open', value),
        },
        props.presentation === 'action'
          ? {
              action: () =>
                h(
                  'button',
                  { type: 'button', onClick: revealDetails },
                  localize(toastPreviewCopy.action, locale),
                ),
            }
          : undefined,
      ),
      h(
        'p',
        { hidden: !state.details, role: 'status' },
        localize(toastPreviewCopy.details, locale),
      ),
    ]);
  },
});

/** The editable TooltipSurface specimen */
export const tooltip = defineSpecimen<TooltipSurfaceProps>()({
  initialProps: { variant: 'neutral' },
  initialState: () => ({}),
  controls: {
    props: {
      variant: {
        kind: 'select',
        label: variantLabel,
        options: [
          { value: 'neutral', label: localized('Neutral', '中性') },
          { value: 'accent', label: localized('Accent', '强调') },
        ],
      },
    },
  },
  render: ({ props, locale }) =>
    h(AnchoredTooltipPreview, { locale, variant: props.variant ?? 'neutral' }),
});
