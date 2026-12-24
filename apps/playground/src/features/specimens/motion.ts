import type {
  PageTransitionDirection,
  PageTransitionVariant,
  PresenceFallback,
} from '@neoverse-ui/motion';
import { h } from 'vue';
import { lazyComponent, withPreload } from '../../app/lazy-component';
import { localized } from '../../content/playground-content';
import { defineSpecimen } from './lab-specimen-config';

const MotionDisclosureExample = lazyComponent(
  () => import('../../catalogue/motion/MotionDisclosureExample.vue'),
);
const MotionPageExample = lazyComponent(
  () => import('../../catalogue/motion/MotionPageExample.vue'),
);
const MotionPlaygroundExample = lazyComponent(
  () => import('../../catalogue/motion/MotionPlaygroundExample.vue'),
);
const MotionPresenceExample = lazyComponent(
  () => import('../../catalogue/motion/MotionPresenceExample.vue'),
);
const MotionPrimitivesExample = lazyComponent(
  () => import('../../catalogue/motion/MotionPrimitivesExample.vue'),
);
const MotionStaggerExample = lazyComponent(
  () => import('../../catalogue/motion/MotionStaggerExample.vue'),
);

export interface MotionTokensSpecimenProps {
  category: 'all' | 'durations' | 'easings' | 'distances';
}

/** Interactive Motion tokens specimen */
export const motionTokens = withPreload(
  defineSpecimen<MotionTokensSpecimenProps>()({
    initialProps: { category: 'all' },
    initialState: () => ({}),
    controls: {
      props: {
        category: {
          kind: 'select',
          label: localized('Category', '令牌分类'),
          options: [
            { value: 'all', label: localized('All token groups', '全部分类') },
            { value: 'durations', label: localized('Durations', '时长') },
            { value: 'easings', label: localized('Easings', '缓动') },
            { value: 'distances', label: localized('Distances', '行程') },
          ],
        },
      },
    },
    render: ({ props, locale }) =>
      h(MotionPrimitivesExample, { category: props.category ?? 'all', locale }),
  }),
  MotionPrimitivesExample,
);

export interface MotionPresenceSpecimenProps {
  category: 'all' | 'helper' | 'component' | 'stagger';
  fallback: 'full' | PresenceFallback;
}

/** Interactive Presence and stagger list specimen */
export const motionPresence = withPreload(
  defineSpecimen<MotionPresenceSpecimenProps>()({
    initialProps: {
      category: 'all',
      fallback: 'full',
    },
    initialState: () => ({}),
    controls: {
      props: {
        category: {
          kind: 'select',
          label: localized('Category', '演示分类'),
          options: [
            { value: 'all', label: localized('All categories', '全部分类') },
            { value: 'helper', label: localized('Transition helper (presets)', '过渡辅助函数') },
            { value: 'component', label: localized('<UiPresence> component', 'Presence 组件') },
            { value: 'stagger', label: localized('Staggered list reorder', '交错列表重排') },
          ],
        },
        fallback: {
          kind: 'select',
          label: localized('Fallback profile', '回退档位'),
          options: [
            { value: 'full', label: localized('Full motion', '完整动效') },
            { value: 'no-filter', label: localized('No filter', '无滤镜') },
            { value: 'fade-only', label: localized('Fade only', '仅淡入') },
          ],
        },
      },
    },
    render: ({ props, locale }) => {
      const category = props.category ?? 'all';
      const fallback = props.fallback ?? 'full';

      if (category === 'stagger') {
        return h(MotionStaggerExample, { locale });
      }
      if (category === 'all') {
        return h('div', { class: 'grid w-full min-w-0 gap-4' }, [
          h(MotionPresenceExample, {
            locale,
            category: 'all',
            fallback,
            inlineControls: false,
          }),
          h(MotionStaggerExample, { locale }),
        ]);
      }
      return h(MotionPresenceExample, {
        locale,
        category,
        fallback,
        inlineControls: false,
      });
    },
  }),
  [MotionPresenceExample, MotionStaggerExample],
);

export interface MotionTransitionsSpecimenProps {
  category: 'all' | 'theme' | 'width' | 'size' | 'scroll';
}

/** Interactive theme, width, control sizing and edge spring specimen */
export const motionPlayground = withPreload(
  defineSpecimen<MotionTransitionsSpecimenProps>()({
    initialProps: { category: 'all' },
    initialState: () => ({}),
    controls: {
      props: {
        category: {
          kind: 'select',
          label: localized('Category', '演示分类'),
          options: [
            { value: 'all', label: localized('All categories', '全部分类') },
            { value: 'theme', label: localized('Theme transitions', '主题切换光学揭示') },
            { value: 'width', label: localized('Layout width group', '语言宽度协同缩放') },
            { value: 'size', label: localized('Control sizing', '控件尺寸过渡') },
            { value: 'scroll', label: localized('Horizontal edge spring', '横向滚动回弹') },
          ],
        },
      },
    },
    render: ({ props, locale }) =>
      h(MotionPlaygroundExample, {
        category: props.category ?? 'all',
        locale,
      }),
  }),
  MotionPlaygroundExample,
);

export interface MotionDisclosureSpecimenProps {
  animate: boolean;
}

export interface MotionDisclosureSpecimenState {
  expanded: boolean;
}

/** Interactive Disclosure height animation specimen */
export const motionDisclosure = withPreload(
  defineSpecimen<MotionDisclosureSpecimenProps, MotionDisclosureSpecimenState>()({
    initialProps: { animate: true },
    initialState: () => ({ expanded: true }),
    controls: {
      props: {
        animate: { kind: 'boolean', label: localized('Animate height', '启用高度动画') },
      },
      state: {
        expanded: { kind: 'boolean', label: localized('Expanded', '展开列表') },
      },
    },
    render: ({ props, state, setState, locale }) =>
      h(MotionDisclosureExample, {
        expanded: state.expanded,
        animate: props.animate ?? true,
        locale,
        'onUpdate:expanded': (value: boolean) => setState('expanded', value),
      }),
  }),
  MotionDisclosureExample,
);

export interface MotionPageSpecimenProps {
  category: 'all' | 'standard' | 'dissolve';
  variant: Exclude<PageTransitionVariant, 'dissolve'>;
  direction: PageTransitionDirection;
  transitionScope: 'region' | 'document';
  background: 'shared' | 'surface';
  pipeline: 'auto' | 'capture' | 'synthetic' | 'crossfade';
}

/** Interactive Page transition and particle dissolve specimen */
export const motionPage = withPreload(
  defineSpecimen<MotionPageSpecimenProps>()({
    initialProps: {
      category: 'all',
      variant: 'glide',
      direction: 'forward',
      transitionScope: 'region',
      background: 'shared',
      pipeline: 'auto',
    },
    initialState: () => ({}),
    controls: {},
    render: ({ props, locale }) =>
      h(MotionPageExample, {
        category: props.category ?? 'all',
        variant: props.variant ?? 'glide',
        direction: props.direction ?? 'forward',
        transitionScope: props.transitionScope ?? 'region',
        background: props.background ?? 'shared',
        pipeline: props.pipeline ?? 'auto',
        locale,
        inlineControls: true,
      }),
  }),
  MotionPageExample,
);
