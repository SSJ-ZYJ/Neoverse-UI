import type {
  DetailListAlign,
  DetailListVariant,
  ProfileCardLayout,
  ProfileCardTone,
  SurfacePreset,
} from '@neoverse-ui/tokens';

/** Describe a profile with optional status and actions slots */
export interface ProfileCardProps {
  name: string;
  subtitle?: string;
  description?: string;
  src?: string;
  tone?: ProfileCardTone;
  layout?: ProfileCardLayout;
  surface?: SurfacePreset;
}

/** Present native description groups without changing their markup */
export interface DetailListProps {
  variant?: DetailListVariant;
  align?: DetailListAlign;
  inset?: boolean;
}
