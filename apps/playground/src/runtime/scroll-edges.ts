import type { ObjectDirective } from 'vue';

const observers = new WeakMap<HTMLElement, { observer: ResizeObserver; scroll: () => void }>();

function observeContent(viewport: HTMLElement, observer: ResizeObserver): void {
  observer.disconnect();
  observer.observe(viewport);
  for (const child of viewport.children) observer.observe(child);
}

/** Update the vertical fades when a shell pane scrolls or its content changes size. */
export const vScrollEdges: ObjectDirective<HTMLElement> = {
  mounted(viewport) {
    let limit = 0;
    const scroll = () => {
      const top = viewport.scrollTop;
      viewport.toggleAttribute('data-neoverse-scrolled', top > 1);
      viewport.toggleAttribute('data-neoverse-scroll-below', limit - top > 1);
    };
    const measure = () => {
      limit = viewport.scrollHeight - viewport.clientHeight;
      scroll();
    };
    const observer = new ResizeObserver(measure);
    observers.set(viewport, { observer, scroll });
    observeContent(viewport, observer);
    viewport.addEventListener('scroll', scroll, { passive: true });
    measure();
  },
  updated(viewport) {
    const binding = observers.get(viewport);
    if (binding) observeContent(viewport, binding.observer);
  },
  unmounted(viewport) {
    const binding = observers.get(viewport);
    if (!binding) return;
    viewport.removeEventListener('scroll', binding.scroll);
    binding.observer.disconnect();
    observers.delete(viewport);
  },
};
