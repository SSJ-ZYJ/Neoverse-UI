import {
  type PageTransitionDirection,
  pageTransitionMorphAttribute,
  startViewTransition,
  stopViewTransition,
  type ViewTransitionOptions,
} from '@neoverse-ui/motion';
import { type RefObject, useCallback, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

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
    update: () => void,
    options?: SharedElementTransitionOptions,
  ): Promise<void>;
  cancel(): void;
}

/**
 * React lifecycle hook around `startViewTransition({ variant: 'morph' })` for
 * shared-element transitions with cancellation, focus restoration, and cleanup.
 */
export function useSharedElementTransition(
  target: RefObject<HTMLElement | null>,
): SharedElementTransitionController {
  const runningRef = useRef(false);

  const cancel = useCallback(() => {
    stopViewTransition();
    runningRef.current = false;
  }, []);

  useEffect(() => cancel, [cancel]);

  const transition = useCallback(
    async (morphKey: string, update: () => void, options: SharedElementTransitionOptions = {}) => {
      const host = target.current ?? undefined;
      if (runningRef.current) stopViewTransition();
      runningRef.current = true;
      const transitionOptions: ViewTransitionOptions = {
        variant: 'morph',
        morphKey,
        direction: options.direction ?? 'forward',
        ...(host ? { target: host } : {}),
        resizeTarget: options.resizeTarget === undefined ? null : options.resizeTarget,
      };
      try {
        await startViewTransition(() => {
          flushSync(update);
          if (options.focusSelector) {
            const root = host ?? (typeof document !== 'undefined' ? document : null);
            root?.querySelector<HTMLElement>(options.focusSelector)?.focus({ preventScroll: true });
          }
        }, transitionOptions);
      } finally {
        runningRef.current = false;
      }
    },
    [target],
  );

  return { transition, cancel };
}
