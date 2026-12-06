import {
  clampSplitPaneSize,
  type LayoutBreakpoint,
  type LayoutResponsiveTarget,
  type SplitPaneOrientation,
  splitPaneLayoutStyle,
} from '@neoverse-ui/tokens';
import {
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';

export type UiSplitPaneProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  size?: number;
  defaultSize?: number;
  minPrimary?: number;
  minSecondary?: number;
  step?: number;
  orientation?: SplitPaneOrientation;
  stackBelow?: LayoutBreakpoint | undefined;
  responsiveTo?: LayoutResponsiveTarget | undefined;
  disabled?: boolean;
  ariaLabel?: string;
  primary: ReactNode;
  secondary: ReactNode;
  onSizeChange?: (size: number) => void;
  onReset?: (size: number) => void;
};

export function UiSplitPane({
  size,
  defaultSize = 50,
  minPrimary = 15,
  minSecondary = 15,
  step = 2,
  orientation = 'horizontal',
  stackBelow,
  responsiveTo,
  disabled = false,
  ariaLabel = 'Resize panes',
  primary,
  secondary,
  onSizeChange,
  onReset,
  className,
  style,
  ref,
  ...rest
}: UiSplitPaneProps) {
  const primaryId = `${useId()}-primary`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uncontrolledSize, setUncontrolledSize] = useState(() =>
    clampSplitPaneSize(size ?? defaultSize, minPrimary, minSecondary),
  );

  const controlled = size !== undefined;
  const currentSize = clampSplitPaneSize(
    controlled ? size : uncontrolledSize,
    minPrimary,
    minSecondary,
  );

  useEffect(() => {
    if (!controlled) {
      setUncontrolledSize((prev) => clampSplitPaneSize(prev, minPrimary, minSecondary));
    }
  }, [controlled, minPrimary, minSecondary]);

  const setRootNode = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref && 'current' in ref) ref.current = node;
    },
    [ref],
  );

  const commitSize = useCallback(
    (next: number): number => {
      const clamped = clampSplitPaneSize(next, minPrimary, minSecondary);
      if (!controlled) setUncontrolledSize(clamped);
      if (clamped !== currentSize) onSizeChange?.(clamped);
      return clamped;
    },
    [controlled, currentSize, minPrimary, minSecondary, onSizeChange],
  );

  const resetSize = useCallback(() => {
    if (disabled) return;
    const restored = commitSize(defaultSize);
    onReset?.(restored);
  }, [commitSize, defaultSize, disabled, onReset]);

  const isRtl = useCallback((): boolean => {
    const root = rootRef.current;
    if (!root || typeof getComputedStyle !== 'function') return false;
    return getComputedStyle(root).direction === 'rtl';
  }, []);

  const updateFromPointer = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      if (orientation === 'vertical') {
        if (rect.height <= 0) return;
        commitSize(((event.clientY - rect.top) / rect.height) * 100);
        return;
      }
      if (rect.width <= 0) return;
      const offset = isRtl() ? rect.right - event.clientX : event.clientX - rect.left;
      commitSize((offset / rect.width) * 100);
    },
    [commitSize, isRtl, orientation],
  );

  const stopDragging = useCallback((target?: HTMLDivElement | null) => {
    const pointerId = pointerIdRef.current;
    if (pointerId !== null && target) {
      try {
        if (target.hasPointerCapture?.(pointerId)) target.releasePointerCapture(pointerId);
      } catch {
        // Ignore release errors when the pointer was already lost.
      }
    }
    pointerIdRef.current = null;
    setDragging(false);
  }, []);

  useEffect(() => () => stopDragging(null), [stopDragging]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
    pointerIdRef.current = event.pointerId;
    setDragging(true);
    event.currentTarget.focus({ preventScroll: true });
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Environments without full pointer capture still receive pointer moves on the target.
    }
    updateFromPointer(event);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging || disabled) return;
    if (pointerIdRef.current !== null && event.pointerId !== pointerIdRef.current) return;
    updateFromPointer(event);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    stopDragging(event.currentTarget);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const stepAmount = event.shiftKey ? step * 5 : step;
    const horizontal = orientation === 'horizontal';
    let next: number | undefined;

    if (horizontal && event.key === 'ArrowLeft') {
      next = currentSize + (isRtl() ? stepAmount : -stepAmount);
    } else if (horizontal && event.key === 'ArrowRight') {
      next = currentSize + (isRtl() ? -stepAmount : stepAmount);
    } else if (!horizontal && event.key === 'ArrowUp') {
      next = currentSize - stepAmount;
    } else if (!horizontal && event.key === 'ArrowDown') {
      next = currentSize + stepAmount;
    } else if (event.key === 'PageUp') {
      next = currentSize - step * 5;
    } else if (event.key === 'PageDown') {
      next = currentSize + step * 5;
    } else if (event.key === 'Home') {
      next = minPrimary;
    } else if (event.key === 'End') {
      next = 100 - minSecondary;
    } else if (event.key === 'Enter') {
      event.preventDefault();
      resetSize();
      return;
    }

    if (next !== undefined) {
      event.preventDefault();
      commitSize(next);
    }
  };

  return (
    <div
      {...rest}
      ref={setRootNode}
      className={mergeClassNames(
        'ui-split-pane',
        orientation === 'vertical' && 'ui-split-pane--vertical',
        className,
      )}
      data-dragging={dragging ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      data-nv-split-stack-below={stackBelow}
      data-nv-layout-responsive={responsiveTo === 'container' ? 'container' : undefined}
      style={{ ...splitPaneLayoutStyle(currentSize, minPrimary, minSecondary), ...style }}
    >
      <div id={primaryId} className="ui-split-pane__pane" data-pane="primary">
        {primary}
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: WAI-ARIA window splitter is a focusable interactive separator hosting a grip indicator, not a void <hr>. */}
      <div
        className="ui-split-pane__handle"
        role="separator"
        tabIndex={disabled ? -1 : 0}
        aria-orientation={orientation === 'vertical' ? 'horizontal' : 'vertical'}
        aria-valuemin={minPrimary}
        aria-valuemax={100 - minSecondary}
        aria-valuenow={Math.round(currentSize)}
        aria-label={ariaLabel}
        aria-controls={primaryId}
        aria-disabled={disabled ? 'true' : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
        onDoubleClick={resetSize}
        onKeyDown={handleKeyDown}
      >
        <span className="ui-split-pane__grip" aria-hidden="true" />
      </div>
      <div className="ui-split-pane__pane" data-pane="secondary">
        {secondary}
      </div>
    </div>
  );
}
