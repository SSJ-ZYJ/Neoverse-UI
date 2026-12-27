/** Select the avatar halo and matching profile wash */
export type ProfileCardTone = 'accent' | 'info' | 'success' | 'warning' | 'neutral';

/** Stack a responsive profile at the large layout container breakpoint */
export type ProfileCardLayout = 'row' | 'column' | 'responsive';

/** Map profile card and standalone halo roles to their CSS variables */
export const profileCardCssVariables = {
  padding: '--neoverse-profile-card-padding',
  gap: '--neoverse-profile-card-gap',
  bodyGap: '--neoverse-profile-card-body-gap',
  haloPadding: '--neoverse-profile-card-halo-padding',
  columnAvatarSize: '--neoverse-profile-card-column-avatar-size',
  columnNameSize: '--neoverse-profile-card-column-name-size',
  wash: '--neoverse-profile-card-wash',
  accentHalo: '--neoverse-profile-card-accent-halo',
  infoHalo: '--neoverse-profile-card-info-halo',
  successHalo: '--neoverse-profile-card-success-halo',
  warningHalo: '--neoverse-profile-card-warning-halo',
  neutralHalo: '--neoverse-profile-card-neutral-halo',
} as const;

/** Identify a profile card CSS variable by role */
export type ProfileCardToken = keyof typeof profileCardCssVariables;
