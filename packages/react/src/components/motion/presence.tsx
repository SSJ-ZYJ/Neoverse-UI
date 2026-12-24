import {
  observePresenceExit,
  type PresenceExitOptions,
  type PresenceOrigin,
  type PresenceVariant,
  presenceAppearClassName,
  presenceContentAttribute,
  presenceDataAttribute,
  presenceOriginAttribute,
  presenceVanishClassName,
} from '@neoverse-ui/motion';
import {
  createElement,
  type HTMLAttributes,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

export interface UiPresenceState {
  /** False once the exit animation finished and the element can unmount. */
  mounted: boolean;
  /** True while the exit animation is on screen; bind the vanish class. */
  leaving: boolean;
  /** Ref callback that observes the exit animation. */
  ref: (node: HTMLElement | null) => void;
}

/**
 * Animation-driven presence for React. Mounting plays the shared `nv-appear`
 * entrance; toggling off keeps the element mounted while `nv-vanish` plays.
 */
export function useUiPresence(
  open: boolean,
  { failsafeMs }: PresenceExitOptions = {},
): UiPresenceState {
  const [retained, setRetained] = useState(open);
  const leaving = retained && !open;
  const nodeRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (open) {
      setRetained(true);
    } else if (leaving) {
      return observePresenceExit(nodeRef.current, () => setRetained(false), { failsafeMs });
    }
  }, [open, leaving, failsafeMs]);

  const ref = useCallback((node: HTMLElement | null) => {
    nodeRef.current = node;
  }, []);

  return { mounted: open || retained, leaving, ref };
}

export interface UiPresenceProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  show: boolean;
  variant?: PresenceVariant;
  origin?: PresenceOrigin;
  as?: string;
  /** Fade marked foreground nodes without fading the surface. */
  contentReveal?: boolean;
  /** Maximum exit wait in milliseconds, including any delay. */
  failsafeMs?: number;
  children: ReactNode;
}

/** Declarative wrapper: children mount with an entrance and exit along the same path. */
export function UiPresence({
  show,
  variant = 'fade',
  origin,
  as = 'div',
  contentReveal,
  failsafeMs,
  className,
  children,
  ...rest
}: UiPresenceProps) {
  const { mounted, leaving, ref } = useUiPresence(show, { failsafeMs });

  if (!mounted) return null;

  return createElement(
    as,
    {
      ...rest,
      ref,
      [presenceDataAttribute]: variant,
      [presenceContentAttribute]: contentReveal ? '' : undefined,
      ...(origin === undefined ? {} : { [presenceOriginAttribute]: origin }),
      className: [presenceAppearClassName, leaving ? presenceVanishClassName : '', className]
        .filter(Boolean)
        .join(' '),
    },
    children,
  );
}
