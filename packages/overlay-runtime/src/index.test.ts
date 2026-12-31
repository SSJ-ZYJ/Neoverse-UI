import { expect, test } from 'bun:test';
import { createRect } from './image-preview-occlusion.js';
import {
  acquireNativeScrollbarHiding,
  createAnchoredTooltip,
  hideAnchoredOverlay,
  positionAnchoredOverlay,
  prefersNativeDocumentScrollbar,
  resolveOverlayViewportLayoutBounds,
  showAnchoredOverlay,
} from './index';

const viewport = { width: 1200, height: 800 };
const panelOptions = {
  gapVariable: '--gap',
  leftVariable: '--left',
  topVariable: '--top',
  fallbackOpenClass: 'open',
};
const panelStyle = {
  zoom: '1',
  scale: 'none',
  translate: 'none',
  transformOrigin: '0px 0px',
  getPropertyValue: () => '8px',
};

function layoutDocument(
  getComputedStyle: (element: HTMLElement) => object,
  layout = viewport,
  innerWidth = layout.width,
) {
  const document = Object.assign(new EventTarget(), {
    activeElement: null,
    documentElement: { clientWidth: layout.width, clientHeight: layout.height },
  });
  const view = Object.assign(new EventTarget(), {
    document,
    getComputedStyle,
    innerWidth,
    innerHeight: layout.height,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => undefined,
  });
  return Object.assign(document, { defaultView: view });
}

function fallbackPanel(document = layoutDocument(() => panelStyle), width = 200, height = 100) {
  const values = new Map<string, string>();
  const overlay = {
    ownerDocument: document,
    isConnected: true,
    parentElement: null,
    classList: fakeClassList(),
    offsetWidth: width,
    offsetHeight: height,
    dataset: {},
    style: { setProperty: (name: string, value: string) => values.set(name, value) },
    getBoundingClientRect: () => {
      const left = Number.parseFloat(values.get('--left') ?? '0');
      const top = Number.parseFloat(values.get('--top') ?? '0');
      return createRect(left, top, width, height);
    },
  } as unknown as HTMLElement;
  return { overlay, values };
}

test('submenus use viewport layout bounds when a fallback panel has a transformed containing block', () => {
  const zoom = 1.25;
  const style = {
    left: '63px',
    zoom: String(zoom),
    fontSize: '16px',
    scale: '0.96',
    translate: '0px 8px',
    transformOrigin: '64px 0px',
  };
  const panel = {
    ownerDocument: layoutDocument(() => style),
    parentElement: null,
    offsetWidth: 128,
    offsetHeight: 200,
    getBoundingClientRect: () => ({
      left: 207 + 64 * (1 - Number(style.scale)) * zoom,
      top: 497 + 8 * zoom,
    }),
  } as unknown as HTMLElement;
  expect(resolveOverlayViewportLayoutBounds(panel)).toEqual({
    left: 207,
    right: 367,
    top: 497,
    bottom: 747,
  });
});

test('fallback containing-block correction preserves its own entrance scale and translate', () => {
  const zoom = 1.5;
  const style = {
    ...panelStyle,
    zoom: String(zoom),
    scale: '0.97',
    translate: '0px 8px',
    transformOrigin: '200px 0px',
  };
  const { overlay, values } = fallbackPanel(
    layoutDocument(() => style),
    400,
    80,
  );
  overlay.classList.add('open');
  const layout = overlay.getBoundingClientRect;
  overlay.getBoundingClientRect = () => {
    const { left, top } = layout();
    const dy = Number.parseFloat(style.translate.split(' ')[1] ?? '0');
    return createRect(
      100 + (left + 200 * (1 - Number(style.scale))) * zoom,
      50 + (top + dy) * zoom,
      400 * zoom,
      80 * zoom,
    );
  };
  const trigger = { getBoundingClientRect: () => createRect(200, 100, 100, 40) } as HTMLElement;
  positionAnchoredOverlay({ ...panelOptions, trigger, overlay });
  expect(Number.parseFloat(values.get('--left') ?? '')).toBeCloseTo((200 - 100) / zoom);
  expect(Number.parseFloat(values.get('--top') ?? '')).toBeCloseTo((152 - 50) / zoom);
  style.scale = '1';
  style.translate = '0px';
  expect(overlay.getBoundingClientRect().left).toBeCloseTo(200);
  expect(overlay.getBoundingClientRect().top).toBeCloseTo(152);
});

test('clamps to the document viewport instead of its overflow and follows resizes', () => {
  const document = layoutDocument(() => panelStyle, { width: 800, height: 600 }, 838);
  const { overlay, values } = fallbackPanel(document);
  const trigger = { getBoundingClientRect: () => createRect(700, 100, 100, 40) } as HTMLElement;
  const options = { ...panelOptions, trigger, overlay };
  showAnchoredOverlay(options);
  try {
    expect(values.get('--left')).toBe('592px');
    expect(values.get('--top')).toBe('148px');
    document.documentElement.clientWidth = 750;
    document.defaultView.dispatchEvent(new Event('resize'));
    expect(values.get('--left')).toBe('542px');
  } finally {
    hideAnchoredOverlay(options);
  }
});

test('a tooltip flips at the scrollport edge and its pointer follows the zoomed trigger', () => {
  const document = layoutDocument(() => ({
    ...panelStyle,
    zoom: '1.25',
    overflowX: 'auto',
    overflowY: 'hidden',
  }));
  const scrollport = {
    parentElement: null,
    offsetWidth: 300,
    offsetHeight: 180,
    clientWidth: 296,
    clientHeight: 176,
    clientLeft: 2,
    clientTop: 2,
    getBoundingClientRect: () => ({ left: 100, top: 50, width: 300, height: 180 }),
  };
  const rect = { left: 350, right: 390, top: 60, bottom: 80, width: 40, height: 20 };
  const trigger = {
    ownerDocument: document,
    parentElement: scrollport,
    getBoundingClientRect: () => rect,
  } as unknown as HTMLElement;
  const { overlay, values } = fallbackPanel(document, 160, 32);
  overlay.classList.add('open');
  const layout = overlay.getBoundingClientRect;
  overlay.getBoundingClientRect = () => {
    const { left, top } = layout();
    return createRect(left * 1.25, top * 1.25, 200, 40);
  };
  let hidden = false;
  const options = {
    ...panelOptions,
    trigger,
    overlay,
    tooltip: {
      onHidden: () => {
        hidden = true;
      },
    },
  };
  positionAnchoredOverlay(options);
  expect(overlay.dataset.neoverseOverlaySide).toBe('bottom');
  expect(overlay.getBoundingClientRect().top).toBeCloseTo(90);
  expect(overlay.getBoundingClientRect().left).toBeCloseTo(188);
  expect(values.get('--neoverse-tooltip-max-width')).toBe('220.8px');
  expect(values.get('--neoverse-tooltip-anchor-x')).toBe('145.6px');

  Object.assign(rect, { left: 105, right: 145, top: 170, bottom: 190 });
  positionAnchoredOverlay(options);
  expect(overlay.dataset.neoverseOverlaySide).toBe('top');
  expect(overlay.getBoundingClientRect().top).toBeCloseTo(120);
  expect(overlay.getBoundingClientRect().left).toBeCloseTo(112);
  expect(values.get('--neoverse-tooltip-anchor-x')).toBe('10.4px');
  expect(hidden).toBe(false);

  Object.assign(rect, { left: 40, right: 80 });
  positionAnchoredOverlay(options);
  expect(hidden).toBe(true);
});

test('late blur and pointer leave cannot dismiss a different focused tooltip', () => {
  const state: { active: HTMLElement | null } = { active: null };
  const tooltip = createAnchoredTooltip('hint', (update) => {
    state.active = update(state.active);
  });
  const document = { activeElement: null as HTMLElement | null };
  const first = { ownerDocument: document, matches: () => false } as unknown as HTMLElement;
  const second = { ownerDocument: document, matches: () => false } as unknown as HTMLElement;
  tooltip.show({ currentTarget: first, pointerType: 'touch' });
  expect(state.active).toBeNull();
  tooltip.show({ currentTarget: first, pointerType: 'mouse' });
  expect(state.active).toBe(first);
  document.activeElement = second;
  tooltip.show({ currentTarget: second });
  tooltip.blur({ currentTarget: first });
  tooltip.leave({ currentTarget: second });
  expect(state.active).toBe(second);
  document.activeElement = null;
  tooltip.blur({ currentTarget: second });
  expect(state.active).toBeNull();
});

test('positions a cursor menu and flips or clamps it near viewport edges', () => {
  const { overlay, values } = fallbackPanel();
  overlay.classList.add('open');
  for (const [x, y, left, top, side] of [
    [240, 160, 240, 168, 'bottom'],
    [240, 760, 240, 652, 'top'],
    [1180, 100, 992, 108, 'bottom'],
  ] as const) {
    values.clear();
    positionAnchoredOverlay({ ...panelOptions, overlay, point: { x, y } });
    expect(values.get('--left')).toBe(`${left}px`);
    expect(values.get('--top')).toBe(`${top}px`);
    expect(overlay.dataset.neoverseOverlaySide).toBe(side);
  }
});

function fakeClassList() {
  const values = new Set<string>();
  return {
    add: (name: string) => values.add(name),
    contains: (name: string) => values.has(name),
    remove: (name: string) => values.delete(name),
  };
}

test('Firefox without a scroll timeline keeps its native document rail', () => {
  expect(prefersNativeDocumentScrollbar('Mozilla/5.0 Gecko/20100101 Firefox/135.0')).toBe(true);
  expect(prefersNativeDocumentScrollbar('Mozilla/5.0 (Android 14) Gecko/135.0 Firefox/135.0')).toBe(
    true,
  );
});

test('document scrollbar distinguishes mobile hosts from standalone and unknown browsers', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 Mobile/15E148';
  expect(prefersNativeDocumentScrollbar(ios)).toBe(true);
  for (const browser of ['Safari', 'CriOS', 'FxiOS', 'EdgiOS', 'MQQBrowser']) {
    expect(prefersNativeDocumentScrollbar(`${ios} ${browser}/17`)).toBe(false);
  }
  const android = 'Mozilla/5.0 (Linux; Android 14; wv) Chrome/121 Mobile Safari/537.36';
  expect(prefersNativeDocumentScrollbar(android)).toBe(true);
  expect(prefersNativeDocumentScrollbar(android.replace('; wv', ''))).toBe(false);
  expect(prefersNativeDocumentScrollbar('CustomHost/1')).toBe(false);
  for (const app of [
    'MicroMessenger',
    'QQ',
    'wxwork',
    'aweme',
    'Douyin',
    'Kwai',
    'Kuaishou',
    'XiaoHongShu',
    'BiliApp',
    'bilibili',
    'Weibo',
    'ZhihuHybrid',
    'AlipayClient',
    'DingTalk',
    'Lark',
    'Feishu',
  ]) {
    expect(prefersNativeDocumentScrollbar(`${ios} MQQBrowser/14 ${app}/8`)).toBe(true);
  }
});

test('only the last scrollbar owner restores the original document classes', () => {
  const documentElement = { classList: fakeClassList() };
  const body = { classList: fakeClassList() };
  const marker = 'ui-scrollbar-target';
  body.classList.add(marker);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { documentElement, body },
  });
  try {
    const first = acquireNativeScrollbarHiding();
    const second = acquireNativeScrollbarHiding();
    first();
    first();
    expect(documentElement.classList.contains(marker)).toBe(true);
    second();
    expect(documentElement.classList.contains(marker)).toBe(false);
    expect(body.classList.contains(marker)).toBe(true);
  } finally {
    if (original) Object.defineProperty(globalThis, 'document', original);
    else Reflect.deleteProperty(globalThis, 'document');
  }
});

for (const close of ['manual', 'return to owner', 'light dismiss']) {
  test(`closing an overlay handles focus for ${close}`, () => {
    const document: { activeElement: unknown } = { activeElement: null };
    const owner = {
      isConnected: true,
      focus() {
        document.activeElement = owner;
      },
    } as HTMLElement;
    const focused = {
      focus() {
        document.activeElement = focused;
      },
      blur() {
        document.activeElement = null;
      },
    };
    focused.focus();
    const overlay = {
      ownerDocument: document,
      contains: (node: unknown) => node === focused,
      classList: fakeClassList(),
    } as unknown as HTMLElement;
    hideAnchoredOverlay({
      overlay,
      fallbackOpenClass: 'open',
      manual: close !== 'light dismiss',
      ...(close === 'return to owner' ? { focusReturn: owner } : {}),
    });
    const expected = close === 'manual' ? null : close === 'return to owner' ? owner : focused;
    expect(document.activeElement).toBe(expected);
  });
}

test('native popovers ignore ancestor scale but inherit zoom for position and width', () => {
  const values = new Map<string, string>();
  const stage = { parentElement: null };
  const stageStyle = { zoom: '1', scale: '0.38' };
  const trigger = {
    parentElement: stage,
    getBoundingClientRect: () => createRect(585.5, 320, 48, 32),
  } as unknown as HTMLElement;
  const overlay = {
    ownerDocument: layoutDocument((element) => (element === stage ? stageStyle : panelStyle)),
    parentElement: stage,
    showPopover: () => undefined,
    hidePopover: () => undefined,
    hasAttribute: (name: string) => name === 'popover',
    matches: (selector: string) => selector === ':popover-open',
    offsetWidth: 160,
    offsetHeight: 120,
    dataset: {},
    style: { setProperty: (name: string, value: string) => values.set(name, value) },
  } as unknown as HTMLElement;

  for (const [zoom, left, top, width] of [
    ['1', 585.5, 360, 48],
    ['2', 292.75, 184, 24],
  ] as const) {
    values.clear();
    stageStyle.zoom = zoom;
    positionAnchoredOverlay({
      ...panelOptions,
      trigger,
      overlay,
      inlineSizeVariable: '--inline',
      matchTriggerWidth: true,
    });
    expect(values.get('--left')).toBe(`${left}px`);
    expect(values.get('--top')).toBe(`${top}px`);
    expect(values.get('--inline')).toBe(`${width}px`);
  }
});
