import type { LayoutNode } from './model';

export type LayoutPreset = 'columns' | 'stacked';

export function sampleSchema(preset: LayoutPreset, zh: boolean): string {
  const text = (id: string, label: string): LayoutNode => ({ id, type: 'text', props: { label } });
  const card = (id: string, children: LayoutNode[]): LayoutNode => ({
    id,
    type: 'card',
    props: {},
    children: [
      {
        id: `${id}-body`,
        type: 'stack',
        props: { direction: 'column', gap: 3 },
        children,
      },
    ],
  });
  const root: LayoutNode = {
    id: 'reading-room',
    type: 'container',
    props: { width: 'wide', queryScope: true },
    children: [
      {
        id: 'chapters',
        type: 'grid',
        props: {
          columns: preset === 'columns' ? { base: 1, md: 2 } : 1,
          gap: 4,
          responsiveTo: 'container',
        },
        children: [
          card('notes', [
            text('notes-title', zh ? '阅读笔记' : 'Reading notes'),
            text(
              'notes-summary',
              zh ? '按主题整理本周的发现。' : 'Group this week’s findings by topic.',
            ),
            {
              id: 'bookmark',
              type: 'action',
              props: { label: zh ? '收藏笔记' : 'Bookmark notes', action: 'bookmark' },
            },
          ]),
          card('review', [
            text('review-title', zh ? '复习清单' : 'Review list'),
            text(
              'review-summary',
              zh ? '回看本周还未解决的问题。' : 'Revisit the questions still open this week.',
            ),
          ]),
        ],
      },
    ],
  };
  return JSON.stringify({ version: 1, root }, null, 2);
}
