import { localized } from './locale';

export const interactionRules = [
  localized(
    'Use one subtle hover cue on the target. When a control responds, its parent card stays still. Keep actions visible on touch screens.',
    '悬停时只让操作目标轻微回应。控件已有反馈，外层卡片就保持静止。触屏上也要能直接找到操作。',
  ),
  localized(
    'Reserve underlines for links in prose. Never underline navigation, breadcrumbs, card titles or standalone actions, even on hover or focus.',
    '只有正文链接使用下划线。导航、面包屑、卡片标题和独立操作即使悬停或聚焦也不加下划线。',
  ),
  localized(
    'Keep the current selection visible after the pointer leaves. Show keyboard focus with a separate ring.',
    '指针移开后仍要看得出选中项。用独立的焦点环标明键盘焦点。',
  ),
] as const;
