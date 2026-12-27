import { localized } from '../../content/playground-content';

export const motionPlaygroundCopy = {
  label: localized('Transitions', '切换动效'),
  description: localized(
    'Switch themes and languages, resize controls, and try the spring at each scroll edge.',
    '切换主题和语言，调整控件尺寸，体验滚动到边缘时的回弹。',
  ),
  theme: {
    label: localized('Theme transition', '主题切换'),
    description: localized(
      'Reveal from the pointer or, with the keyboard, from the center of the button. Compare with a page crossfade.',
      '让新主题从指针位置扩散，键盘操作时从按钮中心扩散。也可以对比整页淡入淡出。',
    ),
    reveal: localized('Reveal theme', '扩散切换'),
    fade: localized('Crossfade theme', '淡入淡出'),
  },
  locale: {
    label: localized('Language and width', '语言与宽度联动'),
    description: localized(
      'The page crossfades when you switch languages. Labels clip or unfold with the available width, without an ellipsis or a separate fade.',
      '切换语言时，页面交叉淡入淡出。控件文字随可用宽度裁切或展开，不显示省略号，也不单独淡隐。',
    ),
    action: localized('Switch to Chinese', '切换到英文'),
    brand: localized('Neoverse UI', 'Neoverse UI'),
    brandSubtitle: localized('Component library', '组件库'),
    navOverview: localized('Home', '首页'),
    navMotion: localized('Motion', '动效'),
    navComponents: localized('Library', '组件库'),
    preferenceLabel: localized('Preferences', '偏好'),
    preferenceValue: localized('System theme', '跟随系统'),
  },
  scroll: {
    label: localized('Scroll edge spring', '滚动边缘回弹'),
    description: localized(
      'Drag past either end and release to see the strip spring back. Use the arrow keys to scroll.',
      '拖过任一端后松手，观察列表回弹。也可用方向键滚动。',
    ),
  },
  size: {
    label: localized('Control size', '控件尺寸'),
    description: localized(
      'Choose a size or press either button to cycle through the sizes.',
      '选择尺寸，或点击下方任一按钮循环切换尺寸。',
    ),
    sample: localized('Preview action', '示例操作'),
    icon: localized('Next size', '切换到下一尺寸'),
  },
} as const;
