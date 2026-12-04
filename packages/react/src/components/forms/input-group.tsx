import { getSurfaceClass } from '@neoverse-ui/tokens';
import type { FieldsetHTMLAttributes, ReactNode } from 'react';
import { mergeClassNames } from '../../internal.js';
import type { FormControlValidation } from './form-control.js';

export interface UiInputGroupProps
  extends Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, 'prefix'> {
  prefix?: ReactNode;
  suffix?: ReactNode;
  disabled?: boolean;
  validation?: FormControlValidation;
  ariaLabel?: string;
  children?: ReactNode;
}

export function UiInputGroup({
  prefix,
  suffix,
  disabled = false,
  validation = 'none',
  ariaLabel,
  className = '',
  children,
  ...rest
}: UiInputGroupProps) {
  return (
    <fieldset
      data-neoverse-size-motion=""
      {...rest}
      className={mergeClassNames('ui-input-group', getSurfaceClass('auto', 'field'), className)}
      aria-label={ariaLabel}
      data-disabled={disabled ? '' : undefined}
      data-validation={validation}
    >
      {prefix ? (
        <span className="ui-input-group__addon ui-input-group__addon--prefix">{prefix}</span>
      ) : null}
      <div className="ui-input-group__control">{children}</div>
      {suffix ? (
        <span className="ui-input-group__addon ui-input-group__addon--suffix">{suffix}</span>
      ) : null}
    </fieldset>
  );
}
