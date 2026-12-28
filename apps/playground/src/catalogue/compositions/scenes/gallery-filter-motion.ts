import {
  motionRoles,
  prefersReducedMotion,
  resolveMotionDuration,
  resolveMotionEasing,
} from '@neoverse-ui/motion';
import { onBeforeUnmount, onMounted, type Ref, watch } from 'vue';

interface CardBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Move retained gallery slots in layout space without transforming the Glass cards */
export function bindGalleryFilterMotion(
  tag: Readonly<Ref<string>>,
  grid: Readonly<Ref<HTMLElement | null>>,
) {
  const boxes = new Map<HTMLElement, CardBox>();
  const moves = new Set<Animation>();

  function stopMoves() {
    for (const move of moves) move.cancel();
    moves.clear();
  }

  // Capture before releasing the previous run so a reversal starts at the
  // current frame. Local offsets exclude scrolling and outer page motion.
  watch(tag, () => {
    if (grid.value && !prefersReducedMotion()) {
      for (const card of grid.value.children) {
        if (!(card instanceof HTMLElement) || card.inert) continue;
        boxes.set(card, {
          left: card.offsetLeft,
          top: card.offsetTop,
          width: card.offsetWidth,
          height: card.offsetHeight,
        });
      }
    }
    stopMoves();
  });

  function stageEntry(element: Element) {
    // Keep the initial stagger. On replacement first let the old foreground leave.
    if (!grid.value || !(element instanceof HTMLElement)) return;
    const delay = element.style.getPropertyValue('--neoverse-motion-enter-delay') || '0ms';
    element.style.setProperty(
      '--neoverse-motion-enter-delay',
      `calc(var(--neoverse-motion-exit-duration) + ${delay})`,
    );
  }

  function pinExit(element: Element) {
    if (!(element instanceof HTMLElement)) return;
    const box = boxes.get(element);
    if (!box) {
      element.hidden = true;
      return;
    }
    boxes.delete(element);
    Object.assign(element.style, {
      position: 'absolute',
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
    });
  }

  watch(
    tag,
    () => {
      const owner = grid.value;
      if (!owner || !boxes.size) return;
      const duration = resolveMotionDuration(motionRoles.spatial.duration, owner);
      const easing = resolveMotionEasing(motionRoles.spatial.easing, owner);
      const delay = owner.querySelector(':scope > [inert]')
        ? resolveMotionDuration('--neoverse-motion-exit-duration', owner)
        : 0;
      const offsets = Array.from(boxes, ([card, box]) => ({
        card,
        left: box.left - card.offsetLeft,
        top: box.top - card.offsetTop,
      }));
      boxes.clear();
      for (const { card, left, top } of offsets) {
        if ((!left && !top) || !card.animate || duration <= 1) continue;
        const move = card.animate(
          [
            { left: `${left}px`, top: `${top}px` },
            { left: '0px', top: '0px' },
          ],
          { duration, easing, delay, fill: 'backwards' },
        );
        moves.add(move);
        move.onfinish = () => moves.delete(move);
      }
    },
    { flush: 'post' },
  );

  onMounted(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    window.addEventListener('resize', stopMoves);
    reduced.addEventListener('change', stopMoves);
    onBeforeUnmount(() => {
      window.removeEventListener('resize', stopMoves);
      reduced.removeEventListener('change', stopMoves);
      stopMoves();
    });
  });

  return { stageEntry, pinExit };
}
