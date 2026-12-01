import { getSurfaceClass } from '@neoverse-ui/tokens';
import {
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';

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
  const [activeIndex, setActiveIndex] = useState(-1);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const closing = useRef(false);
  const listboxId = `${useId()}-command-listbox`;

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (term === '') return [...items];
    return items.filter((item) =>
      [item.label, item.description ?? '', item.group ?? '', ...(item.keywords ?? [])]
        .join(' ')
        .toLocaleLowerCase()
        .includes(term),
    );
  }, [items, query]);
  const groups = useMemo(() => {
    const result: Array<{ name: string; items: Array<{ item: UiCommandItem; index: number }> }> =
      [];
    filtered.forEach((item, index) => {
      const name = item.group ?? '';
      let group = result.at(-1);
      if (group === undefined || group.name !== name) {
        group = { name, items: [] };
        result.push(group);
      }
      group.items.push({ item, index });
    });
    return result;
  }, [filtered]);
  const activeId = activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined;

  function setOpen(value: boolean) {
    if (open === undefined) setInternalOpen(value);
    onOpenChange?.(value);
  }

  function requestClose() {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    else dialog?.removeAttribute('open');
  }

  function onNativeClose() {
    if (closing.current) {
      closing.current = false;
      return;
    }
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

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (resolvedOpen) {
      closing.current = false;
      setQuery('');
      setActiveIndex(items.findIndex((item) => !item.disabled));
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    } else if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }, [resolvedOpen, items]);

  useEffect(
    () => () => {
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
      <div className={mergeClassNames('ui-command__panel', getSurfaceClass('auto', 'overlay'))}>
        <div className="ui-command__search">
          <svg className="ui-command__search-glyph" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6" />
            <path d="m16 16 4 4" />
          </svg>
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
              setQuery(event.currentTarget.value);
              setActiveIndex(firstEnabled(-1, 1));
            }}
            onKeyDown={onKeyDown}
          />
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

        <div id={listboxId} className="ui-command__list" role="listbox">
          {groups.map((group) => (
            <div key={`${group.name}-${group.items[0]?.index ?? 0}`} className="ui-command__group">
              {group.name ? (
                <div className="ui-command__group-label" aria-hidden="true">
                  {group.name}
                </div>
              ) : null}
              {group.items.map((entry) => (
                <button
                  key={entry.item.id}
                  id={`${listboxId}-option-${entry.index}`}
                  className="ui-command__option"
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={entry.index === activeIndex}
                  data-active={entry.index === activeIndex ? '' : undefined}
                  disabled={entry.item.disabled}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => select(entry.item)}
                >
                  <span className="ui-command__option-copy">
                    <span className="ui-command__option-label">{entry.item.label}</span>
                    {entry.item.description ? (
                      <span className="ui-command__option-description">
                        {entry.item.description}
                      </span>
                    ) : null}
                  </span>
                  {entry.item.shortcut ? (
                    <span className="ui-command__shortcut">{entry.item.shortcut}</span>
                  ) : null}
                </button>
              ))}
            </div>
          ))}
          {filtered.length === 0 ? <p className="ui-command__empty">{emptyLabel}</p> : null}
        </div>
      </div>
    </dialog>
  );
}
