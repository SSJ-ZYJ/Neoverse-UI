import { attachSegmentedControlSlider } from '@neoverse-ui/motion';
import { focusElement } from '@neoverse-ui/overlay-runtime';
import {
  type ControlRadius,
  type ControlSurfacePreset,
  getSurfaceClass,
} from '@neoverse-ui/tokens';
import {
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';

export interface SegmentOption {
  value: string;
  label: string;
  disabled?: boolean;
  ariaLabel?: string;
  icon?: ReactNode;
}
export type SegmentedControlSize = 'sm';
export type SegmentedControlShape = 'pill' | 'rounded';
/** Use `icon-label` to show labels beside icons while the group has room */
export type SegmentedControlVariant = 'text' | 'icon' | 'icon-label' | 'language';
export interface UiSegmentedControlProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'children'> {
  options: readonly SegmentOption[];
  value?: string;
  defaultValue?: string;
  size?: SegmentedControlSize;
  shape?: SegmentedControlShape;
  radius?: ControlRadius;
  variant?: SegmentedControlVariant;
  /** Fill the available width with equal-width options */
  stretch?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  surface?: ControlSurfacePreset;
  onValueChange?: (value: string) => void;
  /** Receive the selected radio before the value change, including keyboard and drag input */
  onOptionSelect?: (value: string, button: HTMLButtonElement) => void;
}

export function UiSegmentedControl({
  options,
  value,
  defaultValue,
  size: _size = 'sm',
  shape: requestedShape = 'pill',
  radius,
  variant = 'text',
  stretch = false,
  disabled = false,
  ariaLabel,
  surface = 'auto',
  onValueChange,
  onOptionSelect,
  className = '',
  style,
  ...rest
}: UiSegmentedControlProps) {
  const shape = radius === undefined ? requestedShape : radius === 'pill' ? 'pill' : 'rounded';
  const [internal, setInternal] = useState(
    () =>
      options.find((option) => !option.disabled && option.value === defaultValue)?.value ??
      options.find((option) => !option.disabled)?.value,
  );
  const [focused, setFocused] = useState<string | null>(null);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const withIcons = variant === 'icon' || variant === 'icon-label';
  const group = useRef<HTMLSpanElement>(null);
  const current = value === undefined ? internal : value;
  const active = options.findIndex((option) => !option.disabled && option.value === current);
  const enabled = options.flatMap((option, index) => (option.disabled ? [] : [index]));
  const focusIndex =
    focused === null ? undefined : enabled.find((i) => options[i]?.value === focused);
  const roving = focusIndex ?? (active >= 0 ? active : enabled[0]);
  useEffect(() => {
    if (value !== undefined) {
      setInternal(value);
      return;
    }
    if (!options.some((option) => !option.disabled && option.value === internal))
      setInternal(options.find((option) => !option.disabled)?.value);
  }, [options, value, internal]);
  useLayoutEffect(() => {
    if (group.current) {
      return attachSegmentedControlSlider(group.current, { focusOnRelease: focusElement });
    }
  }, []);
  const select = (index: number, focus = false) => {
    const option = options[index];
    const button = buttons.current[index];
    if (!button || !option || disabled || option.disabled) return;
    setFocused(option.value);
    setInternal(option.value);
    if (option.value !== current) {
      onOptionSelect?.(option.value, button);
      onValueChange?.(option.value);
    }
    if (focus) button.focus();
  };
  return (
    <div
      {...rest}
      data-neoverse-size-motion=""
      role="radiogroup"
      aria-orientation="horizontal"
      aria-label={ariaLabel ?? rest['aria-label']}
      aria-disabled={disabled || undefined}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        setFocused(null);
      }}
      data-shape={shape}
      data-ui-radius={radius}
      data-variant={variant}
      data-surface={surface}
      data-neoverse-surface-hover="static"
      className={mergeClassNames(
        'ui-segmented-control',
        `ui-segmented-control--${shape}`,
        stretch && 'ui-segmented-control--stretch',
        getSurfaceClass(surface, 'group'),
        className,
      )}
      style={
        {
          ...style,
          '--segment-count': Math.max(options.length, 1),
          '--segment-index': Math.max(active, 0),
        } as CSSProperties
      }
    >
      <span ref={group} className="ui-segmented-control__options">
        {active >= 0 ? (
          <span className="ui-segmented-control__slider-track" aria-hidden="true">
            <span className="ui-segmented-control__slider" />
          </span>
        ) : null}
        {options.map((option, index) => (
          // biome-ignore lint/a11y/useSemanticElements: Custom radio widget uses button keyboard behavior, matching Vue.
          <button
            key={option.value}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            type="button"
            role="radio"
            data-neoverse-size-motion=""
            data-neoverse-content-reveal=""
            aria-checked={index === active}
            aria-label={option.ariaLabel ?? (withIcons ? option.label : undefined)}
            tabIndex={index === roving ? 0 : -1}
            disabled={disabled || option.disabled}
            className={`ui-segmented-control__option${index === active ? ' ui-segmented-control__option--active' : ''}`}
            onClick={() => select(index)}
            onFocus={() => setFocused(option.value)}
            onKeyDown={(event) => {
              if (disabled) return;
              let target: number | undefined;
              if (event.key === 'Home') target = enabled[0];
              else if (event.key === 'End') target = enabled[enabled.length - 1];
              else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft')
                target =
                  enabled[
                    (enabled.indexOf(index) +
                      (event.key === 'ArrowRight' ? 1 : -1) +
                      enabled.length) %
                      enabled.length
                  ];
              else return;
              event.preventDefault();
              if (target !== undefined) select(target, true);
            }}
          >
            {withIcons && option.icon != null ? (
              <span className="ui-segmented-control__icon" aria-hidden="true">
                {option.icon}
              </span>
            ) : null}
            {variant !== 'icon' || option.icon == null ? (
              <span className="ui-segmented-control__label" data-neoverse-size-motion-label="">
                {option.label}
              </span>
            ) : null}
          </button>
        ))}
      </span>
    </div>
  );
}
