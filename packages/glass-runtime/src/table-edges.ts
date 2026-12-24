/** A table's CSSOM box can include its caption, which is outside the plate. */
export function getTableOuterRect(table: HTMLTableElement, rect: DOMRect): DOMRect {
  const caption = table.caption;
  if (!caption) return rect;
  const captionRect = caption.getBoundingClientRect();
  // The shared caption is positioned outside the grid. Only in-flow captions
  // that overlap the measured box need the first and last visible row bounds.
  if (
    captionRect.width <= 0 ||
    captionRect.height <= 0 ||
    captionRect.bottom <= rect.top ||
    captionRect.top >= rect.bottom
  ) {
    return rect;
  }

  let first: DOMRect | undefined;
  let last: DOMRect | undefined;
  for (let index = 0; index < table.rows.length && !first; index += 1) {
    const rowRect = table.rows[index]?.getBoundingClientRect();
    if (rowRect && rowRect.width > 0 && rowRect.height > 0) first = rowRect;
  }
  for (let index = table.rows.length - 1; index >= 0 && !last; index -= 1) {
    const rowRect = table.rows[index]?.getBoundingClientRect();
    if (rowRect && rowRect.width > 0 && rowRect.height > 0) last = rowRect;
  }
  if (!first || !last) return rect;

  let top = rect.top;
  let bottom = rect.bottom;
  if (captionRect.bottom <= first.top && captionRect.bottom > rect.top) top = first.top;
  if (captionRect.top >= last.bottom && captionRect.top < rect.bottom) bottom = last.bottom;
  if (top >= bottom || (top === rect.top && bottom === rect.bottom)) return rect;
  return new DOMRect(rect.left, top, rect.width, bottom - top);
}
