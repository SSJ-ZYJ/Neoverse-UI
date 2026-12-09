import type { MotionDistance, MotionStaggerTrigger, PresenceVariant } from '@neoverse-ui/motion';
import type { LayoutElement } from '@neoverse-ui/tokens';

export interface RevealProps {
  as?: LayoutElement;
  variant?: PresenceVariant;
  fade?: boolean;
  distance?: MotionDistance | undefined;
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
  delay?: number;
  disabled?: boolean;
}

export interface StaggerProps {
  as?: LayoutElement;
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
}

export interface CollapseProps {
  open: boolean;
  animate?: boolean;
  as?: LayoutElement;
}
