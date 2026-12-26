import type {
  PageTransitionDirection,
  PageTransitionVariant,
  PresenceFallback,
} from '@neoverse-ui/motion';
import { h } from 'vue';
import { lazyComponent, withPreload } from '../../app/lazy-component';
import { motionPlaygroundCopy } from '../../catalogue/motion/motion-playground-copy';
import { localized, moduleCopy } from '../../content/playground-content';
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
            { value: 'helper', label: localized('Transition helper', '过渡辅助函数') },
            { value: 'component', label: localized('UiPresence', 'UiPresence 组件') },
            { value: 'stagger', label: moduleCopy.motion.presence.stagger },
          ],
        },
        fallback: {
          kind: 'select',
          label: moduleCopy.motion.presence.fallbackLabel,
          options: [
            { value: 'full', label: moduleCopy.motion.presence.fallbackFull },
            { value: 'no-filter', label: moduleCopy.motion.presence.fallbackNoFilter },
            { value: 'fade-only', label: moduleCopy.motion.presence.fallbackFadeOnly },
          ],
        },
      },
    },
    render: ({ props, locale }) => {
      const category = props.category ?? 'all';
      const fallback = props.fallback ?? 'full';

      return h('div', { class: 'grid w-full min-w-0 max-w-reading-wide grid-cols-1 gap-5' }, [
        category !== 'stagger'
          ? h(MotionPresenceExample, { locale, category, fallback, inlineControls: false })
          : null,
        category === 'all' || category === 'stagger'
          ? h(MotionStaggerExample, { locale, fallback })
          : null,
      ]);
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
            { value: 'theme', label: motionPlaygroundCopy.theme.label },
            { value: 'width', label: motionPlaygroundCopy.locale.label },
            { value: 'size', label: motionPlaygroundCopy.size.label },
            { value: 'scroll', label: motionPlaygroundCopy.scroll.label },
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
  category: 'all' | 'standard' | 'shared' | 'dissolve';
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
