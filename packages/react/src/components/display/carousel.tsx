// biome-ignore-all lint/a11y/noNoninteractiveTabindex: Scroll-snap carousel viewport is keyboard focusable for arrow navigation.
// biome-ignore-all lint/a11y/noStaticElementInteractions: Scroll-snap carousel viewport handles arrow, Home, and End navigation.
import { markPointerModality } from '@neoverse-ui/overlay-runtime';
import {
  type CarouselOrientation,
  type ControlRadius,
  clampCarouselIndex,
  getSurfaceClass,
  normalizeSlidesPerView,
  resolveCarouselPageCount,
  type SurfacePreset,
  stepCarouselIndex,
} from '@neoverse-ui/tokens';
import {
  type ComponentPropsWithRef,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type UIEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';

export type { CarouselOrientation };

export interface CarouselItem {
  id: string;
  label?: string;
  caption?: string;
  src?: string;
  alt?: string;
}

export interface CarouselSlideRenderState {
  index: number;
  active: boolean;
}

export interface UiCarouselProps
  extends Omit<ComponentPropsWithRef<'section'>, 'children' | 'defaultValue'> {
  radius?: ControlRadius;
  items: readonly CarouselItem[];
  value?: number | undefined;
  defaultValue?: number;
  loop?: boolean;
  orientation?: CarouselOrientation;
  slidesPerView?: number;
  autoplay?: boolean;
  interval?: number;
  showControls?: boolean;
  showIndicators?: boolean;
  surface?: SurfacePreset;
  ariaLabel: string;
  previousLabel?: string;
  nextLabel?: string;
  slideLabel?: string;
  onValueChange?: (index: number) => void;
  renderSlide?: (item: CarouselItem, state: CarouselSlideRenderState) => ReactNode;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function slideOffset(
  viewport: HTMLDivElement,
  index: number,
  orientation: CarouselOrientation,
): number {
  const first = viewport.firstElementChild as HTMLElement | null;
  const slide = viewport.children.item(index) as HTMLElement | null;
  if (!first || !slide) return 0;
  // The first slide is the scroll origin, including in multi-slide RTL layouts.
  const axis = orientation === 'vertical' ? 'offsetTop' : 'offsetLeft';
  return slide[axis] - first[axis];
}

function markPointerFocus(event: PointerEvent<HTMLElement>): void {
  event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
  markPointerModality(event.currentTarget.ownerDocument);
}

function clearPointerFocus(event: FocusEvent<HTMLElement>): void {
  delete event.currentTarget.dataset.neoverseFocusOrigin;
}

export function UiCarousel({
  radius,
  items,
  value,
  defaultValue = 0,
  loop = false,
  orientation = 'horizontal',
  slidesPerView = 1,
  autoplay = false,
  interval = 5000,
  showControls = true,
  showIndicators = true,
  surface = 'auto',
  ariaLabel,
  previousLabel = 'Previous slide',
  nextLabel = 'Next slide',
  slideLabel = 'Slide',
  onValueChange,
  renderSlide,
  className,
  ...rest
}: UiCarouselProps) {
  const perView = normalizeSlidesPerView(slidesPerView);
  const pageCount = resolveCarouselPageCount(items.length, perView);
  const [internalIndex, setInternalIndex] = useState(() =>
    clampCarouselIndex(defaultValue, items.length, loop, perView),
  );
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const mountedRef = useRef(false);
  const targetOffsetRef = useRef<number | undefined>(undefined);
  const scrolledIndexRef = useRef<number | undefined>(undefined);

  const activeIndex = clampCarouselIndex(value ?? internalIndex, items.length, loop, perView);
  const canGoPrevious = pageCount > 1 && (loop || activeIndex > 0);
  const canGoNext = pageCount > 1 && (loop || activeIndex < pageCount - 1);
  const frameSurfaceClass = surface === 'none' ? '' : getSurfaceClass(surface, 'panel');
  const pageItems = items.slice(0, pageCount);

  const commitIndex = useCallback(
    (nextRaw: number): void => {
      if (pageCount <= 0) return;
      const next = clampCarouselIndex(nextRaw, items.length, loop, perView);
      if (value === undefined) setInternalIndex(next);
      if (next !== activeIndex) onValueChange?.(next);
    },
    [pageCount, items.length, loop, perView, value, activeIndex, onValueChange],
  );

  const step = useCallback(
    (delta: number): void => {
      if (pageCount <= 1) return;
      commitIndex(stepCarouselIndex(activeIndex, delta, items.length, loop, perView));
    },
    [pageCount, activeIndex, items.length, loop, perView, commitIndex],
  );

  useEffect(() => {
    const initial = !mountedRef.current;
    mountedRef.current = true;
    const scrolledIndex = scrolledIndexRef.current;
    scrolledIndexRef.current = undefined;
    if ((initial && activeIndex === 0) || activeIndex === scrolledIndex) return;
    const viewport = viewportRef.current;
    if (!viewport || typeof viewport.scrollTo !== 'function') return;
    const align = () => {
      const offset = slideOffset(viewport, activeIndex, orientation);
      if (offset === targetOffsetRef.current) return;
      targetOffsetRef.current = offset;
      const behavior = initial || prefersReducedMotion() ? 'instant' : 'smooth';
      if (orientation === 'vertical') {
        viewport.scrollTo({ top: offset, behavior });
      } else {
        viewport.scrollTo({ left: offset, behavior });
      }
    };
    align();

    // Native smooth scrolling keeps its original pixel target across a reflow.
    // Once settled or interrupted by direct input, leave snapping to the browser.
    if (typeof ResizeObserver === 'undefined') return;
    const resize = new ResizeObserver(() => {
      if (targetOffsetRef.current !== undefined) align();
    });
    resize.observe(viewport);
    return () => resize.disconnect();
  }, [activeIndex, orientation]);

  useEffect(() => {
    if (
      !autoplay ||
      pageCount <= 1 ||
      hovered ||
      focused ||
      prefersReducedMotion() ||
      typeof document === 'undefined'
    ) {
      return;
    }
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      if (timer === undefined) return;
      clearInterval(timer);
      timer = undefined;
    };
    const sync = () => {
      if (document.hidden) {
        stop();
        return;
      }
      if (timer !== undefined) return;
      timer = setInterval(
        () => {
          if (activeIndex >= pageCount - 1 && !loop) {
            commitIndex(0);
          } else {
            step(1);
          }
        },
        Math.max(1000, interval),
      );
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [autoplay, pageCount, hovered, focused, interval, activeIndex, loop, commitIndex, step]);

  const onViewportScroll = (event: UIEvent<HTMLDivElement>): void => {
    const viewport = event.currentTarget;
    const last = pageCount - 1;
    if (last <= 0) return;
    const position = orientation === 'vertical' ? viewport.scrollTop : viewport.scrollLeft;
    // A long smooth scroll crosses other pages. Only direct input can take it over.
    const target = targetOffsetRef.current;
    if (target !== undefined) {
      if (Math.abs(position - target) <= 1) targetOffsetRef.current = undefined;
      return;
    }
    const stride = slideOffset(viewport, last, orientation) / last;
    if (!stride) return;
    const index = Math.max(0, Math.min(last, Math.round(position / stride)));
    if (index === activeIndex) return;
    scrolledIndexRef.current = index;
    commitIndex(index);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const rtl =
      typeof window !== 'undefined' &&
      viewportRef.current !== null &&
      window.getComputedStyle(viewportRef.current).direction === 'rtl';

    if (orientation === 'horizontal' && event.key === 'ArrowRight') {
      event.preventDefault();
      step(rtl ? -1 : 1);
    } else if (orientation === 'horizontal' && event.key === 'ArrowLeft') {
      event.preventDefault();
      step(rtl ? 1 : -1);
    } else if (orientation === 'vertical' && event.key === 'ArrowDown') {
      event.preventDefault();
      step(1);
    } else if (orientation === 'vertical' && event.key === 'ArrowUp') {
      event.preventDefault();
      step(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      commitIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      commitIndex(pageCount - 1);
    }
  };

  const viewportStyle = {
    '--ui-carousel-slides-per-view': String(perView),
  } as CSSProperties;

  return (
    <section
      {...rest}
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      data-orientation={orientation}
      className={mergeClassNames('ui-carousel', className)}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <div
        className={mergeClassNames('ui-carousel__frame', frameSurfaceClass)}
        data-ui-radius={radius}
      >
        <div
          ref={viewportRef}
          className="ui-carousel__viewport"
          tabIndex={0}
          style={viewportStyle}
          onScroll={onViewportScroll}
          onWheel={() => {
            targetOffsetRef.current = undefined;
          }}
          onKeyDown={onKeyDown}
          onPointerDown={(event) => {
            targetOffsetRef.current = undefined;
            markPointerFocus(event);
          }}
          onBlur={clearPointerFocus}
        >
          {items.map((item, index) => (
            // biome-ignore lint/a11y/useSemanticElements: WAI-ARIA Carousel slides use role="group" with aria-roledescription="slide", not form <fieldset>.
            <div
              key={item.id}
              className="ui-carousel__slide"
              role="group"
              aria-roledescription="slide"
              aria-label={item.label ?? `${slideLabel} ${index + 1} of ${items.length}`}
              data-active={index === activeIndex ? 'true' : undefined}
            >
              {renderSlide ? (
                renderSlide(item, { index, active: index === activeIndex })
              ) : (
                <figure className="ui-carousel__figure">
                  {item.src ? (
                    <img
                      className="ui-carousel__image"
                      src={item.src}
                      alt={item.alt ?? item.label ?? ''}
                    />
                  ) : null}
                  {item.caption || item.label ? (
                    <figcaption className="ui-carousel__caption">
                      {item.caption ?? item.label}
                    </figcaption>
                  ) : null}
                </figure>
              )}
            </div>
          ))}
        </div>
      </div>

      {(showControls || showIndicators) && pageCount > 1 ? (
        <div className="ui-carousel__footer">
          {showIndicators ? (
            <nav className="ui-carousel__indicators" aria-label={ariaLabel}>
              {pageItems.map((item, pageIndex) => (
                <button
                  key={item.id}
                  type="button"
                  className="ui-carousel__dot"
                  aria-label={`${slideLabel} ${pageIndex + 1}`}
                  aria-current={pageIndex === activeIndex ? 'true' : undefined}
                  onPointerDown={markPointerFocus}
                  onBlur={clearPointerFocus}
                  onClick={() => commitIndex(pageIndex)}
                />
              ))}
            </nav>
          ) : null}

          {showControls ? (
            <div className="ui-carousel__controls">
              <button
                type="button"
                className="ui-carousel__control"
                aria-label={previousLabel}
                disabled={!canGoPrevious}
                onPointerDown={markPointerFocus}
                onBlur={clearPointerFocus}
                onClick={() => step(-1)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M10 3.5L5.5 8 10 12.5" />
                </svg>
              </button>
              <button
                type="button"
                className="ui-carousel__control"
                aria-label={nextLabel}
                disabled={!canGoNext}
                onPointerDown={markPointerFocus}
                onBlur={clearPointerFocus}
                onClick={() => step(1)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M6 3.5L10.5 8 6 12.5" />
                </svg>
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
