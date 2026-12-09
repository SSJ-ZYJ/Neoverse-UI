import {
  animateLayoutWidths,
  captureLayoutWidths,
  type LayoutWidthAnimation,
  type LayoutWidthSample,
} from '@neoverse-ui/motion';
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

export interface UiLayoutWidthMotionOptions {
  readonly root: RefObject<HTMLElement | null>;
  readonly targets: string;
  readonly tolerance?: number;
}

export interface UiLayoutWidthMotion {
  capture(): void;
  animate(): void;
  cancel(): void;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * React lifecycle hook around `captureLayoutWidths` / `animateLayoutWidths`.
 * Call `capture()` before a content change (such as locale/label switch) and
 * `animate()` in a layout effect after commit; handles resize, reduced-motion,
 * and unmount cleanup automatically.
 */
export function useLayoutWidthMotion(options: UiLayoutWidthMotionOptions): UiLayoutWidthMotion {
  const samplesRef = useRef<LayoutWidthSample[]>([]);
  const runningRef = useRef<LayoutWidthAnimation | undefined>(undefined);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const cancel = useCallback(() => {
    runningRef.current?.cancel();
    runningRef.current = undefined;
  }, []);

  const capture = useCallback(() => {
    const root = optionsRef.current.root.current;
    samplesRef.current = root
      ? captureLayoutWidths(root.querySelectorAll(optionsRef.current.targets))
      : [];
    cancel();
  }, [cancel]);

  const animate = useCallback(() => {
    const samples = samplesRef.current;
    samplesRef.current = [];
    if (samples.length === 0) return;
    const { tolerance } = optionsRef.current;
    runningRef.current =
      tolerance === undefined
        ? animateLayoutWidths(samples)
        : animateLayoutWidths(samples, { tolerance });
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    window.addEventListener('resize', cancel);
    reduced?.addEventListener?.('change', cancel);
    return () => {
      window.removeEventListener('resize', cancel);
      reduced?.removeEventListener?.('change', cancel);
      cancel();
      samplesRef.current = [];
    };
  }, [cancel]);

  return { capture, animate, cancel };
}
