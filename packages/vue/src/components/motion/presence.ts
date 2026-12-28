import {
  type PresenceOrigin,
  type PresenceVariant,
  presenceContentAttribute,
  presenceDataAttribute,
  presenceOriginAttribute,
  presenceStagger,
} from '@neoverse-ui/motion';
import { type CSSProperties, type VNode, vShow } from 'vue';

export interface PresenceAttrs {
  'data-neoverse-motion': PresenceVariant;
  'data-neoverse-motion-origin'?: PresenceOrigin;
  'data-neoverse-motion-content'?: '';
  onVnodeBeforeUnmount?: (vnode: VNode) => void;
  onVnodeBeforeUpdate?: (vnode: VNode) => void;
}

// Vue keeps a leaving v-if branch in the DOM after its component unmounts.
// The vnode hook works on both native elements and single-root components.
function retireBranch({ transition, el }: VNode): void {
  if (transition && el instanceof Element) el.setAttribute('inert', '');
}

// v-show reuses its element; restore interaction even when leave is reversed.
function updateBranch({ transition, dirs, el, props }: VNode): void {
  if (!transition || !dirs || !(el instanceof Element)) return;
  const show = dirs.find(({ dir }) => dir === vShow);
  if (show) el.toggleAttribute('inert', !show.value || props?.inert === '' || !!props?.inert);
}

/**
 * Bind the shared presence preset onto any element that enters or exits via
 * `<Transition name="nv">` (or any adapter speaking the same class contract).
 *
 * @example
 * ```vue
 * <Transition name="nv">
 *   <span v-if="open" v-bind="presence('pop', 'top')">…</span>
 * </Transition>
 * ```
 */
export function presence(
  variant: PresenceVariant,
  origin?: PresenceOrigin,
  options?: { contentReveal?: boolean },
): PresenceAttrs {
  const attrs: PresenceAttrs = {
    [presenceDataAttribute]: variant,
    onVnodeBeforeUnmount: retireBranch,
    onVnodeBeforeUpdate: updateBranch,
  };
  if (origin !== undefined) attrs[presenceOriginAttribute] = origin;
  if (options?.contentReveal) attrs[presenceContentAttribute] = '';
  return attrs;
}

export type StaggerStyle = CSSProperties;

/**
 * Style map for `<TransitionGroup>` children so siblings enter as a wave.
 * Bind with the child's index in the list; exits stay immediate.
 */
export function staggerStyle(
  index: number,
  options?: { step?: number; max?: number },
): StaggerStyle {
  return presenceStagger(index, options);
}
