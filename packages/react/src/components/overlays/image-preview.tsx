import { createImagePreviewHandoff, installFocusModality } from '@neoverse-ui/overlay-runtime';
import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiSurface } from '../surfaces/surface.js';

export interface UiImagePreviewProps {
  src: string;
  /** Optional thumbnail of the same image for a shared open/close transition. */
  origin?: HTMLImageElement | null;
  alt: string;
  caption?: string;
  open?: boolean;
  defaultOpen?: boolean;
  minScale?: number;
  maxScale?: number;
  step?: number;
  closeLabel?: string;
  zoomInLabel?: string;
  zoomOutLabel?: string;
  resetLabel?: string;
  className?: string;
  onOpenChange?: (open: boolean) => void;
}

export function UiImagePreview({
  src,
  origin,
  alt,
  caption,
  open,
  defaultOpen = false,
  minScale = 0.5,
  maxScale = 4,
  step = 0.5,
  closeLabel = 'Close preview',
  zoomInLabel = 'Zoom in',
  zoomOutLabel = 'Zoom out',
  resetLabel = 'Reset zoom',
  className = '',
  onOpenChange,
}: UiImagePreviewProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const resolvedOpen = open ?? internalOpen;
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [pinching, setPinching] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistance = useRef(0);
  const pinchScale = useRef(1);
  const gestureMoved = useRef(false);
  const dragStart = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 });
  const panStep = 24;
  const zoomPercent = Math.round(scale * 100);
  const [handoff] = useState(createImagePreviewHandoff);

  function setOpen(value: boolean) {
    if (open === undefined) setInternalOpen(value);
    onOpenChange?.(value);
  }

  function clampScale(value: number) {
    return Math.min(maxScale, Math.max(minScale, value));
  }

  const reset = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  function imageFit() {
    const stage = stageRef.current;
    const image = imageRef.current;
    if (stage === null || image === null || image.naturalWidth === 0) return null;
    const styles = getComputedStyle(stage);
    const paddingInline =
      (Number.parseFloat(styles.paddingInlineStart) || 0) +
      (Number.parseFloat(styles.paddingInlineEnd) || 0);
    const paddingBlock =
      (Number.parseFloat(styles.paddingBlockStart) || 0) +
      (Number.parseFloat(styles.paddingBlockEnd) || 0);
    const contentWidth = Math.max(1, stage.clientWidth - paddingInline);
    const contentHeight = Math.max(1, stage.clientHeight - paddingBlock);
    const fit = Math.min(1, contentWidth / image.naturalWidth, contentHeight / image.naturalHeight);
    return {
      width: image.naturalWidth * fit,
      height: image.naturalHeight * fit,
      contentWidth,
      contentHeight,
    };
  }

  function constrain(candidate: { x: number; y: number }, nextScale: number) {
    if (nextScale <= 1) return { x: 0, y: 0 };
    const fit = imageFit();
    if (fit === null) return candidate;
    const maxX = (fit.width * (nextScale - 1)) / 2;
    const maxY = (fit.height * (nextScale - 1)) / 2;
    return {
      x: Math.min(maxX, Math.max(-maxX, candidate.x)),
      y: Math.min(maxY, Math.max(-maxY, candidate.y)),
    };
  }

  function clampOffset() {
    setOffset((current) => constrain(current, scale));
  }

  function zoomAt(nextScale: number, clientX?: number, clientY?: number) {
    const bounded = clampScale(nextScale);
    if (bounded === scale) return;
    handoff.settle();
    const stage = stageRef.current;
    let nextOffset = offset;
    if (stage !== null) {
      const rect = stage.getBoundingClientRect();
      const centerX = (clientX ?? rect.left + rect.width / 2) - rect.left - rect.width / 2;
      const centerY = (clientY ?? rect.top + rect.height / 2) - rect.top - rect.height / 2;
      const ratio = bounded / scale;
      nextOffset = {
        x: offset.x - centerX * (ratio - 1),
        y: offset.y - centerY * (ratio - 1),
      };
    }
    setOffset(constrain(nextOffset, bounded));
    setScale(bounded);
  }

  function zoomBy(direction: number) {
    zoomAt(scale + direction * step);
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: the wheel listener must capture the current scale and offset.
  useEffect(() => {
    const stage = stageRef.current;
    if (stage === null) return;
    const handler = (event: WheelEvent) => {
      event.preventDefault();
      zoomAt(scale * Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY);
    };
    stage.addEventListener('wheel', handler, { passive: false });
    return () => stage.removeEventListener('wheel', handler);
  }, [scale, offset, minScale, maxScale]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    installFocusModality(dialog?.ownerDocument);
    return () => {
      handoff.clear();
      if (dialog?.open) dialog.close();
    };
  }, [handoff]);

  const activeSource = resolvedOpen ? src : null;
  const activeOrigin = resolvedOpen ? origin : null;
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const image = imageRef.current;
    if (dialog === null || image === null) return;
    if (activeSource !== null) {
      pointers.current.clear();
      setDragging(false);
      setPinching(false);
      pinchDistance.current = 0;
      reset();
    }
    return handoff.sync(dialog, image, activeOrigin, activeSource !== null);
  }, [handoff, activeSource, activeOrigin, reset]);

  function pointerDistance() {
    const [first, second] = [...pointers.current.values()];
    if (first === undefined || second === undefined) return 0;
    return Math.hypot(first.x - second.x, first.y - second.y);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (pointers.current.size === 0) gestureMoved.current = false;
    handoff.settle();
    const target = event.target === imageRef.current ? imageRef.current : stageRef.current;
    target?.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) {
      dragStart.current = {
        x: event.clientX,
        y: event.clientY,
        offsetX: offset.x,
        offsetY: offset.y,
      };
      setDragging(scale > 1);
    } else if (pointers.current.size === 2) {
      gestureMoved.current = true;
      pinchDistance.current = pointerDistance();
      pinchScale.current = scale;
      setDragging(false);
      setPinching(true);
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const distance = pointerDistance();
      if (pinchDistance.current > 0 && distance > 0) {
        zoomAt(pinchScale.current * (distance / pinchDistance.current));
      }
      return;
    }
    const dx = event.clientX - dragStart.current.x;
    const dy = event.clientY - dragStart.current.y;
    if (Math.hypot(dx, dy) > 4) gestureMoved.current = true;
    if (!dragging || !gestureMoved.current) return;
    setOffset(
      constrain(
        {
          x: dragStart.current.offsetX + event.clientX - dragStart.current.x,
          y: dragStart.current.offsetY + event.clientY - dragStart.current.y,
        },
        scale,
      ),
    );
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(event.pointerId) || pointers.current.size > 1) return;
    setPinching(false);
    pinchDistance.current = 0;
    if (pointers.current.size === 0) {
      setDragging(false);
      return;
    }
    const remaining = pointers.current.values().next().value;
    if (remaining !== undefined) {
      dragStart.current = {
        x: remaining.x,
        y: remaining.y,
        offsetX: offset.x,
        offsetY: offset.y,
      };
      setDragging(scale > 1);
    }
  }

  function onDoubleClick(event: MouseEvent<HTMLDivElement>) {
    if (scale > 1) {
      reset();
      return;
    }
    zoomAt(2, event.clientX, event.clientY);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(1);
      return;
    }
    if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      zoomBy(-1);
      return;
    }
    if (event.key === '0') {
      event.preventDefault();
      reset();
      return;
    }
    const movement = event.shiftKey ? panStep * 3 : panStep;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setOffset((current) => constrain({ ...current, x: current.x - movement }, scale));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setOffset((current) => constrain({ ...current, x: current.x + movement }, scale));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setOffset((current) => constrain({ ...current, y: current.y - movement }, scale));
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOffset((current) => constrain({ ...current, y: current.y + movement }, scale));
    }
  }

  function requestClose() {
    if (!resolvedOpen) return;
    setOpen(false);
  }

  function onNativeClose() {
    if (dialogRef.current?.open) return;
    handoff.clear();
    if (resolvedOpen) setOpen(false);
  }

  function onBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (
      event.target === dialogRef.current ||
      (event.target === stageRef.current && !gestureMoved.current) ||
      (event.target instanceof HTMLElement &&
        event.target.classList.contains('ui-image-preview__footer'))
    ) {
      requestClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={mergeClassNames('ui-image-preview', className)}
      aria-label={alt}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClose={onNativeClose}
      onClick={onBackdropClick}
      onKeyDown={onKeyDown}
    >
      <div
        className="ui-image-preview__scrim"
        data-neoverse-image-preview-scrim
        aria-hidden="true"
      />
      <div
        ref={stageRef}
        className="ui-image-preview__stage"
        role="application"
        data-dragging={dragging ? '' : undefined}
        data-pinching={pinching ? '' : undefined}
        onDoubleClick={onDoubleClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={onPointerUp}
      >
        <img
          key={src}
          ref={imageRef}
          className="ui-image-preview__image"
          src={src}
          alt={alt}
          style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})` }}
          draggable={false}
          onLoad={clampOffset}
        />
      </div>

      <div className="ui-image-preview__footer">
        <UiSurface
          surface="glass-elevated"
          className="ui-image-preview__toolbar"
          data-neoverse-glass-edge-pass="css"
        >
          <button
            className="ui-image-preview__button"
            type="button"
            aria-label={zoomOutLabel}
            title={zoomOutLabel}
            disabled={scale <= minScale}
            onClick={() => zoomBy(-1)}
          >
            <svg className="ui-image-preview__glyph" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14" />
            </svg>
          </button>
          <span className="ui-image-preview__zoom">{zoomPercent}%</span>
          <button
            className="ui-image-preview__button"
            type="button"
            aria-label={zoomInLabel}
            title={zoomInLabel}
            disabled={scale >= maxScale}
            onClick={() => zoomBy(1)}
          >
            <svg className="ui-image-preview__glyph" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <button
            className="ui-image-preview__button"
            type="button"
            aria-label={resetLabel}
            title={resetLabel}
            onClick={reset}
          >
            <svg className="ui-image-preview__glyph" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 12a9 9 0 1 1 2.6 6.4M3 12V6m0 6h6" />
            </svg>
          </button>
          <button
            className="ui-image-preview__button"
            type="button"
            aria-label={closeLabel}
            title={closeLabel}
            onClick={requestClose}
          >
            <svg className="ui-image-preview__glyph" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </UiSurface>
        {caption ? <p className="ui-image-preview__caption">{caption}</p> : null}
      </div>
    </dialog>
  );
}
