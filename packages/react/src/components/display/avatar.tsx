import { type ControlRadius, getSurfaceClass } from '@neoverse-ui/tokens';
import type { HTMLAttributes, ReactNode } from 'react';
import { AvatarImage } from './avatar-image.js';

export type UiAvatarShape = 'circle' | 'rounded';
/** What a source-less avatar paints: derived initials or the neutral person glyph. */
export type UiAvatarPlaceholder = 'initials' | 'icon';

export interface UiAvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  radius?: ControlRadius;
  name: string;
  src?: string;
  fallback?: string;
  size?: 'sm' | 'md' | 'lg';
  shape?: UiAvatarShape;
  placeholder?: UiAvatarPlaceholder;
  /** Replaces the built-in person glyph when `placeholder` is `icon`. */
  icon?: ReactNode;
}

const defaultIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z" />
  </svg>
);

function deriveInitials(name: string) {
  const trimmed = name.trim();
  // Short Han names are addressed by the given name at the end.
  if (/^\p{Script=Han}{1,4}$/u.test(trimmed)) return [...trimmed].slice(-2).join('');
  const words = trimmed.split(/\s+/u).filter(Boolean);
  if (words.length > 1)
    return words
      .slice(0, 2)
      .map((word) => [...word][0])
      .join('')
      .toLocaleUpperCase();
  return [...(words[0] ?? '?')].slice(0, 2).join('').toLocaleUpperCase();
}

export function UiAvatar({
  radius,
  name,
  src,
  fallback,
  size = 'md',
  shape = 'rounded',
  placeholder = 'initials',
  icon,
  className,
  ...rest
}: UiAvatarProps) {
  const initials = fallback ?? deriveInitials(name);
  return (
    <span
      {...rest}
      data-neoverse-size-motion=""
      className={[
        'ui-avatar',
        getSurfaceClass('auto', 'group'),
        `ui-avatar--${size}`,
        `ui-avatar--${shape}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="img"
      aria-label={name}
      data-surface="auto"
      data-ui-radius={radius}
    >
      {src ? <AvatarImage key={src} src={src} /> : null}
      {placeholder === 'icon' ? (
        <span className="ui-avatar__icon" aria-hidden="true">
          {icon ?? defaultIcon}
        </span>
      ) : (
        <span className="ui-avatar__fallback" aria-hidden="true">
          {initials}
        </span>
      )}
    </span>
  );
}
