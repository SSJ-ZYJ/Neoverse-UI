import type { ControlRadius } from '@neoverse-ui/tokens';
import { createElement, type HTMLAttributes, type ReactNode } from 'react';
import { mergeClassNames } from '../../internal.js';

export type NoticeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface UiNoticeProps extends HTMLAttributes<HTMLElement> {
  radius?: ControlRadius;
  as?: string;
  variant?: NoticeVariant;
  action?: ReactNode;
}

/** Status callout surface shared by the Vue and React adapters. */
export function UiNotice({
  radius,
  as = 'div',
  variant = 'neutral',
  action,
  className,
  children,
  ...rest
}: UiNoticeProps) {
  return createElement(
    as,
    {
      'data-neoverse-size-motion': '',
      'data-ui-radius': radius,
      ...rest,
      className: mergeClassNames('ui-notice', `ui-notice--${variant}`, className),
    },
    <div className="ui-notice__content" data-neoverse-size-motion-label="flow">
      <div>{children}</div>
    </div>,
    action !== undefined && action !== null
      ? createElement('div', { className: 'ui-notice__action' }, action)
      : null,
  );
}
