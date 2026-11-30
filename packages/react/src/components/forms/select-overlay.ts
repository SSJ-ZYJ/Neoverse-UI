import {
  type AnchoredOverlayOptions,
  focusElement,
  hideAnchoredOverlay,
  showAnchoredOverlay,
} from '@neoverse-ui/overlay-runtime';

// Keyboard entry resumes on the selected option and falls back to the first or
// last enabled one. The panel stays mounted in the document layer, so focus is
// resolved from the panel rather than from the surrounding details element.
export function focusSelectKeyboardTarget(panel: HTMLElement, key: string, attempt = 0) {
  const enabled = panel.querySelectorAll<HTMLButtonElement>('.ui-select__option:not(:disabled)');
  const selectedOption = panel.querySelector<HTMLButtonElement>(
    '.ui-select__option[aria-selected="true"]:not(:disabled)',
  );
  const target = selectedOption ?? (key === 'ArrowDown' ? enabled[0] : enabled[enabled.length - 1]);
  if (target === undefined) return;
  focusElement(target, { modality: 'keyboard' });
  if (
    document.activeElement === target ||
    !panel.classList.contains('ui-overlay-panel--fallback-open') ||
    attempt >= 6
  )
    return;
  requestAnimationFrame(() => {
    focusSelectKeyboardTarget(panel, key, attempt + 1);
  });
}

function selectOverlayOptions(
  details: HTMLDetailsElement,
  panel: HTMLElement,
): AnchoredOverlayOptions | undefined {
  const trigger = details.querySelector<HTMLElement>('.ui-select');
  if (trigger === null) return undefined;

  return {
    trigger,
    overlay: panel,
    gapVariable: '--neoverse-select-popover-gap',
    leftVariable: '--neoverse-select-popover-left',
    topVariable: '--neoverse-select-popover-top',
    inlineSizeVariable: '--neoverse-select-popover-inline-size',
    matchTriggerWidth: true,
    fallbackOpenClass: 'ui-overlay-panel--fallback-open',
    manual: true,
    topLayer: false,
    onDismiss: () => {
      details.open = false;
    },
  };
}

export function openSelectPopover(details: HTMLDetailsElement, panel: HTMLElement | null) {
  if (panel === null) return;
  const options = selectOverlayOptions(details, panel);
  if (options !== undefined) showAnchoredOverlay(options);
}

export function closeSelectPopover(details: HTMLDetailsElement, panel: HTMLElement | null) {
  if (panel === null) return;
  const options = selectOverlayOptions(details, panel);
  if (options !== undefined) hideAnchoredOverlay(options);
}
