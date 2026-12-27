import { localized, moduleCopy } from '../../content/playground-content';

const labels = moduleCopy.composition.scenes.docsNavigationGroup.links;

/** Use the same order for the chapter list and the previous/next controls. */
export const chapters = [
  {
    label: labels.foundations,
    icon: 'article',
    title: localized('Start with the reading order', '先确定阅读顺序'),
    body: localized(
      'Keep the title, introduction, and author on one plane. Use spacing and type size to show the hierarchy before adding a surface.',
      '标题、导语和作者信息放在同一层。先用字号和留白区分主次，再决定是否需要独立表面。',
    ),
    reference: 'UiProse',
    href: '#foundation-prose',
  },
  {
    label: labels.tokens,
    icon: 'spark',
    title: localized('Choose color by meaning', '按语义选色'),
    body: localized(
      'Use the primary text color for the title and the secondary color for metadata. The same roles follow both light and dark themes.',
      '标题使用主要文字色，作者和日期使用次要文字色。切换深浅主题时，语义角色保持不变。',
    ),
    reference: '--neoverse-color-text-primary',
    href: '#foundation-semantic-colors',
  },
  {
    label: labels.materials,
    icon: 'material',
    title: localized('Set the material at the boundary', '在外层选定材质'),
    body: localized(
      'Set the material on the workspace. A card and its controls then use different recipes from the same family without separate overrides.',
      '在工作区指定材质，卡片和内部控件就会使用同一材质下各自的配方，不必逐个指定。',
    ),
    reference: 'data-neoverse-material',
    href: '#materials-core',
  },
  {
    label: labels.controls,
    icon: 'sliders',
    title: localized('Group related actions', '合并相关操作'),
    body: localized(
      'Give the toolbar one surface. Let quiet actions borrow it and reserve the accent for the primary action.',
      '工具栏只需要一个承载操作的表面。辅助按钮共用这层背景，强调色留给主要操作。',
    ),
    reference: 'UiControlSurface',
    href: '#controls-surface',
  },
] as const;
