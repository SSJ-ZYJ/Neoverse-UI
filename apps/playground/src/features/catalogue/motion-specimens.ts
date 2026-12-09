import { h } from 'vue';
import { lazyComponent, withPreload } from '../../app/lazy-component';
import { motionPlaygroundCopy } from '../../catalogue/motion/motion-playground-copy';
import type { Locale } from '../../content/locale';
import { localized, moduleCopy } from '../../content/playground-content';
import * as interactive from '../specimens/lab-interactive-specimens';

const MotionDisclosureModule = lazyComponent(
  () => import('../../catalogue/motion/MotionDisclosureModule.vue'),
);
const MotionPageModule = lazyComponent(() => import('../../catalogue/motion/MotionPageModule.vue'));
const MotionPlaygroundModule = lazyComponent(
  () => import('../../catalogue/motion/MotionPlaygroundModule.vue'),
);
const MotionPresenceModule = lazyComponent(
  () => import('../../catalogue/motion/MotionPresenceModule.vue'),
);
const MotionTokensModule = lazyComponent(
  () => import('../../catalogue/motion/MotionTokensModule.vue'),
);

export const motionModules = [
  {
    id: 'motion-tokens',
    label: localized('Motion tokens', '动效令牌'),
    description: moduleCopy.motion.primitive.description,
    canvas: 'stage',
    component: MotionTokensModule,
  },
  {
    id: 'motion-presence',
    label: moduleCopy.motion.presence.label,
    description: moduleCopy.motion.presence.description,
    canvas: 'stage',
    component: MotionPresenceModule,
  },
  {
    id: 'motion-playground',
    label: motionPlaygroundCopy.label,
    description: motionPlaygroundCopy.description,
    canvas: 'stage',
    component: MotionPlaygroundModule,
  },
  {
    id: 'motion-disclosure',
    label: moduleCopy.motion.disclosure.label,
    description: moduleCopy.motion.disclosure.description,
    canvas: 'stage',
    component: MotionDisclosureModule,
  },
  {
    id: 'motion-page',
    label: moduleCopy.motion.page.label,
    description: moduleCopy.motion.page.description,
    canvas: 'stage',
    component: MotionPageModule,
  },
] as const;

const LayoutMotionExample = lazyComponent(
  () => import('../../catalogue/motion/LayoutMotionExample.vue'),
);
const MotionDeclarativeExample = lazyComponent(
  () => import('../../catalogue/motion/MotionDeclarativeExample.vue'),
);
const layoutReflow = withPreload(
  (locale: Locale) => h(LayoutMotionExample, { locale }),
  LayoutMotionExample,
);
const motionDeclarative = withPreload(
  (locale: Locale) => h(MotionDeclarativeExample, { locale }),
  MotionDeclarativeExample,
);

export const motionSpecimens = [
  {
    id: 'foundation-motion',
    preview: interactive.motionTokens,
    label: localized('Motion tokens', '动效令牌'),
    description: moduleCopy.motion.primitive.description,
    apiNames: [],
    tags: ['foundation', 'motion', 'tokens'],
    kind: 'foundation',
    canvas: 'docs',
  },
  {
    id: 'foundation-motion-presence',
    preview: interactive.motionPresence,
    label: moduleCopy.motion.presence.label,
    apiNames: ['UiPresence'],
    tags: ['foundation', 'motion', 'presence', 'transition', 'stagger', 'view-transition'],
    kind: 'foundation',
  },
  {
    id: 'foundation-motion-playground',
    preview: interactive.motionPlayground,
    label: motionPlaygroundCopy.label,
    apiNames: [],
    tags: [
      'foundation',
      'motion',
      'theme',
      'reveal',
      'crossfade',
      'locale',
      'size',
      'layout',
      'width',
      'resize',
    ],
    kind: 'foundation',
  },
  {
    id: 'foundation-motion-disclosure',
    preview: interactive.motionDisclosure,
    label: moduleCopy.motion.disclosure.label,
    apiNames: [],
    tags: ['foundation', 'motion', 'disclosure', 'collapse', 'expand', 'height', 'inert'],
    kind: 'foundation',
  },
  {
    id: 'foundation-motion-declarative',
    preview: motionDeclarative,
    label: localized('Declarative motion', '声明式动效组合'),
    description: localized(
      'Scroll reveal, card stagger, mounted collapse, scoped layout reflow, and shared-element transitions composed in one page.',
      '在一个页面内组合滚动揭示、卡片序列、内容展开收起、局部布局重排与共享元素过渡。',
    ),
    apiNames: ['UiReveal', 'UiStagger', 'UiCollapse'],
    tags: ['foundation', 'motion', 'reveal', 'scroll', 'stagger', 'collapse', 'reflow', 'morph'],
    kind: 'foundation',
    canvas: 'docs',
    width: 'wide',
  },
  {
    id: 'layout-reflow',
    preview: layoutReflow,
    label: localized('Layout reflow', '布局切换动效'),
    description: localized(
      'Move a release ticket between columns. Resizing the page does not start the animation.',
      '让发布任务在两列之间移动。改变视口宽度不会触发动画。',
    ),
    apiNames: [],
    tags: ['motion', 'layout', 'reflow'],
    kind: 'foundation',
    canvas: 'docs',
  },
  {
    id: 'foundation-motion-page',
    preview: interactive.motionPage,
    label: moduleCopy.motion.page.label,
    description: moduleCopy.motion.page.description,
    apiNames: [],
    tags: [
      'foundation',
      'motion',
      'page',
      'transition',
      'glide',
      'slide',
      'push',
      'depth',
      'veil',
      'curtain',
      'iris',
      'morph',
      'dissolve',
      'particle',
      'webgl',
      'view-transition',
    ],
    kind: 'foundation',
    canvas: 'docs',
    width: 'wide',
  },
] as const;
