import { motionRoles, resolveMotionDuration, resolveMotionEasing } from '@neoverse-ui/motion';
import { createElement, type HTMLAttributes, type ReactNode, useId } from 'react';
import { mergeClassNames } from '../../internal.js';
import { RetainedFeedback } from '../motion/retained-feedback.js';
import type { FormControlValidation } from './form-control.js';

export interface UiFieldControlAttrs {
  id?: string;
  'aria-describedby'?: string;
  required?: boolean;
  disabled?: boolean;
}

export interface UiFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  controlId?: string;
  descriptionId?: string;
  messageId?: string;
  label?: ReactNode;
  description?: ReactNode;
  message?: ReactNode;
  validation?: FormControlValidation;
  required?: boolean;
  disabled?: boolean;
  children?: ReactNode | ((controlAttrs: UiFieldControlAttrs) => ReactNode);
}

// Observe the copy rather than keying the live region: nested controls in rich
// messages keep their identity and focus when the surrounding text changes.
function watchMessage(element: HTMLParagraphElement | null) {
  const view = element?.ownerDocument.defaultView;
  if (!element || !view?.MutationObserver || !element.animate) return;
  let text = element.textContent;
  let change: Animation | undefined;
  const observer = new view.MutationObserver(() => {
    if (text === element.textContent) return;
    text = element.textContent;
    if (view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const duration = resolveMotionDuration(motionRoles.enter.duration, element);
    if (duration <= 1 || change?.playState === 'running') return;
    change = element.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration,
      easing: resolveMotionEasing(motionRoles.enter.easing, element),
    });
  });
  observer.observe(element, { subtree: true, childList: true, characterData: true });
  return () => {
    observer.disconnect();
    change?.cancel();
  };
}

export function UiField({
  controlId,
  descriptionId,
  messageId,
  label,
  description,
  message,
  validation = 'none',
  required = false,
  disabled = false,
  className,
  children,
  ...props
}: UiFieldProps) {
  const generatedId = useId();
  const hasDescription =
    description !== undefined &&
    description !== null &&
    description !== false &&
    description !== '';
  const hasMessage =
    message !== undefined && message !== null && message !== false && message !== '';
  const resolvedDescriptionId = descriptionId ?? `${controlId ?? generatedId}-description`;
  const resolvedMessageId = messageId ?? `${controlId ?? generatedId}-message`;
  const describedBy = [
    hasDescription ? resolvedDescriptionId : undefined,
    hasMessage ? resolvedMessageId : undefined,
  ]
    .filter(Boolean)
    .join(' ');
  const controlAttrs: UiFieldControlAttrs = {
    ...(controlId ? { id: controlId } : {}),
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
    ...(required ? { required: true } : {}),
    ...(disabled ? { disabled: true } : {}),
  };
  return (
    <div
      {...props}
      data-neoverse-size-motion=""
      className={mergeClassNames('ui-field', className)}
      data-validation={validation}
      data-disabled={disabled || undefined}
      aria-disabled={disabled || undefined}
    >
      {(label !== undefined && label !== null) || required ? (
        <div className="ui-field__label-row">
          {createElement(
            controlId ? 'label' : 'span',
            {
              className: 'ui-field__label',
              ...(controlId ? { htmlFor: controlId } : {}),
            },
            <span className="ui-field__label-content" data-neoverse-size-motion-label="flow">
              <span>{label}</span>
            </span>,
          )}
          {required ? (
            <span className="ui-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </div>
      ) : null}
      {hasDescription ? (
        <p
          id={resolvedDescriptionId}
          className="ui-field__description"
          data-neoverse-size-motion-label="flow"
        >
          <span>{description}</span>
        </p>
      ) : null}
      <div className="ui-field__control">
        {typeof children === 'function' ? children(controlAttrs) : children}
      </div>
      <RetainedFeedback className="ui-field__feedback" show={hasMessage} value={message}>
        {(copy, visible) => (
          <p
            ref={visible ? watchMessage : undefined}
            id={visible ? resolvedMessageId : undefined}
            className="ui-field__message"
            data-neoverse-size-motion-label="flow"
          >
            <span>{copy}</span>
          </p>
        )}
      </RetainedFeedback>
    </div>
  );
}
