import {
  bridgeAnchoredPortalScope,
  installAnchoredPortalTabOrder,
} from '@neoverse-ui/overlay-runtime';
import { cssVariables } from '@neoverse-ui/tokens';
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

const inheritedProperties = [
  ...Object.values(cssVariables.components.overlay),
  ...Object.values(cssVariables.components.formControl),
  ...Object.values(cssVariables.components.combobox),
  ...Object.values(cssVariables.components.multiselect),
  ...Object.values(cssVariables.components.datePicker),
];

/** Mounts a form panel at the document layer with the invocation's material and tokens. */
export function useFormOverlayPortal<T extends HTMLElement>(panel: RefObject<T | null>) {
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const portalHost = useRef<HTMLDivElement | null>(null);
  const binding = useRef<(() => void) | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: The panel ref is mounted once.
  useLayoutEffect(() => {
    setPortalTarget(panel.current?.ownerDocument.body ?? document.body);
  }, []);

  function release() {
    binding.current?.();
    binding.current = null;
  }

  function bind(trigger: HTMLElement | null, tabOrder = false, onTabOut?: () => void) {
    release();
    const host = portalHost.current;
    const overlay = panel.current;
    if (host === null || trigger === null || overlay === null) return;
    if (trigger.closest('dialog[open], .ui-drawer__host[data-open="true"]') !== null) {
      overlay.style.setProperty(
        '--neoverse-overlay-layer',
        'calc(var(--neoverse-layout-layer-modal) + 1)',
      );
    }
    const stopBridge = bridgeAnchoredPortalScope(trigger, host, inheritedProperties);
    const stopTabOrder =
      tabOrder && onTabOut !== undefined
        ? installAnchoredPortalTabOrder(trigger, overlay, onTabOut)
        : undefined;
    binding.current = () => {
      stopBridge?.();
      stopTabOrder?.();
    };
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: The binding is released once on unmount.
  useEffect(() => release, []);

  return { portalTarget, portalHost, bind, release };
}
