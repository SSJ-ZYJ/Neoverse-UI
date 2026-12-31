import { attachLayoutReflow } from '@neoverse-ui/motion';
import {
  bindElementScrollbars,
  closeModalWithMotion,
  filterCommandItems,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import {
  Fragment,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { InputEditor } from '../motion/input-editor.js';

export interface UiCommandItem {
  id: string;
  label: string;
  description?: string;
  group?: string;
  shortcut?: string;
  keywords?: readonly string[];
  disabled?: boolean;
}

export interface UiCommandProps {
  open?: boolean;
  defaultOpen?: boolean;
  items: readonly UiCommandItem[];
  filterItem?: (item: UiCommandItem, query: string) => boolean;
  placeholder?: string;
  emptyLabel?: string;
  ariaLabel?: string;
  closeLabel?: string;
  className?: string;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (item: UiCommandItem) => void;
}

export function UiCommand({
  open,
  defaultOpen = false,
  items,
  filterItem,
  placeholder = 'Search commands',
  emptyLabel = 'No matching commands',
  ariaLabel = 'Command palette',
  closeLabel = 'Close command palette',
  className = '',
  onOpenChange,
  onSelect,
}: UiCommandProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const resolvedOpen = open ?? internalOpen;
  const [query, setQuery] = useState('');
  const [activeOverride, setActiveIndex] = useState<number | null>(-1);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const stopReflow = useRef<(() => void) | undefined>(undefined);
  const listboxId = `${useId()}-command-listbox`;

  const filtered = useMemo(
    () => filterCommandItems(items, query, filterItem),
    [items, query, filterItem],
  );
  const activeIndex = activeOverride ?? filtered.findIndex((item) => !item.disabled);
  const activeId = activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined;

  function setOpen(value: boolean) {
    if (open === undefined) setInternalOpen(value);
    onOpenChange?.(value);
  }

  function requestClose() {
    if (!resolvedOpen) return;
    setOpen(false);
  }

  function onNativeClose() {
    if (dialogRef.current?.open) return;
    stopReflow.current?.();
    stopReflow.current = undefined;
    setQuery('');
    if (resolvedOpen) setOpen(false);
  }

  function select(item: UiCommandItem) {
    if (item.disabled) return;
    onSelect?.(item);
    requestClose();
  }

  function firstEnabled(start: number, direction: 1 | -1) {
    if (filtered.length === 0) return -1;
    let index = start;
    for (let step = 0; step < filtered.length; step += 1) {
      index = (index + direction + filtered.length) % filtered.length;
      const item = filtered[index];
      if (item !== undefined && !item.disabled) return index;
    }
    return -1;
  }

  function moveActive(direction: 1 | -1) {
    const next = firstEnabled(activeIndex, direction);
    if (next >= 0) {
      setActiveIndex(next);
      requestAnimationFrame(() =>
        document.getElementById(`${listboxId}-option-${next}`)?.scrollIntoView({
          block: 'nearest',
        }),
      );
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(-1);
      return;
    }
    if (event.key === 'Enter') {
      const item = filtered[activeIndex];
      if (item !== undefined && !item.disabled) {
        event.preventDefault();
        select(item);
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      requestClose();
    }
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (resolvedOpen) {
      if (!dialog.open) {
        setQuery('');
        setActiveIndex(items.findIndex((item) => !item.disabled));
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
        const list = listRef.current;
        if (list) {
          stopReflow.current?.();
          list.scrollTop = 0;
          stopReflow.current = attachLayoutReflow(list, list, '*');
        }
      }
      if (!dialog.contains(dialog.ownerDocument.activeElement)) {
        inputRef.current?.focus({ preventScroll: true });
      }
    } else if (dialog.open) {
      return closeModalWithMotion(dialog, panelRef.current ?? dialog);
    }
  }, [resolvedOpen, items]);

  useLayoutEffect(() => {
    if (resolvedOpen && listRef.current) return bindElementScrollbars(listRef.current, 'vertical');
  }, [resolvedOpen]);

  useEffect(
    () => () => {
      stopReflow.current?.();
      const dialog = dialogRef.current;
      if (dialog?.open) dialog.close();
    },
    [],
  );

  function onBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) requestClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={mergeClassNames('ui-command', className)}
      data-neoverse-glass-occluder="topmost"
      aria-label={ariaLabel}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClose={onNativeClose}
      onClick={onBackdropClick}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.target === event.currentTarget) {
          event.preventDefault();
          requestClose();
        }
      }}
    >
      <div
        ref={panelRef}
        className={mergeClassNames('ui-command__panel', getSurfaceClass('auto', 'overlay'))}
      >
        <div className="ui-command__search">
          <svg className="ui-command__search-glyph" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6" />
            <path d="m16 16 4 4" />
          </svg>
          <InputEditor>
            <input
              ref={inputRef}
              className="ui-command__input"
              type="text"
              role="combobox"
              autoComplete="off"
              spellCheck={false}
              placeholder={placeholder}
              value={query}
              aria-expanded={resolvedOpen}
              aria-controls={listboxId}
              aria-activedescendant={activeId}
              aria-autocomplete="list"
              onInput={(event) => {
                if (listRef.current) listRef.current.scrollTop = 0;
                setQuery(event.currentTarget.value);
                setActiveIndex(null);
              }}
              onKeyDown={onKeyDown}
            />
          </InputEditor>
          <button
            className="ui-command__close"
            type="button"
            aria-label={closeLabel}
            title={closeLabel}
            onClick={requestClose}
          >
            <svg className="ui-command__close-glyph" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div ref={listRef} id={listboxId} className="ui-command__list" role="listbox">
          {filtered.map((item, index) => (
            <Fragment key={item.id}>
              {item.group && item.group !== filtered[index - 1]?.group ? (
                <div className="ui-command__group-label" aria-hidden="true">
                  {item.group}
                </div>
              ) : null}
              <button
                id={`${listboxId}-option-${index}`}
                className="ui-command__option"
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={index === activeIndex}
                data-active={index === activeIndex ? '' : undefined}
                data-group-start={!item.group && filtered[index - 1]?.group ? '' : undefined}
                disabled={item.disabled}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(item)}
              >
                <span className="ui-command__option-copy">
                  <span className="ui-command__option-label">{item.label}</span>
                  {item.description ? (
                    <span className="ui-command__option-description">{item.description}</span>
                  ) : null}
                </span>
                {item.shortcut ? (
                  <span className="ui-command__shortcut">{item.shortcut}</span>
                ) : null}
              </button>
            </Fragment>
          ))}
          {filtered.length === 0 ? <p className="ui-command__empty">{emptyLabel}</p> : null}
        </div>
      </div>
    </dialog>
  );
}
