import { markControlPointerFocus } from '@neoverse-ui/overlay-runtime';
import {
  type ControlRadius,
  type ControlSurfacePreset,
  getSurfaceClass,
} from '@neoverse-ui/tokens';
import type {
  ButtonHTMLAttributes,
  ComponentPropsWithRef,
  MouseEventHandler,
  ReactNode,
  Ref,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { useUiPresence } from '../motion/presence.js';
import type { ActionSize } from './action-size.js';
import { type ButtonVariant, buttonVariantClasses } from './button-variants.js';
import { loadingIndicatorClass } from './loading-indicator.js';

const iconButtonSizeClasses: Record<ActionSize, string> = {
  sm: 'ui-icon-button--sm',
  md: 'ui-icon-button--md',
  lg: 'ui-icon-button--lg',
};

const iconButtonStretchSizeClasses: Record<ActionSize, string> = {
  sm: 'ui-icon-button--sm ui-icon-button--stretch',
  md: 'ui-icon-button--md ui-icon-button--stretch',
  lg: 'ui-icon-button--lg ui-icon-button--stretch',
};

interface UiIconButtonSharedProps {
  radius?: ControlRadius;
  label: string;
  variant?: ButtonVariant;
  size?: ActionSize;
  disabled?: boolean;
  loading?: boolean;
  stretch?: boolean;
  surface?: ControlSurfacePreset;
  children: ReactNode;
}

export type UiIconButtonProps =
  | (UiIconButtonSharedProps &
      Omit<
        ComponentPropsWithRef<'button'>,
        'aria-label' | 'children' | 'disabled' | 'size' | 'type'
      > & {
        as?: 'button';
        type?: ButtonHTMLAttributes<HTMLButtonElement>['type'];
      })
  | (UiIconButtonSharedProps &
      Omit<ComponentPropsWithRef<'a'>, 'aria-label' | 'children' | 'href' | 'size'> & {
        as: 'a';
        href?: string;
        type?: never;
      });

/** Accessible icon-only button or link that reuses the shared control and surface contract. */
export function UiIconButton(props: UiIconButtonProps) {
  const {
    as = 'button',
    radius,
    label,
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    stretch = false,
    surface = 'auto',
    type = 'button',
    children,
    className,
    ref,
    ...rest
  } = props;
  const href = 'href' in props ? props.href : undefined;
  const isDisabled = disabled || loading;
  const classes = mergeClassNames(
    'ui-button ui-icon-button',
    buttonVariantClasses[variant],
    stretch ? iconButtonStretchSizeClasses[size] : iconButtonSizeClasses[size],
    getSurfaceClass(surface, 'control'),
    className,
  );
  const ariaBusy = loading ? true : rest['aria-busy'];
  const spinner = useUiPresence(loading);
  const content = (
    <span className="ui-icon-button__content" aria-hidden="true">
      {spinner.mounted && (
        <span
          ref={spinner.ref}
          className={`ui-icon-button__spinner ${spinner.leaving ? 'nv-vanish' : 'nv-appear'}`}
          data-neoverse-motion="pop"
        >
          <svg className={loadingIndicatorClass} viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle
              cx="8"
              cy="8"
              r="6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="28 10"
            />
          </svg>
        </span>
      )}
      <span className="ui-icon-button__glyph" aria-hidden={loading || undefined}>
        {children}
      </span>
    </span>
  );

  if (as === 'a') {
    const anchorProps = rest as Omit<
      ComponentPropsWithRef<'a'>,
      'aria-label' | 'children' | 'href' | 'size'
    >;
    const handleClick: MouseEventHandler<HTMLAnchorElement> = (event) => {
      if (isDisabled) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      anchorProps.onClick?.(event);
    };

    return (
      <a
        {...anchorProps}
        data-neoverse-size-motion=""
        ref={ref as Ref<HTMLAnchorElement>}
        href={isDisabled ? undefined : href}
        aria-label={label}
        aria-disabled={isDisabled || undefined}
        aria-busy={ariaBusy}
        data-loading={loading && !disabled ? '' : undefined}
        tabIndex={isDisabled ? -1 : anchorProps.tabIndex}
        data-surface={surface}
        data-ui-radius={radius}
        className={classes}
        onClick={handleClick}
        onPointerDown={(event) => {
          markControlPointerFocus(event);
          anchorProps.onPointerDown?.(event);
        }}
      >
        {content}
      </a>
    );
  }

  const buttonProps = rest as Omit<
    ComponentPropsWithRef<'button'>,
    'aria-label' | 'children' | 'disabled' | 'size' | 'type'
  >;

  return (
    <button
      {...buttonProps}
      onPointerDown={(event) => {
        markControlPointerFocus(event);
        buttonProps.onPointerDown?.(event);
      }}
      data-neoverse-size-motion=""
      ref={ref as Ref<HTMLButtonElement>}
      type={type}
      disabled={isDisabled}
      aria-label={label}
      aria-busy={ariaBusy}
      data-loading={loading && !disabled ? '' : undefined}
      data-surface={surface}
      data-ui-radius={radius}
      className={classes}
    >
      {content}
    </button>
  );
}
