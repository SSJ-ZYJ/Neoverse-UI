import {
  attachScrollReveal,
  type MotionDistance,
  type PresenceVariant,
  type ScrollRevealState,
} from '@neoverse-ui/motion';
import type { LayoutElement } from '@neoverse-ui/tokens';
import { type ComponentPropsWithRef, createElement, useCallback, useEffect, useRef } from 'react';

export type UiRevealProps<T extends LayoutElement = 'div'> = {
  as?: T;
  variant?: PresenceVariant;
  fade?: boolean;
  distance?: MotionDistance | undefined;
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
  delay?: number;
  disabled?: boolean;
  onStateChange?: (state: ScrollRevealState) => void;
} & Omit<
  ComponentPropsWithRef<T>,
  | 'as'
  | 'variant'
  | 'fade'
  | 'distance'
  | 'threshold'
  | 'rootMargin'
  | 'once'
  | 'delay'
  | 'disabled'
  | 'onStateChange'
>;

export function UiReveal<T extends LayoutElement = 'div'>(props: UiRevealProps<T>) {
  const {
    as,
    variant = 'rise',
    fade = true,
    distance,
    threshold = 0.15,
    rootMargin = '0px',
    once = true,
    delay = 0,
    disabled = false,
    onStateChange,
    ref,
    ...rest
  } = props;

  const nodeRef = useRef<HTMLElement | null>(null);
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  const mergedRef = useCallback(
    (node: HTMLElement | null) => {
      nodeRef.current = node;
      if (typeof ref === 'function') ref(node as never);
      else if (ref && 'current' in ref) (ref as { current: HTMLElement | null }).current = node;
    },
    [ref],
  );

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    const handle = attachScrollReveal(node, {
      variant,
      fade,
      distance,
      threshold,
      rootMargin,
      once,
      delay,
      disabled,
      onStateChange: (state) => onStateChangeRef.current?.(state),
    });
    return () => handle.dispose();
  }, [variant, fade, distance, threshold, rootMargin, once, delay, disabled]);

  return createElement(as ?? 'div', { ...rest, ref: mergedRef });
}
