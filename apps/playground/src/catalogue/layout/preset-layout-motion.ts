import { motionRoles, resolveMotionDuration, resolveMotionEasing } from '@neoverse-ui/motion';

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new RangeError('Missing matched layout frame.');
  return item;
}
function separated(a: Box, b: Box, nextA: Box, nextB: Box) {
  return (
    (a.x + a.width <= b.x + 0.5 && nextA.x + nextA.width <= nextB.x + 0.5) ||
    (b.x + b.width <= a.x + 0.5 && nextB.x + nextB.width <= nextA.x + 0.5) ||
    (a.y + a.height <= b.y + 0.5 && nextA.y + nextA.height <= nextB.y + 0.5) ||
    (b.y + b.height <= a.y + 0.5 && nextB.y + nextB.height <= nextA.y + 0.5)
  );
}

function clearLane(start: Box[], end: Box[]) {
  return start.every((a, i) =>
    start.every((b, j) => i >= j || separated(a, b, at(end, i), at(end, j))),
  );
}

const axes = ['x', 'y', 'width', 'height'] as const;

function travel(start: Box[], end: Box[]) {
  return Math.max(
    ...start.map((box, i) => Math.hypot(...axes.map((axis) => at(end, i)[axis] - box[axis]))),
  );
}

function blend(start: Box[], end: Box[], t: number): Box[] {
  return start.map(({ x, y, width, height }, i) => ({
    x: x + (at(end, i).x - x) * t,
    y: y + (at(end, i).y - y) * t,
    width: width + (at(end, i).width - width) * t,
    height: height + (at(end, i).height - height) * t,
  }));
}

function roundTurn(start: Box[], corner: Box[], end: Box[]) {
  const incoming = travel(start, corner);
  const outgoing = travel(corner, end);
  // A quadratic tangent to both legs rolls into the turn without a stop.
  // Reduce its radius if the sampled chords would cut across another card.
  const radius = Math.min(incoming, outgoing) / 3;
  for (const ratio of [1, 0.6, 0.36, 0.216]) {
    const entry = blend(corner, start, (radius * ratio) / incoming);
    const exit = blend(corner, end, (radius * ratio) / outgoing);
    const curve = Array.from({ length: 9 }, (_, index) => {
      const t = index / 8;
      return blend(blend(entry, corner, t), blend(corner, exit, t), t);
    });
    const candidate = [start, ...curve, end];
    if (candidate.every((frame, i) => i === 0 || clearLane(at(candidate, i - 1), frame)))
      return candidate;
  }
  return [start, corner, end];
}

function route(start: Box[], end: Box[]): Box[][] {
  if (clearLane(start, end)) return [start, end];
  // Check each complete leg, not just its endpoints: one axis must separate
  // every pair throughout interpolation. Going down before widening (or
  // narrowing before moving up) keeps row/column changes from crossing cards.
  const horizontal = start.map((box, i) => ({ ...box, x: at(end, i).x, width: at(end, i).width }));
  const vertical = start.map((box, i) => ({ ...box, y: at(end, i).y, height: at(end, i).height }));
  for (const middle of [vertical, horizontal]) {
    if (clearLane(start, middle) && clearLane(middle, end)) return roundTurn(start, middle, end);
  }
  return [];
}

function measure(stage: HTMLElement) {
  const origin = stage.getBoundingClientRect();
  const items = Array.from(stage.children) as HTMLElement[];
  const scaleX = origin.width / (stage.offsetWidth || origin.width) || 1;
  const scaleY = origin.height / (stage.offsetHeight || origin.height) || 1;
  const boxes = items.map((item) => {
    const rect = item.getBoundingClientRect();
    return {
      x: (rect.left - origin.left) / scaleX,
      y: (rect.top - origin.top) / scaleY,
      width: rect.width / scaleX,
      height: rect.height / scaleY,
    };
  });
  return { items, boxes, height: stage.offsetHeight, width: stage.offsetWidth };
}

export function attachPresetLayoutMotion(root: HTMLElement, stageSelector: string) {
  const view = root.ownerDocument.defaultView;
  const reduced = view?.matchMedia('(prefers-reduced-motion: reduce)');
  let snapshot: ReturnType<typeof measure> | undefined;
  let active: Animation[] = [];

  function cancel() {
    const previous = active;
    active = [];
    for (const animation of previous) animation.cancel();
  }

  function reset() {
    snapshot = undefined;
    cancel();
  }

  view?.addEventListener('resize', reset);
  reduced?.addEventListener('change', reset);

  return {
    capture() {
      const stage = root.querySelector<HTMLElement>(stageSelector);
      snapshot = stage && !reduced?.matches ? measure(stage) : undefined;
      cancel();
    },
    reconcile() {
      const before = snapshot;
      snapshot = undefined;
      if (!before || reduced?.matches) return;
      const stage = root.querySelector<HTMLElement>(stageSelector);
      if (!stage?.animate) return;
      const after = measure(stage);
      if (
        before.width !== after.width ||
        before.items.length !== after.items.length ||
        before.items.some((item, i) => after.items[i] !== item)
      )
        return;
      if (
        before.boxes.every((box, i) =>
          Object.keys(box).every(
            (axis) => Math.abs(box[axis as keyof Box] - at(after.boxes, i)[axis as keyof Box]) <= 1,
          ),
        )
      )
        return;

      const path = route(before.boxes, after.boxes);
      if (!path.length) return;
      const duration = resolveMotionDuration(motionRoles.spatial.duration, stage);
      if (duration <= 1) return;
      const easing = resolveMotionEasing('--neoverse-motion-easing-symmetric', stage);
      // Apply one easing to the whole run. Distance-based offsets keep a
      // short turn from using as much time as a long straight segment.
      let length = 0;
      const distances = path.map((frame, i) => {
        if (i) length += travel(at(path, i - 1), frame);
        return length;
      });
      if (!length) return;
      const offsets = distances.map((distance) => distance / length);
      const timing = { duration, easing, fill: 'both' } as const;
      // Animate the live items, not snapshots or scaled copies. The stage
      // reserves their occupied height without clipping their original shadows.
      const animations = [
        stage.animate(
          path.map((boxes, index) => ({
            offset: at(offsets, index),
            position: 'relative',
            height: `${index === 0 ? before.height : index === path.length - 1 ? after.height : Math.max(...boxes.map((box) => box.y + box.height))}px`,
          })),
          timing,
        ),
        ...after.items.map((item, i) =>
          item.animate(
            path.map((boxes, index) => {
              const box = at(boxes, i);
              return {
                position: 'absolute',
                gridColumn: 'auto',
                gridRow: 'auto',
                boxSizing: 'border-box',
                left: `${box.x}px`,
                top: `${box.y}px`,
                width: `${box.width}px`,
                height: `${box.height}px`,
                offset: at(offsets, index),
              };
            }),
            timing,
          ),
        ),
      ];
      active = animations;
      void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
        if (active === animations) cancel();
      });
    },
    dispose() {
      reset();
      view?.removeEventListener('resize', reset);
      reduced?.removeEventListener('change', reset);
    },
  };
}
