import { type FunctionalComponent, h } from 'vue';

export const MotionPreviewFrame: FunctionalComponent = (_, { slots }) =>
  h('div', { class: 'grid w-full min-w-0 grid-cols-1' }, [
    slots.action
      ? h(
          'div',
          { class: 'flex min-w-0 flex-wrap items-center justify-between gap-3 px-4' },
          slots.action(),
        )
      : null,
    slots.default?.(),
  ]);
