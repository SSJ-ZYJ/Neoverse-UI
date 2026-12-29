import { bindElementScrollbars } from '@neoverse-ui/overlay-runtime';
import type { ObjectDirective, VNode } from 'vue';

type Orientation = NonNullable<Parameters<typeof bindElementScrollbars>[1]>;
const bindings = new WeakMap<HTMLElement, () => void>();

function release(element: HTMLElement) {
  bindings.get(element)?.();
  bindings.delete(element);
}

/** Only opt in standalone ports; UI components own their internal viewports. */
export const vRails: ObjectDirective<HTMLElement, unknown, string, Orientation> = {
  mounted(element, { arg }) {
    bindings.set(element, bindElementScrollbars(element, arg));
  },
  beforeUnmount: release,
};

/** Render-function specimens can be composed outside a Vue render context. */
function railProps(orientation: Orientation) {
  return {
    onVnodeMounted({ el }: VNode) {
      if (el instanceof HTMLElement) bindings.set(el, bindElementScrollbars(el, orientation));
    },
    onVnodeBeforeUnmount({ el }: VNode) {
      if (el instanceof HTMLElement) release(el);
    },
  };
}

export const horizontalRails = railProps('horizontal');
export const bothRails = railProps('both');
