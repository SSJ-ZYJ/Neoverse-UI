import {
  type PageTransitionDirection,
  pageTransitionMorphAttribute,
  startViewTransition,
  stopViewTransition,
  type ViewTransitionOptions,
} from '@neoverse-ui/motion';
import { nextTick, onBeforeUnmount, type Ref } from 'vue';

export interface SharedElementAttrs {
  readonly [pageTransitionMorphAttribute]: string;
}

export function sharedElementAttrs(key: string): SharedElementAttrs {
  return { [pageTransitionMorphAttribute]: key };
}

export interface SharedElementTransitionOptions {
  readonly direction?: PageTransitionDirection;
  readonly resizeTarget?: HTMLElement | null;
  readonly focusSelector?: string;
}

export interface SharedElementTransitionController {
  transition(
    morphKey: string,
    update: () => void | Promise<void>,
    options?: SharedElementTransitionOptions,
  ): Promise<void>;
  cancel(): void;
}

/**
 * Vue lifecycle wrapper around `startViewTransition({ variant: 'morph' })` for
 * shared-element handoffs with cancellation, focus restoration, and cleanup.
 */
export function useSharedElementTransition(
  target: Ref<HTMLElement | null | undefined>,
): SharedElementTransitionController {
  let running = false;

  const cancel = () => {
    stopViewTransition();
    running = false;
  };

  onBeforeUnmount(cancel);

  return {
    async transition(morphKey, update, options = {}) {
      const host = target.value ?? undefined;
      if (running) stopViewTransition();
      running = true;
      const transitionOptions: ViewTransitionOptions = {
        variant: 'morph',
        morphKey,
        direction: options.direction ?? 'forward',
        ...(host ? { target: host } : {}),
        resizeTarget: options.resizeTarget === undefined ? null : options.resizeTarget,
      };
      try {
        await startViewTransition(async () => {
          await update();
          await nextTick();
          if (options.focusSelector) {
            const root = host ?? (typeof document !== 'undefined' ? document : null);
            root?.querySelector<HTMLElement>(options.focusSelector)?.focus({ preventScroll: true });
          }
        }, transitionOptions);
      } finally {
        running = false;
      }
    },
    cancel,
  };
}
