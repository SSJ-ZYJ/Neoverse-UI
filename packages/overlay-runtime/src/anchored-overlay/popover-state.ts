export function supportsPopover(element: HTMLElement): boolean {
  return (
    typeof element.showPopover === 'function' &&
    typeof element.hidePopover === 'function' &&
    element.hasAttribute('popover')
  );
}

export function isOverlayOpen(element: HTMLElement, fallbackOpenClass: string): boolean {
  if (!supportsPopover(element)) return element.classList.contains(fallbackOpenClass);
  return element.matches(':popover-open') && !element.hasAttribute('data-neoverse-overlay-exit');
}
