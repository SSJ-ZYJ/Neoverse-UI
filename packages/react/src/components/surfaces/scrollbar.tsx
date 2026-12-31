import {
  bindScrollbar,
  prefersNativeDocumentScrollbar,
  type ScrollbarBinding,
  type ScrollbarState,
} from '@neoverse-ui/overlay-runtime';
import { type HTMLAttributes, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface UiScrollbarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Omit for document scrolling. Pass null while the container is not mounted. */
  target?: HTMLElement | null | undefined;
  orientation?: 'vertical' | 'horizontal' | 'both';
  autoHideMs?: number;
  minThumbRatio?: number;
  refreshKey?: string | number | undefined;
  hideNative?: boolean;
  nativeOnly?: boolean | undefined;
}

export function UiScrollbar({
  orientation = 'vertical',
  target,
  autoHideMs = 1200,
  minThumbRatio = 0.1,
  refreshKey,
  hideNative = true,
  nativeOnly: forceNative = false,
  className = '',
  style,
  ...rest
}: UiScrollbarProps) {
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const binding = useRef<ScrollbarBinding | null>(null);
  const previousRefreshKey = useRef(refreshKey);
  const [nativeDocument, setNativeDocument] = useState(false);
  const nativeOnly = forceNative || (target === undefined && nativeDocument);
  const [state, setState] = useState<ScrollbarState>();
  useLayoutEffect(() => {
    if (target === undefined && !forceNative && prefersNativeDocumentScrollbar()) {
      setNativeDocument(true);
      setState(undefined);
      return;
    }
    if (forceNative || target === null || !track.current || !thumb.current) {
      setState(undefined);
      return;
    }
    const rail = bindScrollbar(
      track.current,
      thumb.current,
      {
        target,
        autoHideMs,
        minThumbRatio,
        hideNative,
        horizontal: orientation === 'horizontal',
        useScrollTimeline: true,
      },
      setState,
    );
    binding.current = rail;
    return () => {
      rail.destroy();
      binding.current = null;
    };
  }, [target, autoHideMs, minThumbRatio, hideNative, forceNative, orientation]);
  useEffect(() => {
    if (previousRefreshKey.current === refreshKey) return;
    previousRefreshKey.current = refreshKey;
    binding.current?.refresh();
  }, [refreshKey]);
  const rail = (
    <div
      {...rest}
      ref={track}
      className={`ui-scrollbar${state?.dragging ? ' ui-scrollbar--dragging' : ''} ${className}`}
      style={{
        ...style,
        opacity: state?.visible ? 1 : 0,
        pointerEvents: state?.visible ? 'auto' : 'none',
      }}
      data-orientation={orientation === 'horizontal' ? 'horizontal' : 'vertical'}
      data-scrollbar-scope={target === undefined ? 'document' : 'container'}
      data-visible={state?.visible ? 'true' : 'false'}
      hidden={nativeOnly || target === null || rest.hidden}
      data-native-only={nativeOnly || undefined}
      data-hide-native={hideNative && !nativeOnly && target !== null ? 'true' : 'false'}
      aria-hidden="true"
    >
      <div
        ref={thumb}
        className="ui-scrollbar__thumb"
        style={{
          [orientation === 'horizontal' ? 'width' : 'height']: `${(state?.ratio ?? 1) * 100}%`,
          [orientation === 'horizontal' ? 'left' : 'top']:
            `${state ? state.progress * (100 - state.ratio * 100) : 0}%`,
        }}
      />
    </div>
  );
  if (orientation !== 'both') return rail;
  return (
    <>
      {rail}
      <UiScrollbar
        target={target}
        orientation="horizontal"
        autoHideMs={autoHideMs}
        minThumbRatio={minThumbRatio}
        hideNative={hideNative}
        nativeOnly={forceNative}
        refreshKey={refreshKey}
      />
    </>
  );
}
