// The adapter and the page can contain separate Motion bundles. Keep ownership
// on the painted node without mutating its attributes or notifying observers.
const marker = Symbol.for('@neoverse-ui/motion/selection-paint');
type PaintNode = Element & { [marker]?: true };

export const selectionPaint = {
  add(element: PaintNode) {
    element[marker] = true;
  },
  delete(element: PaintNode) {
    delete element[marker];
  },
  has(element: PaintNode) {
    return element[marker] === true;
  },
};

/** Observe the same material boundaries that own selection paint in CSS */
export const selectionMaterialAttribute = 'data-neoverse-material';

/** Mirror only boundaries below the track; the plate already inherits everything above it */
export function trackSelectionMaterial(track: HTMLElement, plate: HTMLElement) {
  let selected: Element | null = null;

  function sync() {
    let material: string | null = null;
    for (let node = selected; node && node !== track; node = node.parentElement) {
      const value = node.getAttribute(selectionMaterialAttribute);
      if (value === 'glass' || value === 'solid' || value === 'frosted') {
        material = value;
        break;
      }
    }
    if (plate.getAttribute(selectionMaterialAttribute) === material) return;
    if (material === null) plate.removeAttribute(selectionMaterialAttribute);
    else plate.setAttribute(selectionMaterialAttribute, material);
  }

  return {
    select(item: Element | null) {
      if (selected === item) return;
      selected = item;
      sync();
    },
    // A material switch alone needs neither geometry reads nor a new animation frame.
    layoutChanged(records: MutationRecord[]) {
      let layout = false;
      let paint = false;
      for (const { attributeName, type, target } of records) {
        const scope = attributeName === selectionMaterialAttribute;
        if (!scope) layout = true;
        if ((scope || type === 'childList') && selected && target.contains(selected)) paint = true;
      }
      if (paint) sync();
      return layout;
    },
  };
}
