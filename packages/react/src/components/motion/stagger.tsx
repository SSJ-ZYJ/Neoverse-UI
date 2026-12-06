import {
  applyMotionStagger,
  type MotionDistance,
  type MotionStaggerHandle,
  type MotionStaggerTrigger,
  type PresenceVariant,
} from '@neoverse-ui/motion';
import type { LayoutElement } from '@neoverse-ui/tokens';
import { type ComponentPropsWithRef, createElement, useCallback, useEffect, useRef } from 'react';

export type UiStaggerProps<T extends LayoutElement = 'div'> = {
  as?: T;
  variant?: PresenceVariant;
  step?: number;
  max?: number;
  delay?: number;
  fade?: boolean;
  distance?: MotionDistance | undefined;
  trigger?: MotionStaggerTrigger;
  once?: boolean;
  threshold?: number;
  rootMargin?: string;
  disabled?: boolean;
} & Omit<
  ComponentPropsWithRef<T>,
  | 'as'
  | 'variant'
  | 'step'
  | 'max'
  | 'delay'
  | 'fade'
  | 'distance'
  | 'trigger'
  | 'once'
  | 'threshold'
  | 'rootMargin'
  | 'disabled'
>;

export function UiStagger<T extends LayoutElement = 'div'>(props: UiStaggerProps<T>) {
  const {
    as,
    variant = 'rise',
    step = 40,
    max = 12,
    delay = 0,
    fade = true,
    distance,
    trigger = 'mount',
    once = true,
    threshold = 0.15,
    rootMargin = '0px',
    disabled = false,
    ref,
    ...rest
  } = props;

  const nodeRef = useRef<HTMLElement | null>(null);
  const handleRef = useRef<MotionStaggerHandle | undefined>(undefined);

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
    const handle = applyMotionStagger(node, {
      variant,
      step,
      max,
      delay,
      fade,
      distance,
      trigger,
      once,
      threshold,
      rootMargin,
      disabled,
    });
    handleRef.current = handle;
    return () => {
      handle.dispose();
      handleRef.current = undefined;
    };
  }, [variant, step, max, delay, fade, distance, trigger, once, threshold, rootMargin, disabled]);

  useEffect(() => {
    handleRef.current?.refresh();
  });

  return createElement(as ?? 'div', { ...rest, ref: mergedRef });
}
