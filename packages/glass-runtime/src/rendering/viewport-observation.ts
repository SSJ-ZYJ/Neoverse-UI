import { glassMotionEvents } from './frame-scheduler.js';

type GlassWindow = Window & {
  CSS?: Pick<typeof CSS, 'supports'>;
  ResizeObserver?: typeof ResizeObserver;
  MutationObserver?: typeof MutationObserver;
  Document?: typeof Document;
};

export const getDocument = (candidate?: Document): Document | undefined =>
  candidate ?? (typeof document === 'undefined' ? undefined : document);

export const getWindow = (ownerDocument?: Document): GlassWindow | undefined =>
  (ownerDocument?.defaultView as GlassWindow | null | undefined) ?? undefined;

type ViewportListeners = {
  scroll: EventListener;
  toggle: EventListener;
  visibility: EventListener;
  motion: EventListener;
  resize: EventListener;
  transparency: (event: MediaQueryListEvent) => void;
  scheme: EventListener;
};

export const observeGlassViewport = (
  document: Document,
  view: Window | undefined,
  listeners: ViewportListeners,
) => {
  const { scroll, toggle, visibility, motion, resize, transparency, scheme } = listeners;
  const reduced = view?.matchMedia?.('(prefers-reduced-transparency: reduce)');
  const dark = view?.matchMedia?.('(prefers-color-scheme: dark)');
  reduced?.addEventListener('change', transparency);
  dark?.addEventListener('change', scheme);
  document.addEventListener('scroll', scroll, true);
  document.addEventListener('toggle', toggle, true);
  document.addEventListener('visibilitychange', visibility);
  for (const event of glassMotionEvents) document.addEventListener(event, motion, true);
  view?.addEventListener('scroll', scroll, { passive: true });
  view?.addEventListener('resize', resize);
  return {
    get reducedTransparency() {
      return reduced?.matches === true;
    },
    disconnect() {
      reduced?.removeEventListener('change', transparency);
      dark?.removeEventListener('change', scheme);
      document.removeEventListener('scroll', scroll, true);
      document.removeEventListener('toggle', toggle, true);
      document.removeEventListener('visibilitychange', visibility);
      for (const event of glassMotionEvents) document.removeEventListener(event, motion, true);
      view?.removeEventListener('scroll', scroll);
      view?.removeEventListener('resize', resize);
    },
  };
};
