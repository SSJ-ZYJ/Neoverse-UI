import type { ProfileCardLayout, ProfileCardTone, SurfacePreset } from '@neoverse-ui/tokens';
import { type ComponentPropsWithRef, type ReactNode, useId } from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiCard } from '../surfaces/card.js';
import { UiAvatar } from './avatar.js';

/** Describe a profile with optional status and independently interactive actions */
export interface UiProfileCardProps extends Omit<ComponentPropsWithRef<'section'>, 'children'> {
  name: string;
  subtitle?: string;
  description?: string;
  src?: string;
  tone?: ProfileCardTone;
  layout?: ProfileCardLayout;
  surface?: SurfacePreset;
  status?: ReactNode;
  actions?: ReactNode;
}

function hasContent(node: ReactNode): boolean {
  if (Array.isArray(node)) return node.some(hasContent);
  return node != null && typeof node !== 'boolean' && node !== '';
}

/** Present a named section with a decorative avatar and optional profile details */
export function UiProfileCard({
  name,
  subtitle,
  description,
  src = '',
  tone = 'accent',
  layout = 'row',
  surface = 'auto',
  status,
  actions,
  className,
  ...rest
}: UiProfileCardProps) {
  const nameId = `${useId()}-profile-name`;
  return (
    <UiCard
      aria-labelledby={rest['aria-label'] ? undefined : nameId}
      {...rest}
      as="section"
      surface={surface}
      className={mergeClassNames('ui-profile-card', className)}
      data-layout={layout}
      data-tone={tone}
    >
      <span className="ui-profile-avatar" data-tone={tone} aria-hidden="true">
        <UiAvatar name={name} src={src} shape="circle" size="lg" />
      </span>
      <div className="ui-profile-card__body">
        <h2 id={nameId} className="ui-profile-card__name" data-neoverse-size-motion-label="flow">
          {name}
        </h2>
        {subtitle && (
          <p className="ui-profile-card__subtitle" data-neoverse-size-motion-label="flow">
            {subtitle}
          </p>
        )}
        {hasContent(status) && <div className="ui-profile-card__status">{status}</div>}
        {description && (
          <p className="ui-profile-card__description" data-neoverse-size-motion-label="flow">
            {description}
          </p>
        )}
      </div>
      {hasContent(actions) && <div className="ui-profile-card__actions">{actions}</div>}
    </UiCard>
  );
}
