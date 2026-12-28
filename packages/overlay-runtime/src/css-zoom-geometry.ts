/** Normalize legacy Chromium element rectangles to viewport pixels before mounting controls */
export function installCssZoomGeometry(
  view: (Window & typeof globalThis) | undefined = globalThis.window,
): void {
  if (!view?.document.documentElement) return;
  const prototype = view.Element.prototype;
  const { getBoundingClientRect, getClientRects } = prototype;
  // A second copy of the runtime sees the corrected measurements too. No global flag
  // or UA sniffing, and no prototype changes in engines with standard coordinates.
  const probe = view.document.createElement('div');
  probe.style.cssText =
    'all:initial!important;position:fixed!important;width:16px!important;height:1px!important;visibility:hidden!important;pointer-events:none!important;zoom:1!important';
  view.document.documentElement.append(probe);
  try {
    const width = probe.getBoundingClientRect().width;
    probe.style.setProperty('zoom', '2', 'important');
    if (
      !width ||
      view.getComputedStyle(probe).zoom !== '2' ||
      Math.abs(probe.getBoundingClientRect().width - width) >= 0.01
    ) {
      return;
    }
  } finally {
    probe.remove();
  }

  const cumulativeZoom = (element: Element): number => {
    let zoom = 1;
    let node: Element | null = element;
    while (node) {
      const factor = Number.parseFloat(view.getComputedStyle(node).zoom);
      if (factor > 0) zoom *= factor;
      const parent: Element | null = node.assignedSlot ?? node.parentElement;
      const root: Node | null = parent ? null : node.getRootNode();
      node = parent ?? (root instanceof view.ShadowRoot ? root.host : null);
    }
    return zoom;
  };

  const scale = (rect: DOMRect, zoom: number) =>
    new view.DOMRect(rect.x * zoom, rect.y * zoom, rect.width * zoom, rect.height * zoom);

  prototype.getBoundingClientRect = function () {
    const rect = getBoundingClientRect.call(this);
    const zoom = cumulativeZoom(this);
    return zoom === 1 ? rect : scale(rect, zoom);
  };
  prototype.getClientRects = function () {
    const native = getClientRects.call(this);
    if (!native.length) return native;
    const zoom = cumulativeZoom(this);
    if (zoom === 1) return native;
    const rects = Array.from(native, (rect) => scale(rect, zoom));
    const result = Object.create(view.DOMRectList.prototype) as DOMRectList;
    Object.defineProperties(result, {
      length: { value: rects.length },
      item: { value: (index: number) => rects[index >>> 0] ?? null },
      [Symbol.iterator]: { value: () => rects[Symbol.iterator]() },
    });
    for (const [index, rect] of rects.entries()) {
      Object.defineProperty(result, index, { value: rect, enumerable: true });
    }
    return result;
  };
}
