import { waitForOverlayExit } from '@neoverse-ui/overlay-runtime';
import { UiButton, UiContextMenu } from '@neoverse-ui/react';
import { useState } from 'react';
import type { FixtureCopy } from './fixture-copy';

export function ContextMenuFixture({
  copy,
  onSelectItem,
}: {
  copy: FixtureCopy;
  onSelectItem: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [point, setPoint] = useState({ x: 0, y: 0 });
  const [autoFocus, setAutoFocus] = useState(false);
  const [focusReturn, setFocusReturn] = useState<HTMLElement | null>(null);
  const [contextTheme, setContextTheme] = useState('system');
  const [showDetails, setShowDetails] = useState(true);
  const [bounded] = useState(() => new URLSearchParams(window.location.search).has('menu-bounds'));
  const [clearance, setClearance] = useState(116);
  const [peerOpen, setPeerOpen] = useState(false);
  const [peerPoint, setPeerPoint] = useState({ x: 0, y: 0 });
  const viewportInsets = bounded ? { left: 16, top: 24, right: 32, bottom: clearance } : undefined;

  return (
    <div data-react-adapter="UiContextMenu">
      <section
        data-context-menu-zone
        data-context-theme={contextTheme}
        aria-label={copy.contextMenu}
        className="rounded-control border border-subtle p-4 text-caption text-secondary"
        onContextMenu={(event) => {
          event.preventDefault();
          setPoint({ x: event.clientX, y: event.clientY });
          setFocusReturn(null);
          setAutoFocus(false);
          setOpen(true);
        }}
      >
        <p className="m-0">{copy.contextMenu}</p>
        <p className="m-0 mt-2">
          {copy.contextMenuTheme}: {contextTheme} · {copy.contextMenuDetails}:{' '}
          {showDetails ? 'on' : 'off'}
        </p>
        <UiButton
          className="mt-3"
          size="sm"
          variant="secondary"
          data-context-menu-keyboard
          onClick={(event) => {
            const trigger = event.currentTarget;
            const rect = trigger.getBoundingClientRect();
            setPoint({ x: rect.left, y: rect.bottom });
            setFocusReturn(trigger);
            setAutoFocus(true);
            setOpen(true);
          }}
        >
          {copy.contextMenuKeyboard}
        </UiButton>
      </section>

      <UiContextMenu
        open={open}
        ariaLabel={copy.contextMenu}
        point={point}
        viewportInsets={viewportInsets}
        data-overlay-context-menu
        autoFocus={autoFocus}
        focusReturn={focusReturn}
        entries={[
          { type: 'heading', id: 'edit', label: copy.contextMenuEdit },
          { id: 'copy', label: copy.contextMenuCopy, shortcut: 'Ctrl+C' },
          {
            id: 'details',
            label: copy.contextMenuDetails,
            selection: 'multiple',
            checked: showDetails,
          },
          { type: 'separator', id: 'sep' },
          { id: 'archive', label: copy.contextMenuArchive },
          {
            id: 'theme',
            label: copy.contextMenuTheme,
            children: ['light', 'dark', 'system'].map((value) => ({
              id: `theme:${value}`,
              label: value,
              group: 'theme',
              selection: 'single' as const,
              checked: contextTheme === value,
            })),
          },
          {
            id: 'locale',
            label: copy.contextMenuLanguage,
            children: [
              { id: 'locale:en', label: 'English' },
              { id: 'locale:zh', label: '中文' },
            ],
          },
          { type: 'separator', id: 'sep-danger' },
          { id: 'disabled', label: 'Disabled action', disabled: true },
          { id: 'remove', label: copy.contextMenuRemove, tone: 'danger' },
        ]}
        onOpenChange={setOpen}
        onSelect={async (item) => {
          if (item.id === 'details') setShowDetails((value) => !value);
          else if (item.id.startsWith('theme:')) {
            await waitForOverlayExit(document);
            setContextTheme(item.id.slice(6));
          } else onSelectItem(item.id);
        }}
      />
      {bounded && (
        <>
          <label className="text-caption">
            {copy.dock}: {clearance}px
            <input
              type="range"
              min="0"
              max="240"
              defaultValue={clearance}
              onInput={(event) => setClearance(event.currentTarget.valueAsNumber)}
              data-menu-clearance
            />
          </label>
          <section
            className="rounded-control border border-subtle p-4 text-caption"
            data-context-menu-peer
            aria-label={copy.contextMenuEdit}
            onContextMenu={(event) => {
              event.preventDefault();
              setPeerPoint({ x: event.clientX, y: event.clientY });
              setPeerOpen(true);
            }}
          >
            {copy.contextMenuEdit}
            <UiContextMenu
              open={peerOpen}
              ariaLabel={copy.contextMenuEdit}
              point={peerPoint}
              viewportInsets={viewportInsets}
              autoFocus={false}
              entries={[{ id: 'copy', label: copy.contextMenuCopy }]}
              data-context-menu-peer-panel
              onOpenChange={setPeerOpen}
              onSelect={(item) => onSelectItem(item.id)}
            />
          </section>
        </>
      )}
    </div>
  );
}
