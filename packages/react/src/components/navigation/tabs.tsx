import { attachSelectionIndicator } from '@neoverse-ui/motion';
import { focusElement } from '@neoverse-ui/overlay-runtime';
import { type ControlRadius, getSurfaceClass } from '@neoverse-ui/tokens';
import {
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { UiScrollbar } from '../surfaces/scrollbar.js';

export interface UiTabOption {
  /** Supply a document-unique tab ID for an external panel's aria-labelledby */
  id?: string;
  value: string;
  label: string;
  disabled?: boolean;
}

/** Select the tab geometry and selection marker independently of material */
export type UiTabsVariant = 'standard' | 'underline' | 'pill' | 'card';

export interface UiTabsProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'children' | 'onChange'> {
  options: readonly UiTabOption[];
  ariaLabel: string;
  variant?: UiTabsVariant;
  radius?: ControlRadius;
  /** Fill the row while preserving each label's intrinsic width */
  stretch?: boolean;
  /** Reference a consumer-owned tabpanel instead of rendering an internal panel */
  panelId?: string;
  /** Pass null to keep all tabs unselected until a panel is opened */
  value?: string | null;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Handle explicit activation of the already selected tab */
  onReselect?: (value: string) => void;
  children?: ReactNode | ((value: string) => ReactNode);
}

export function UiTabs({
  options,
  ariaLabel,
  variant = 'standard',
  radius,
  stretch,
  panelId,
  value,
  defaultValue,
  onValueChange,
  onReselect,
  children,
  className,
  ...rest
}: UiTabsProps) {
  const id = useId();
  const [internal, setInternal] = useState(
    defaultValue ?? options.find((item) => !item.disabled)?.value,
  );
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [track, setTrack] = useState<HTMLDivElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    const indicator = indicatorRef.current;
    if (!track || !indicator) return;
    return attachSelectionIndicator(track, indicator, '[role="tab"][aria-selected="true"]', {
      draggable: true,
      focusOnRelease: focusElement,
      optionSelector: '[role="tab"]:not(:disabled)',
    });
  }, [track]);
  const enabled = options.flatMap((item, index) => (item.disabled ? [] : [index]));
  const requested = value ?? internal;
  const selected =
    value === null
      ? undefined
      : options.some((item) => !item.disabled && item.value === requested)
        ? requested
        : options.find((item) => !item.disabled)?.value;
  const selectedIndex = options.findIndex((item) => item.value === selected);
  const content =
    panelId === undefined && selected !== undefined
      ? typeof children === 'function'
        ? children(selected)
        : children
      : null;
  const hasPanel = content != null && typeof content !== 'boolean' && content !== '';
  const controls = panelId ?? (hasPanel ? `${id}-panel` : undefined);
  const tabId = (index: number) => options[index]?.id ?? `${id}-tab-${index}`;
  const tabStop =
    focusedIndex !== null && enabled.includes(focusedIndex)
      ? focusedIndex
      : selectedIndex < 0
        ? enabled[0]
        : selectedIndex;

  const select = (index: number, focus = false) => {
    const item = options[index];
    if (!item || item.disabled) return;
    setFocusedIndex(index);
    if (value === undefined) setInternal(item.value);
    if (item.value !== selected) onValueChange?.(item.value);
    else if (!focus) onReselect?.(item.value);
    if (focus) {
      const target = tabRefs.current[index];
      focusElement(target, { modality: 'keyboard' });
      const list = track;
      if (target && list && list.scrollWidth > list.clientWidth) {
        const left = target.offsetLeft - list.scrollLeft;
        const right = left + target.offsetWidth - list.clientWidth;
        if (left < 0) list.scrollLeft += left;
        else if (right > 0) list.scrollLeft += right;
      }
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (enabled.length === 0) return;
    const at = enabled.indexOf(index);
    const next =
      event.key === 'Home'
        ? enabled[0]
        : event.key === 'End'
          ? enabled[enabled.length - 1]
          : enabled[(at + (event.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length];
    if (next !== undefined) select(next, true);
  };

  return (
    <div
      {...rest}
      className={['ui-tabs', stretch && 'ui-tabs--stretch', className].filter(Boolean).join(' ')}
      data-variant={variant}
    >
      <div className="ui-tabs__rail" data-ui-radius={radius}>
        <div
          ref={setTrack}
          className={`ui-tabs__list ${getSurfaceClass(variant === 'underline' ? 'none' : 'auto', 'group')}`}
          data-neoverse-surface-hover="static"
          role="tablist"
          aria-label={ariaLabel}
          aria-orientation="horizontal"
        >
          <span
            ref={indicatorRef}
            className="ui-tabs__indicator"
            aria-hidden="true"
            data-ready="false"
          />
          {options.map((item, index) => (
            <button
              key={item.value}
              id={tabId(index)}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              data-neoverse-size-motion=""
              className={['ui-tabs__tab', selected === item.value && 'ui-tabs__tab--active']
                .filter(Boolean)
                .join(' ')}
              aria-selected={selected === item.value}
              aria-controls={controls}
              tabIndex={tabStop === index ? 0 : -1}
              disabled={item.disabled}
              onFocus={() => setFocusedIndex(index)}
              onBlur={() => setFocusedIndex(null)}
              onClick={() => select(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <span data-neoverse-size-motion-label="">{item.label}</span>
            </button>
          ))}
        </div>
        <UiScrollbar target={track} orientation="horizontal" />
      </div>
      {hasPanel && (
        <div
          className="ui-tabs__panel"
          id={controls}
          role="tabpanel"
          aria-labelledby={tabId(selectedIndex)}
        >
          <div key={selected}>{content}</div>
        </div>
      )}
    </div>
  );
}
