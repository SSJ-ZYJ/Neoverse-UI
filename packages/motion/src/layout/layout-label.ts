/** Inner viewports share the containing box's timing and lifetime, not its paint. */
const attribute = 'data-neoverse-size-motion-label';
export const layoutLabelSelector = `[${attribute}]`;
const clip = { minWidth: '0px', overflow: 'clip', textOverflow: 'clip' };
const compact: Keyframe = { ...clip, whiteSpace: 'nowrap' };

interface LayoutLabel {
  element: Element;
  frame: Keyframe;
}

function labelFrame(label: Element, resizingWidth: boolean): Keyframe | undefined {
  const mode = label.getAttribute(attribute);
  if (mode !== 'flow' && mode !== 'content') return compact;
  if (!resizingWidth) return;

  const css = label.ownerDocument.defaultView?.getComputedStyle(label);
  if (!css) return;
  // Reserve the destination width without squeezing nested controls that
  // are still shrinking. The scrollport already clips the extra space.
  if (mode === 'content') {
    const width = css.width;
    if (Number.parseFloat(width) > 0) return { minWidth: width };
    return;
  }

  // A grid track sizes the live copy independently of the shrinking viewport.
  // It uses content-box coordinates even for a padded border-box label.
  let inlineSize = Number.parseFloat(css.inlineSize);
  if (css.boxSizing === 'border-box') {
    inlineSize -=
      Number.parseFloat(css.paddingInlineStart) +
      Number.parseFloat(css.paddingInlineEnd) +
      Number.parseFloat(css.borderInlineStartWidth) +
      Number.parseFloat(css.borderInlineEndWidth);
  }
  if (inlineSize > 0) {
    return {
      ...clip,
      '--nv-flow-display': 'grid',
      gridTemplateColumns: `${inlineSize}px`,
      justifyContent: 'start',
    };
  }
}

/** Sample all text endpoints before any parent receives its first width frame. */
export function measureLayoutLabels(
  owner: Element,
  selector: string | false = layoutLabelSelector,
  resizingWidth = true,
  accepts?: (label: Element) => boolean,
): LayoutLabel[] {
  const labels: LayoutLabel[] = [];
  if (selector === false) return labels;
  for (const element of owner.querySelectorAll(selector)) {
    if (typeof element.animate !== 'function' || (accepts && !accepts(element))) continue;
    const frame = labelFrame(element, resizingWidth);
    if (frame) labels.push({ element, frame });
  }
  return labels;
}

export function clipLayoutLabels(
  labels: LayoutLabel[],
  timing: KeyframeAnimationOptions,
): Animation[] {
  return labels.map(({ element, frame }) => {
    const lock = element.animate([frame, frame], timing);
    // The owner may cancel or reverse before the label reaches its final frame.
    void lock.finished.catch(() => undefined);
    return lock;
  });
}
