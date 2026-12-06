import { animateDisclosure, type DisclosureAnimation } from '@neoverse-ui/motion';
import type { LayoutElement } from '@neoverse-ui/tokens';
import {
  type ComponentPropsWithRef,
  createElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react';

export type UiCollapseProps<T extends LayoutElement = 'div'> = {
  open: boolean;
  animate?: boolean;
  as?: T;
} & Omit<ComponentPropsWithRef<T>, 'open' | 'animate' | 'as'>;

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function UiCollapse<T extends LayoutElement = 'div'>(props: UiCollapseProps<T>) {
  const { open, animate = true, as, ref, ...rest } = props;
  const nodeRef = useRef<HTMLElement | null>(null);
  const mountedRef = useRef(false);
  const activeRef = useRef<DisclosureAnimation | undefined>(undefined);

  const mergedRef = useCallback(
    (node: HTMLElement | null) => {
      nodeRef.current = node;
      if (typeof ref === 'function') ref(node as never);
      else if (ref && 'current' in ref) (ref as { current: HTMLElement | null }).current = node;
    },
    [ref],
  );

  useIsomorphicLayoutEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    const shouldAnimate = mountedRef.current ? animate : false;
    mountedRef.current = true;
    activeRef.current = animateDisclosure(node, open, { animate: shouldAnimate });
  }, [open, animate]);

  useEffect(
    () => () => {
      activeRef.current?.cancel();
      activeRef.current = undefined;
      mountedRef.current = false;
    },
    [],
  );

  return createElement(as ?? 'div', {
    ...rest,
    ref: mergedRef,
    hidden: !mountedRef.current && !open ? true : undefined,
    inert: !mountedRef.current && !open ? true : undefined,
    'aria-hidden': !mountedRef.current && !open ? 'true' : undefined,
  });
}
