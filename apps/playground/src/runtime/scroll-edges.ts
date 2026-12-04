import type { ObjectDirective } from 'vue';

const observers = new WeakMap<HTMLElement, ResizeObserver>();

function syncEdges(viewport: HTMLElement): void {
  const { clientHeight, scrollHeight, scrollTop } = viewport;
  viewport.toggleAttribute('data-neoverse-scrolled', scrollTop > 1);
  viewport.toggleAttribute(
    'data-neoverse-scroll-below',
    scrollHeight - clientHeight - scrollTop > 1,
  );
}

function onScroll(event: Event): void {
  syncEdges(event.currentTarget as HTMLElement);
}

function observeContent(viewport: HTMLElement, observer: ResizeObserver): void {
  observer.disconnect();
  observer.observe(viewport);
  for (const child of viewport.children) observer.observe(child);
}

/** Update the vertical fades when a shell pane scrolls or its content changes size. */
export const vScrollEdges: ObjectDirective<HTMLElement> = {
  mounted(viewport) {
    const observer = new ResizeObserver(() => syncEdges(viewport));
    observers.set(viewport, observer);
    observeContent(viewport, observer);
    viewport.addEventListener('scroll', onScroll, { passive: true });
    syncEdges(viewport);
  },
  updated(viewport) {
    const observer = observers.get(viewport);
    if (observer) observeContent(viewport, observer);
  },
  unmounted(viewport) {
    viewport.removeEventListener('scroll', onScroll);
    observers.get(viewport)?.disconnect();
    observers.delete(viewport);
  },
};
