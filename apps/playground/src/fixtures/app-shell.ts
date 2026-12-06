import { localized } from '../content/locale';

export const shellCopy = {
  title: localized('Project workspace', '项目工作区'),
  navigation: localized('Project navigation', '项目导航'),
  overview: localized('Overview', '概览'),
  task: localized('Create a task', '新建任务'),
  label: localized('Task name', '任务名称'),
  hint: localized(
    'Type here, then resize the window. Your draft stays in place.',
    '先输入任务，再调整窗口宽度。草稿和焦点不会重置。',
  ),
  aside: localized('Project details', '项目详情'),
  milestone: localized('Next milestone: design review', '下一里程碑：设计评审'),
  stack: localized('Stack side regions', '堆叠两侧区域'),
  footer: localized('Workspace settings', '工作区设置'),
} as const;
