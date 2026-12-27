import {
  type AnchoredOverlayOptions,
  bridgePortalMaterialScope,
  focusElement,
  hideAnchoredOverlay,
  installFocusModality,
  isOverlayOpen,
  type OverlayPoint,
  type OverlayViewportInsets,
  positionAnchoredOverlay,
  showAnchoredOverlay,
  showContextSubmenu,
  stopOverlayTracking,
} from '@neoverse-ui/overlay-runtime';
import {
  type KeyboardEvent,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  isContextMenuItem,
  type UiContextMenuEntry,
  type UiContextMenuItem,
} from './context-menu-types.js';

interface UseContextMenuOptions {
  entries: readonly UiContextMenuEntry[];
  open: boolean;
  point: OverlayPoint | undefined;
  viewportInsets: OverlayViewportInsets | undefined;
  focusReturn: HTMLElement | null | undefined;
  autoFocus: boolean;
  onOpenChange: ((open: boolean) => void) | undefined;
  onSelect: ((item: UiContextMenuItem) => void) | undefined;
}

/** Coordinates React ContextMenu top-layer visibility, submenu column positioning and keyboard navigation. */
export function useContextMenu({
  entries,
  open,
  point,
  viewportInsets,
  focusReturn,
  autoFocus,
  onOpenChange,
  onSelect,
}: UseContextMenuOptions) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const submenuRef = useRef<HTMLDivElement | null>(null);
  // Render fallback panels outside clipped or transformed consumer surfaces.
  // Resolve the host after mount so server rendering and hydration agree.
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  useEffect(() => setPortalHost(document.body), []);
  const restoreTarget = useRef<HTMLElement | null>(null);
  const contextMenu = useRef({ viewportInsets });
  const requestOpen = useRef(onOpenChange);
  const x = point?.x;
  const y = point?.y;
  useLayoutEffect(() => {
    requestOpen.current = onOpenChange;
  }, [onOpenChange]);
  const ignoreNativeClose = useRef(false);
  const lastPoint = useRef<OverlayPoint | undefined>(undefined);
  const panelId = useId();
  const submenuId = useId();
  const [submenuState, setSubmenuState] = useState<{
    item: UiContextMenuItem;
    open: boolean;
  } | null>(null);
  const openSubmenu = submenuState?.open ? submenuState.item : null;
  // Pointer movement and click can arrive before React commits the next render.
  const submenuEntryId = useRef<string | null>(null);
  const pendingSubmenu = useRef<{ opener: HTMLElement; moveFocus: boolean } | null>(null);

  const rowsOf = useCallback(
    (root: HTMLElement | null) =>
      Array.from(
        root?.querySelectorAll<HTMLButtonElement>('.ui-context-menu__item:not(:disabled)') ?? [],
      ),
    [],
  );

  const enabledItems = useCallback(() => rowsOf(panelRef.current), [rowsOf]);

  const closeSubmenuPopover = useCallback(() => {
    if (submenuEntryId.current === null) return;
    submenuEntryId.current = null;
    pendingSubmenu.current = null;
    setSubmenuState((state) => (state === null ? null : { item: state.item, open: false }));
    const submenu = submenuRef.current;
    if (!submenu) return;
    hideAnchoredOverlay({ overlay: submenu, fallbackOpenClass: 'ui-context-menu__submenu--open' });
  }, []);

  const resolveOptions = useCallback((): AnchoredOverlayOptions | undefined => {
    const overlay = panelRef.current;
    if (overlay === null) return undefined;

    return {
      ...(x === undefined || y === undefined ? {} : { point: { x, y } }),
      ...(focusReturn === undefined || focusReturn === null ? {} : { focusReturn }),
      previousFocus: () => restoreTarget.current,
      contextMenu: contextMenu.current,
      overlay,
      gapVariable: '--neoverse-overlay-gap',
      leftVariable: '--neoverse-overlay-left',
      topVariable: '--neoverse-overlay-top',
      placement: 'auto',
      fallbackOpenClass: 'ui-overlay-panel--fallback-open',
      manual: true,
      containedElements: () => [submenuRef.current],
      onDismiss: () => {
        closeSubmenuPopover();
        requestOpen.current?.(false);
      },
    };
  }, [closeSubmenuPopover, focusReturn, x, y]);

  useLayoutEffect(() => {
    if (contextMenu.current.viewportInsets === viewportInsets) return;
    contextMenu.current.viewportInsets = viewportInsets;
    const options = resolveOptions();
    if (open && options) positionAnchoredOverlay(options);
  }, [open, resolveOptions, viewportInsets]);

  const enterSubmenu = useCallback(
    (item: UiContextMenuItem, opener: HTMLElement, moveFocus = true) => {
      if (item.disabled || !item.children?.length) return;
      if (submenuEntryId.current === item.id) {
        if (moveFocus) focusElement(rowsOf(submenuRef.current)[0], { preventScroll: false });
        return;
      }
      submenuEntryId.current = item.id;
      pendingSubmenu.current = { opener, moveFocus };
      setSubmenuState({ item, open: true });
    },
    [rowsOf],
  );

  useEffect(() => {
    installFocusModality(document);
  }, []);

  useLayoutEffect(() => {
    if (submenuState === null) return;
    const panel = panelRef.current;
    const submenu = submenuRef.current;
    if (panel === null || submenu === null) return;
    return bridgePortalMaterialScope(panel, submenu);
  }, [submenuState]);

  useLayoutEffect(() => {
    if (openSubmenu === null) return;
    const pending = pendingSubmenu.current;
    const panel = panelRef.current;
    const submenu = submenuRef.current;
    if (pending === null || panel === null || submenu === null) return;
    pendingSubmenu.current = null;

    showContextSubmenu(panel, submenu, pending.opener, contextMenu.current);
    if (pending.moveFocus) focusElement(rowsOf(submenu)[0], { preventScroll: false });
    return () => stopOverlayTracking(submenu);
  }, [openSubmenu, rowsOf]);

  const onItemPointerMove = (item: UiContextMenuItem, target: HTMLButtonElement) => {
    if (item.disabled) return;
    if (item.children?.length) {
      if (submenuEntryId.current === item.id) return;
      enterSubmenu(item, target, false);
      return;
    }
    closeSubmenuPopover();
  };

  const leaveSubmenu = useCallback(() => {
    const openerId = openSubmenu?.id;
    closeSubmenuPopover();
    requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel || !isOverlayOpen(panel, 'ui-overlay-panel--fallback-open')) return;
      const row = enabledItems().find((element) => element.dataset.entryId === openerId);
      focusElement(row ?? enabledItems()[0], { preventScroll: false });
    });
  }, [closeSubmenuPopover, enabledItems, openSubmenu]);

  useLayoutEffect(() => {
    const options = portalHost === null ? undefined : resolveOptions();
    if (options === undefined) return;
    if (open) {
      const opening = !isOverlayOpen(options.overlay, options.fallbackOpenClass);
      const previous = lastPoint.current;
      lastPoint.current = options.point;
      if (opening) {
        restoreTarget.current = focusReturn ?? (document.activeElement as HTMLElement | null);
      } else if (previous?.x !== options.point?.x || previous?.y !== options.point?.y) {
        closeSubmenuPopover();
      }
      showAnchoredOverlay(options);
      const side = options.overlay.dataset.neoverseOverlaySide;
      options.overlay.setAttribute(
        'data-neoverse-motion-origin',
        side === 'top' ? 'bottom' : 'top',
      );
      // A later frame could steal focus back from a row or submenu entered immediately.
      if (opening && autoFocus) focusElement(enabledItems()[0], { preventScroll: false });
      return () => stopOverlayTracking(options.overlay);
    }
    if (isOverlayOpen(options.overlay, 'ui-overlay-panel--fallback-open')) {
      ignoreNativeClose.current = true;
    }
    closeSubmenuPopover();
    hideAnchoredOverlay(options);
    return () => stopOverlayTracking(options.overlay);
  }, [autoFocus, closeSubmenuPopover, enabledItems, focusReturn, open, portalHost, resolveOptions]);

  const onPanelToggle = (event: SyntheticEvent<HTMLDivElement>) => {
    const panel = event.currentTarget;
    const newState = (event.nativeEvent as Event & { newState?: 'open' | 'closed' }).newState;
    if (newState === 'open') {
      ignoreNativeClose.current = false;
      return;
    }
    if (newState === 'closed' && ignoreNativeClose.current) {
      ignoreNativeClose.current = false;
      return;
    }
    if (isOverlayOpen(panel, 'ui-overlay-panel--fallback-open')) return;
    stopOverlayTracking(panel);
    if (open) onOpenChange?.(false);
  };

  const closeAndRestoreFocus = useCallback(() => {
    onOpenChange?.(false);
    const target = focusReturn ?? restoreTarget.current;
    requestAnimationFrame(() => {
      if (target?.isConnected) focusElement(target);
      restoreTarget.current = null;
    });
  }, [focusReturn, onOpenChange]);

  const selectItem = (item: UiContextMenuItem) => {
    if (item.disabled) return;
    onSelect?.(item);
    closeAndRestoreFocus();
  };

  useEffect(() => {
    if (!open) return;
    const onDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Tab') {
        const panel = panelRef.current;
        const submenu = submenuRef.current;
        const target = event.target;
        const active = document.activeElement;
        const insideMenu =
          (target instanceof Node && (panel?.contains(target) || submenu?.contains(target))) ||
          panel?.contains(active) ||
          submenu?.contains(active);
        if (insideMenu) {
          event.preventDefault();
          closeAndRestoreFocus();
        } else {
          onOpenChange?.(false);
        }
        return;
      }

      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const panel = panelRef.current;
      if (panel === null) return;
      const target = event.target;
      if (
        target instanceof Node &&
        (panel.contains(target) || submenuRef.current?.contains(target))
      ) {
        return;
      }
      const rows = openSubmenu === null ? enabledItems() : rowsOf(submenuRef.current);
      if (rows.length === 0) return;
      event.preventDefault();
      focusElement(event.key === 'ArrowDown' ? rows[0] : rows.at(-1), {
        modality: 'keyboard',
        preventScroll: false,
      });
    };
    document.addEventListener('keydown', onDocumentKeyDown);
    return () => document.removeEventListener('keydown', onDocumentKeyDown);
  }, [closeAndRestoreFocus, enabledItems, onOpenChange, open, openSubmenu, rowsOf]);

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const inSubmenu = openSubmenu !== null;
    const menuItems = inSubmenu ? rowsOf(submenuRef.current) : enabledItems();
    if (!(event.target instanceof HTMLButtonElement)) {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      if (menuItems.length === 0) return;
      event.preventDefault();
      focusElement(event.key === 'ArrowDown' ? menuItems[0] : menuItems.at(-1), {
        modality: 'keyboard',
        preventScroll: false,
      });
      return;
    }
    const current = event.target;

    if (event.key === 'ArrowRight' && !inSubmenu) {
      const item = entries.find(
        (entry): entry is UiContextMenuItem =>
          isContextMenuItem(entry) && entry.id === current.dataset.entryId,
      );
      if (item?.children?.length) {
        event.preventDefault();
        enterSubmenu(item, current);
      }
      return;
    }

    if (event.key === 'ArrowLeft' && inSubmenu) {
      event.preventDefault();
      leaveSubmenu();
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const index = menuItems.indexOf(current);
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      focusElement(menuItems[(index + direction + menuItems.length) % menuItems.length], {
        modality: 'keyboard',
        preventScroll: false,
      });
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      focusElement(event.key === 'Home' ? menuItems[0] : menuItems.at(-1), {
        modality: 'keyboard',
        preventScroll: false,
      });
    }
  };

  return {
    panelRef,
    submenuRef,
    portalHost,
    panelId,
    submenuId,
    openSubmenu,
    submenuContent: submenuState?.item,
    enterSubmenu,
    onItemPointerMove,
    onPanelToggle,
    selectItem,
    onMenuKeyDown,
  };
}
