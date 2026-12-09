// biome-ignore-all lint/a11y/noNoninteractiveTabindex: Scroll-snap carousel viewport is keyboard focusable for arrow navigation.
// biome-ignore-all lint/a11y/noStaticElementInteractions: Scroll-snap carousel viewport handles arrow, Home, and End navigation.
import { markPointerModality } from '@neoverse-ui/overlay-runtime';
import {
  type CarouselOrientation,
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

function markPointerFocus(event: PointerEvent<HTMLElement>): void {
  event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
  markPointerModality(event.currentTarget.ownerDocument);
}

function clearPointerFocus(event: FocusEvent<HTMLElement>): void {
  delete event.currentTarget.dataset.neoverseFocusOrigin;
}

export function UiCarousel({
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
  const programmaticRef = useRef(false);
  const mountedRef = useRef(false);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const activeIndex = clampCarouselIndex(value ?? internalIndex, items.length, loop, perView);
  const canGoPrevious = pageCount > 1 && (loop || activeIndex > 0);
  const canGoNext = pageCount > 1 && (loop || activeIndex < pageCount - 1);
  const frameSurfaceClass = surface === 'none' ? '' : getSurfaceClass(surface, 'panel');
  const pageItems = items.slice(0, pageCount);

  const scrollToSlide = useCallback(
    (index: number, instant = false): void => {
      const viewport = viewportRef.current;
      if (!viewport || typeof viewport.scrollTo !== 'function') return;
      const slide = viewport.children.item(index) as HTMLElement | null;
      if (!slide) return;
      programmaticRef.current = true;
      const behavior: ScrollBehavior = instant || prefersReducedMotion() ? 'auto' : 'smooth';
      if (orientation === 'vertical') {
        viewport.scrollTo({ top: slide.offsetTop, behavior });
      } else {
        viewport.scrollTo({ left: slide.offsetLeft, behavior });
      }
      if (scrollTimerRef.current !== undefined) clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = setTimeout(() => {
        programmaticRef.current = false;
      }, 180);
    },
    [orientation],
  );

  const commitIndex = useCallback(
    (nextRaw: number, scroll = true): void => {
      if (pageCount <= 0) return;
      const next = clampCarouselIndex(nextRaw, items.length, loop, perView);
      if (value === undefined) setInternalIndex(next);
      if (next !== activeIndex) onValueChange?.(next);
      if (scroll) scrollToSlide(next);
    },
    [pageCount, items.length, loop, perView, value, activeIndex, onValueChange, scrollToSlide],
  );

  const step = useCallback(
    (delta: number): void => {
      if (pageCount <= 1) return;
      commitIndex(stepCarouselIndex(activeIndex, delta, items.length, loop, perView));
    },
    [pageCount, activeIndex, items.length, loop, perView, commitIndex],
  );

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      if (activeIndex > 0) scrollToSlide(activeIndex, true);
      return;
    }
    if (value !== undefined) scrollToSlide(activeIndex);
  }, [value, activeIndex, scrollToSlide]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== undefined) clearTimeout(scrollTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (
      !autoplay ||
      pageCount <= 1 ||
      hovered ||
      focused ||
      prefersReducedMotion() ||
      (typeof document !== 'undefined' && document.hidden)
    ) {
      return;
    }
    const timer = setInterval(
      () => {
        if (activeIndex >= pageCount - 1 && !loop) {
          commitIndex(0);
        } else {
          step(1);
        }
      },
      Math.max(1000, interval),
    );
    return () => clearInterval(timer);
  }, [autoplay, pageCount, hovered, focused, interval, activeIndex, loop, commitIndex, step]);

  const onViewportScroll = (): void => {
    if (programmaticRef.current) return;
    const viewport = viewportRef.current;
    if (!viewport || pageCount <= 1) return;
    const position = orientation === 'vertical' ? viewport.scrollTop : viewport.scrollLeft;
    let closest = 0;
    let minDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < pageCount; index += 1) {
      const slide = viewport.children.item(index) as HTMLElement | null;
      if (!slide) continue;
      const offset = orientation === 'vertical' ? slide.offsetTop : slide.offsetLeft;
      const distance = Math.abs(offset - position);
      if (distance < minDistance) {
        minDistance = distance;
        closest = index;
      }
    }
    if (closest !== activeIndex) commitIndex(closest, false);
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
      <div className={mergeClassNames('ui-carousel__frame', frameSurfaceClass)}>
        <div
          ref={viewportRef}
          className="ui-carousel__viewport"
          tabIndex={0}
          style={viewportStyle}
          onScroll={onViewportScroll}
          onKeyDown={onKeyDown}
          onPointerDown={markPointerFocus}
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
