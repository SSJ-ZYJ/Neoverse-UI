export type CarouselOrientation = 'horizontal' | 'vertical';

export const carouselCssVariables = {
  radius: '--neoverse-carousel-radius',
  blockSize: '--neoverse-carousel-block-size',
  gap: '--neoverse-carousel-gap',
  controlOffset: '--neoverse-carousel-control-offset',
  controlSize: '--neoverse-carousel-control-size',
  indicatorSize: '--neoverse-carousel-indicator-size',
  indicatorActiveWidth: '--neoverse-carousel-indicator-active-width',
  indicatorGap: '--neoverse-carousel-indicator-gap',
  indicatorColor: '--neoverse-carousel-indicator-color',
  indicatorActiveColor: '--neoverse-carousel-indicator-active-color',
  captionPaddingBlock: '--neoverse-carousel-caption-padding-block',
  captionPaddingInline: '--neoverse-carousel-caption-padding-inline',
} as const;

export type CarouselToken = keyof typeof carouselCssVariables;

export function normalizeSlidesPerView(slidesPerView = 1): number {
  if (!Number.isFinite(slidesPerView)) return 1;
  return Math.max(1, Math.min(6, Math.floor(slidesPerView)));
}

export function resolveCarouselPageCount(count: number, slidesPerView = 1): number {
  if (!Number.isFinite(count) || count <= 0) return 0;
  const total = Math.floor(count);
  const perView = normalizeSlidesPerView(slidesPerView);
  return Math.max(1, total - perView + 1);
}

export function clampCarouselIndex(
  index: number,
  count: number,
  loop = false,
  slidesPerView = 1,
): number {
  const pages = resolveCarouselPageCount(count, slidesPerView);
  if (pages <= 0) return 0;
  const normalized = Number.isFinite(index) ? Math.trunc(index) : 0;
  if (loop) {
    return ((normalized % pages) + pages) % pages;
  }
  return Math.min(pages - 1, Math.max(0, normalized));
}

export function stepCarouselIndex(
  current: number,
  delta: number,
  count: number,
  loop = false,
  slidesPerView = 1,
): number {
  const base = clampCarouselIndex(current, count, false, slidesPerView);
  return clampCarouselIndex(base + delta, count, loop, slidesPerView);
}
