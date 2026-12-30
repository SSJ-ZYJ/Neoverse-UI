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

const HoverFeedbackExample = lazyComponent(
  () => import('../../catalogue/motion/HoverFeedbackExample.vue'),
);
const LayoutMotionExample = lazyComponent(
  () => import('../../catalogue/motion/LayoutMotionExample.vue'),
);
const MotionDeclarativeExample = lazyComponent(
  () => import('../../catalogue/motion/MotionDeclarativeExample.vue'),
);
const hoverFeedback = withPreload(
  (locale: Locale) => h(HoverFeedbackExample, { locale }),
  HoverFeedbackExample,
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
    tags: ['foundation', 'motion', 'tokens', 'duration', 'easing', 'distance'],
    kind: 'foundation',
    canvas: 'docs',
  },
  {
    id: 'foundation-hover',
    preview: hoverFeedback,
    label: localized('Hover feedback', '悬停反馈'),
    description: localized(
      'Hover, tap or use Tab to compare the three effects. The example links stay on this page.',
      '悬停、轻触或用 Tab 聚焦，对比三种反馈。点击示例链接不会跳转。',
    ),
    apiNames: [],
    tags: [
      'hover',
      'focus',
      'press',
      'footer',
      '页脚',
      'interaction',
      'underline',
      'inline link',
      '交互反馈',
      '正文链接',
      '下划线',
      '键盘焦点',
      '选中',
      'ui-hover-link',
      'ui-hover-underline',
      'ui-hover-wash',
    ],
    kind: 'foundation',
    canvas: 'docs',
  },
  {
    id: 'foundation-motion-presence',
    preview: interactive.motionPresence,
    label: moduleCopy.motion.presence.label,
    apiNames: ['UiPresence'],
    tags: ['foundation', 'motion', 'presence', 'enter', 'exit', 'stagger', 'fallback'],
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
      'scroll',
      'spring',
      'transition',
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
      'Combine reveal, stagger and collapse with layout reflow and shared elements.',
      '将滚动入场、交错播放和折叠与布局重排、共享元素过渡组合使用。',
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
    label: localized('Layout reflow', '布局重排'),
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
      'fade',
      'shared-element',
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
