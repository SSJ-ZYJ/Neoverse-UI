import {
  attachScopedLayoutReflow,
  type ScopedLayoutReflow,
  type ScopedLayoutReflowOptions,
} from '@neoverse-ui/motion';
import { nextTick, onBeforeUnmount, onMounted, type Ref, watch } from 'vue';

export interface ScopedLayoutReflowController {
  capture(): void;
  reconcile(): readonly Animation[];
  run(mutate: () => void | Promise<void>): Promise<readonly Animation[]>;
  dispose(): void;
}

/**
 * Vue lifecycle wrapper around `attachScopedLayoutReflow`.
 * Call `run(() => { ... })` to capture visible coordinates, commit reactive
 * updates, and glide surviving opt-in children into their new layout slots.
 */
export function useScopedLayoutReflow(
  owner: Ref<HTMLElement | null | undefined>,
  options: ScopedLayoutReflowOptions = {},
): ScopedLayoutReflowController {
  let instance: ScopedLayoutReflow | undefined;

  const dispose = () => {
    instance?.dispose();
    instance = undefined;
  };

  const attach = () => {
    dispose();
    if (owner.value) {
      instance = attachScopedLayoutReflow(owner.value, options);
    }
  };

  onMounted(attach);
  watch(owner, attach);
  onBeforeUnmount(dispose);

  return {
    capture: () => instance?.capture(),
    reconcile: () => instance?.reconcile() ?? [],
    async run(mutate: () => void | Promise<void>) {
      instance?.capture();
      await mutate();
      await nextTick();
      return instance?.reconcile() ?? [];
    },
    dispose,
  };
}
