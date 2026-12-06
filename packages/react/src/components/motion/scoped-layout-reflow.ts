import {
  attachScopedLayoutReflow,
  type ScopedLayoutReflow,
  type ScopedLayoutReflowOptions,
} from '@neoverse-ui/motion';
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

export interface UiScopedLayoutReflowController {
  capture(): void;
  reconcile(): readonly Animation[];
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * React lifecycle hook around `attachScopedLayoutReflow`.
 * Call `capture()` right before triggering a state update and `reconcile()` in
 * a layout effect after the DOM commit (or let `reconcileOn` reconcile automatically).
 */
export function useScopedLayoutReflow(
  owner: RefObject<HTMLElement | null>,
  options: ScopedLayoutReflowOptions = {},
): UiScopedLayoutReflowController {
  const instanceRef = useRef<ScopedLayoutReflow | undefined>(undefined);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useIsomorphicLayoutEffect(() => {
    const node = owner.current;
    if (!node) return;
    const instance = attachScopedLayoutReflow(node, optionsRef.current);
    instanceRef.current = instance;
    return () => {
      instance.dispose();
      instanceRef.current = undefined;
    };
  }, [owner, options.itemSelector]);

  const capture = useCallback(() => {
    instanceRef.current?.capture();
  }, []);

  const reconcile = useCallback(() => instanceRef.current?.reconcile() ?? [], []);

  return { capture, reconcile };
}
