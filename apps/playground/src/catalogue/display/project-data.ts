import type { DistributionItem } from '@neoverse-ui/tokens';
import { type Locale, localized } from '../../content/locale';

/** Use the same unsorted review counts in both adapters, including an empty category */
function reviewItems(locale: Locale) {
  const current: readonly DistributionItem[] = [
    { id: 'approved', label: localized('Approved', '已通过')[locale], value: 6 },
    {
      id: 'changes',
      label: localized('Changes requested', '需修改')[locale],
      value: 2,
      tone: 'warning',
    },
    {
      id: 'waiting',
      label: localized('Awaiting review', '待审核')[locale],
      value: 4,
      tone: 'secondary',
    },
    { id: 'closed', label: localized('Closed', '已关闭')[locale], value: 0, tone: 'neutral' },
  ];
  return { current, empty: current.map((item) => ({ ...item, value: 0 })) };
}

/** Share the chart labels and datasets between the stage and runtime fixture */
export const reviews = {
  label: localized('Reviews', '审核总数'),
  ring: localized('Show ring', '查看环图'),
  bars: localized('Show bars', '查看条形图'),
  clear: localized('Clear counts', '清零'),
  restore: localized('Restore counts', '恢复数据'),
  en: reviewItems('en'),
  zh: reviewItems('zh'),
};

/** Keep the reviewer profile and its actions consistent across the two fixtures */
export const reviewer = {
  name: 'Alex Morgan',
  subtitle: localized('Design systems lead', '设计系统负责人'),
  description: localized(
    'I review component designs and keyboard interactions.',
    '我负责审核组件设计和键盘交互。',
  ),
  available: localized('Available', '在线'),
  follow: localized('Follow', '关注'),
  mute: localized('Mute', '静音'),
};

/** Include a long revision so narrow lists exercise natural wrapping */
export const release = {
  title: localized('Release details', '发布详情'),
  owner: localized('Maintainer', '维护者'),
  version: localized('Version', '版本'),
  revision: localized('Revision', '修订号'),
  identifier: '7ae095ed2f813669d76b2337d5932c832035858c',
  show: localized('Show full ID', '显示完整编号'),
  hide: localized('Shorten ID', '缩写编号'),
};
