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
};

export const observeGlassViewport = (
  document: Document,
  view: Window | undefined,
  listeners: ViewportListeners,
): (() => void) => {
  const { scroll, toggle, visibility, motion, resize } = listeners;
  document.addEventListener('scroll', scroll, true);
  document.addEventListener('toggle', toggle, true);
  document.addEventListener('visibilitychange', visibility);
  for (const event of glassMotionEvents) document.addEventListener(event, motion, true);
  view?.addEventListener('scroll', scroll, { passive: true });
  view?.addEventListener('resize', resize);
  return () => {
    document.removeEventListener('scroll', scroll, true);
    document.removeEventListener('toggle', toggle, true);
    document.removeEventListener('visibilitychange', visibility);
    for (const event of glassMotionEvents) document.removeEventListener(event, motion, true);
    view?.removeEventListener('scroll', scroll);
    view?.removeEventListener('resize', resize);
  };
};
