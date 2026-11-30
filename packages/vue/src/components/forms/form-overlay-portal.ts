import {
  bridgeAnchoredPortalScope,
  installAnchoredPortalTabOrder,
} from '@neoverse-ui/overlay-runtime';
import { cssVariables } from '@neoverse-ui/tokens';
import { onBeforeUnmount, onMounted, type Ref, ref, shallowRef } from 'vue';

const inheritedProperties = [
  ...Object.values(cssVariables.components.overlay),
  ...Object.values(cssVariables.components.formControl),
  ...Object.values(cssVariables.components.combobox),
  ...Object.values(cssVariables.components.multiselect),
  ...Object.values(cssVariables.components.datePicker),
];

/** Mounts a form panel at the document layer with the invocation's material and tokens. */
export function useFormOverlayPortal<T extends HTMLElement>(panel: Ref<T | null>) {
  const portalHost = ref<HTMLDivElement | null>(null);
  const portalTarget = shallowRef<HTMLElement | null>(null);
  let cleanup: (() => void) | undefined;

  onMounted(() => {
    portalTarget.value = document.body;
  });

  function release() {
    cleanup?.();
    cleanup = undefined;
  }

  function bind(
    trigger: HTMLElement | undefined,
    tabOrder = false,
    onTabOut: () => void = () => undefined,
  ) {
    release();
    const host = portalHost.value;
    const overlay = panel.value;
    if (host === null || trigger === undefined || overlay === null) return;
    if (trigger.closest('dialog[open], .ui-drawer__host[data-open="true"]') !== null) {
      overlay.style.setProperty(
        '--neoverse-overlay-layer',
        'calc(var(--neoverse-layout-layer-modal) + 1)',
      );
    }
    const stopBridge = bridgeAnchoredPortalScope(trigger, host, inheritedProperties);
    const stopTabOrder = tabOrder
      ? installAnchoredPortalTabOrder(trigger, overlay, onTabOut)
      : undefined;
    cleanup = () => {
      stopBridge?.();
      stopTabOrder?.();
    };
  }

  onBeforeUnmount(release);

  return { portalHost, portalTarget, bind, release };
}
