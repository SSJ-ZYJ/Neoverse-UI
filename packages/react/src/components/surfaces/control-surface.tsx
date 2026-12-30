import { attachControlSurfaceIndicator, createDockWidthMotion } from '@neoverse-ui/motion';
import { focusElement } from '@neoverse-ui/overlay-runtime';
import {
  type ControlRadius,
  getSurfaceClass,
  type SurfacePreset,
  type SurfaceRole,
} from '@neoverse-ui/tokens';
import {
  Component,
  type CSSProperties,
  createElement,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';

export type ControlSurfaceScale = 'md' | 'lg';
export type SurfaceHoverMode = 'auto' | 'static';
export type SurfaceEdgeMode = 'auto' | 'local';

export interface UiControlSurfaceProps extends HTMLAttributes<HTMLElement> {
  as?: string | ElementType;
  surface?: SurfacePreset;
  radius?: ControlRadius;
  scale?: ControlSurfaceScale;
  hoverMode?: SurfaceHoverMode;
  edgeMode?: SurfaceEdgeMode;
  navigationIndicator?: boolean;
  trailing?: ReactNode;
}

type ControlSurfaceCompositionProps = UiControlSurfaceProps & {
  /** Material role of the enclosing adapter; standalone groups use the default. */
  surfaceRole?: SurfaceRole;
  /** Enable Dock drag gestures and width tracking. */
  navigationSelection?: boolean;
  /** Boolean density keys cannot collide with a caller's string or number label key. */
  navigationWidthKey?: string | number | boolean | undefined;
};

type DockWidthProps = {
  group: RefObject<HTMLDivElement | null>;
  motionKey: NonNullable<ControlSurfaceCompositionProps['navigationWidthKey']>;
};

// Only the snapshot lifecycle can sample the previous committed DOM before React edits labels.
class DockWidthSnapshot extends Component<DockWidthProps> {
  private widths = createDockWidthMotion();

  getSnapshotBeforeUpdate(previous: DockWidthProps) {
    const { motionKey, group } = this.props;
    if (previous.motionKey !== motionKey && group.current) this.widths.capture(group.current);
    return null;
  }

  componentDidUpdate() {
    this.widths.animate();
  }

  componentWillUnmount() {
    this.widths.cancel();
  }

  render() {
    return null;
  }
}

// A stable style object keeps React from rewriting the visibility the
// measurement writes imperatively on every re-render.
const indicatorHiddenStyle: CSSProperties = { visibility: 'hidden' };

export function UiControlSurface({
  as = 'div',
  surface = 'auto',
  radius,
  surfaceRole = 'group',
  scale = 'md',
  hoverMode = 'auto',
  edgeMode = 'auto',
  navigationIndicator = false,
  navigationSelection = false,
  navigationWidthKey,
  trailing,
  children,
  className = '',
  ...rest
}: ControlSurfaceCompositionProps) {
  const primary = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    const group = primary.current;
    const marker = indicator.current;
    if (!navigationIndicator || !group || !marker) return;
    return attachControlSurfaceIndicator(group, marker, {
      selection: navigationSelection,
      focusOnRelease: focusElement,
      onReady: setReady,
    });
  }, [navigationIndicator, navigationSelection]);
  return createElement(
    as,
    {
      ...rest,
      'data-neoverse-size-motion': '',
      className: `ui-control-surface ${getSurfaceClass(surface, surfaceRole)} ui-control-surface--scale-${scale}${navigationIndicator ? ' ui-control-surface--shared-indicator' : ''} ${className}`,
      'data-surface': surface,
      'data-ui-radius': radius,
      'data-neoverse-navigation-indicator-ready': navigationIndicator && ready ? 'true' : undefined,
      'data-neoverse-surface-hover': hoverMode === 'static' ? 'static' : undefined,
      'data-neoverse-glass-edge-pass': edgeMode === 'local' ? 'css' : undefined,
    },
    <>
      <div ref={primary} className="ui-control-surface__group ui-control-surface__group--primary">
        {children}
        {navigationIndicator ? (
          <span
            ref={indicator}
            className="ui-control-surface__indicator ui-control-surface__indicator--selection"
            style={indicatorHiddenStyle}
            data-ready={ready}
            aria-hidden="true"
          >
            <span
              className={`ui-navigation-selection${navigationSelection ? ' ui-dock__selection' : ''}`}
            />
            <span className="ui-control-surface__indicator-line" data-neoverse-content-reveal="" />
          </span>
        ) : null}
      </div>
      {navigationWidthKey !== undefined ? (
        <DockWidthSnapshot group={primary} motionKey={navigationWidthKey} />
      ) : null}
      {trailing != null ? (
        <>
          <span className="ui-control-surface__divider" aria-hidden="true" />
          <div className="ui-control-surface__group ui-control-surface__group--trailing">
            {trailing}
          </div>
        </>
      ) : null}
    </>,
  );
}
