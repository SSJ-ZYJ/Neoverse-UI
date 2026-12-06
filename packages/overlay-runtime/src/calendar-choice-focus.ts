import { focusElement } from './anchored-overlay/focus-modality.js';

function focusChoice(container: HTMLElement, button: HTMLButtonElement) {
  focusElement(button);
  const option = button.getBoundingClientRect();
  const viewport = container.getBoundingClientRect();
  if (option.top < viewport.top) container.scrollTop += option.top - viewport.top;
  if (option.bottom > viewport.bottom) container.scrollTop += option.bottom - viewport.bottom;
}

export function focusCalendarChoice(container: HTMLElement | null) {
  if (!container) return;
  const choice = container.querySelector<HTMLButtonElement>('[tabindex="0"]');
  if (choice) focusChoice(container, choice);
}

export function navigateCalendarChoices(event: KeyboardEvent, container: HTMLElement) {
  const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
  const target = event.target as HTMLButtonElement | null;
  const current = target ? buttons.indexOf(target) : -1;
  if (current < 0) return;
  const style = container.ownerDocument.defaultView?.getComputedStyle(container);
  const columns = Number(style?.getPropertyValue('--neoverse-date-picker-choice-columns')) || 4;
  const inline = style?.direction === 'rtl' ? -1 : 1;
  const moves: Record<string, number> = {
    ArrowLeft: -inline,
    ArrowRight: inline,
    ArrowUp: -columns,
    ArrowDown: columns,
    Home: -1,
    End: 1,
  };
  const step = moves[event.key];
  if (step === undefined) return;
  event.preventDefault();
  let index = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : current + step;
  const delta = event.key === 'Home' ? 1 : event.key === 'End' ? -1 : step;
  while (index >= 0 && index < buttons.length) {
    const next = buttons[index];
    if (next && !next.disabled) {
      for (const button of buttons) button.tabIndex = button === next ? 0 : -1;
      focusChoice(container, next);
      break;
    }
    index += delta;
  }
}
