import { expect, test } from 'bun:test';
import { installDismiss } from './anchored-overlay/light-dismiss';
import { positionAnchoredOverlay } from './anchored-overlay/positioning';
import { overlayScrollHandler } from './anchored-overlay/tracking';
import type { AnchoredOverlayOptions } from './anchored-overlay/types';

function menuDocument() {
  const document = Object.assign(new EventTarget(), {
    documentElement: { clientWidth: 390, clientHeight: 440 },
  });
  const view = Object.assign(new EventTarget(), {
    document,
    innerWidth: 420,
    innerHeight: 440,
    getComputedStyle: () => ({
      zoom: '1.25',
      transformOrigin: '0px 0px',
      getPropertyValue: () => '8px',
    }),
  });
  return Object.assign(document, { defaultView: view }) as unknown as Document;
}

function menu(ownerDocument: Document) {
  const values = new Map<string, string>();
  const overlay = {
    ownerDocument,
    dataset: {},
    parentElement: null,
    offsetWidth: 120,
    offsetHeight: 80,
    classList: { contains: () => true },
    style: {
      setProperty: (name: string, value: string) => values.set(name, value),
      removeProperty: (name: string) => values.delete(name),
    },
    getBoundingClientRect: () => ({
      left: Number.parseFloat(values.get('--left') ?? '0') * 1.25,
      top: Number.parseFloat(values.get('--top') ?? '0') * 1.25,
    }),
  } as unknown as HTMLElement;
  const options: AnchoredOverlayOptions = {
    overlay,
    manual: true,
    point: { x: 380, y: 245 },
    contextMenu: { viewportInsets: { top: 20, right: 30, bottom: 100, left: 15 } },
    leftVariable: '--left',
    topVariable: '--top',
    gapVariable: '--gap',
    fallbackOpenClass: 'open',
  };
  return { options, values };
}

test('a zoomed menu flips above reserved chrome and releases the bounds when removed', () => {
  const { options, values } = menu(menuDocument());
  positionAnchoredOverlay(options);
  expect(options.overlay.dataset.neoverseOverlaySide).toBe('top');
  expect(values.get('--left')).toBe('160px');
  expect(values.get('--top')).toBe('108px');
  expect(values.get('--neoverse-context-menu-top')).toBe('24px');
  expect(values.get('--neoverse-context-menu-left')).toBe('20px');
  options.contextMenu = {};
  positionAnchoredOverlay(options);
  expect(options.overlay.dataset.neoverseOverlaySide).toBe('bottom');
  expect(values.get('--left')).toBe('184px');
  expect(values.get('--top')).toBe('204px');
  expect([...values.keys()].some((key) => key.startsWith('--neoverse-context-menu-'))).toBe(false);
});

test('a scrolling menu holds its edge still without measuring its anchor again', () => {
  const { options, values } = menu(menuDocument());
  const { overlay } = options;
  const offset = '--neoverse-overlay-scroll-offset';
  Object.assign(overlay, { scrollLeft: -4, scrollTop: 12.5 });
  let placements = 0;
  const scroll = overlayScrollHandler(overlay, () => {
    placements += 1;
  });
  expect(values.get(offset)).toBe('-4px 12.5px');
  const event = new Event('scroll');
  Object.defineProperty(event, 'target', { value: overlay });
  overlay.scrollTop = 64;
  scroll(event);
  expect(values.get(offset)).toBe('-4px 64px');
  overlay.scrollTop = 0;
  overlay.scrollLeft = 0;
  scroll(event);
  expect(values.get(offset)).toBe('');
  expect(placements).toBe(0);
  scroll(new Event('scroll'));
  expect(placements).toBe(1);
});

test('a peer replaces only the context menu in its document without returning focus', () => {
  const document = menuDocument();
  const first = menu(document).options;
  const peer = menu(document).options;
  const independent = menu(menuDocument()).options;
  const other = menu(document).options;
  delete other.contextMenu;
  const hidden: HTMLElement[] = [];
  const dismissals: string[] = [];
  const hide = (options: AnchoredOverlayOptions) => {
    hidden.push(options.overlay);
    expect(options.focusReturn).toBeUndefined();
    expect(options.previousFocus).toBeUndefined();
  };
  first.focusReturn = first.overlay;
  first.previousFocus = () => first.overlay;
  first.onDismiss = (reason) => dismissals.push(reason);
  const stops = [first, independent, other, peer].map((options) => installDismiss(options, hide));
  try {
    expect(hidden).toEqual([first.overlay]);
    expect(dismissals).toEqual(['outside']);
  } finally {
    for (const stop of stops) stop();
  }
});
