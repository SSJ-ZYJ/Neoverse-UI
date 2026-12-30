import { afterEach, beforeEach, type Mock, onTestFinished, vi } from 'vitest';
import {
  createGlassRenderer,
  type GlassRenderer,
  type GlassRendererOptions,
  glassRendererAttribute,
} from '../index';
import { createFakeGl, installCanvasContext } from './fake-webgl.test-support';

export const setRect = (element: HTMLElement, rect: Partial<DOMRect>): void => {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    bottom: (rect.top ?? 0) + (rect.height ?? 120),
    height: rect.height ?? 120,
    left: rect.left ?? 0,
    right: (rect.left ?? 0) + (rect.width ?? 240),
    top: rect.top ?? 0,
    width: rect.width ?? 240,
    x: rect.left ?? 0,
    y: rect.top ?? 0,
    toJSON: () => ({}),
  });
};

export function addBox<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  rect: Partial<DOMRect>,
  className = '',
  parent: HTMLElement = document.body,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  setRect(element, rect);
  parent.append(element);
  return element;
}

export const addGlass = (rect: Partial<DOMRect> = {}, parent: HTMLElement = document.body) =>
  addBox('article', rect, 'material-glass-subtle', parent);

export function addGlassTable(kind = 'ui-table') {
  const table = document.createElement('table');
  if (kind === 'ui-table') {
    table.className = kind;
    document.body.append(table);
  } else {
    const prose = document.createElement('article');
    prose.className = 'neoverse-prose';
    prose.append(table);
    document.body.append(prose);
  }
  const row = table.insertRow();
  const first = row.insertCell();
  const second = row.insertCell();
  first.style.borderRight = '1px solid black';
  setRect(table, { left: 20, top: 30, width: 200, height: 40 });
  setRect(row, { left: 20, top: 30, width: 200, height: 40 });
  setRect(first, { left: 20, top: 30, width: 100, height: 40 });
  setRect(second, { left: 120, top: 30, width: 100, height: 40 });
  return { table, row, first, second };
}

export function glassCanvas(root: ParentNode = document): HTMLCanvasElement {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-neoverse-glass-renderer-canvas]');
  if (!canvas) throw new Error('Missing Glass renderer canvas');
  return canvas;
}

// happy-dom may not define these methods at all, so a spy alone is insufficient.
export function mockDocumentMethod<K extends 'getAnimations' | 'elementsFromPoint'>(
  key: K,
  value: Document[K],
) {
  const original = Object.getOwnPropertyDescriptor(document, key);
  Object.defineProperty(document, key, { configurable: true, value });
  onTestFinished(() => {
    if (original) Object.defineProperty(document, key, original);
    else Reflect.deleteProperty(document, key);
  });
}

export function mockAnimation(
  target: Element,
  keyframes: Keyframe[],
  { iterations = 1, pseudoElement = '', transitionProperty = '' } = {},
): Animation {
  return {
    playState: 'running',
    pending: false,
    transitionProperty,
    effect: {
      target,
      pseudoElement,
      getKeyframes: () => keyframes,
      getComputedTiming: () => ({ iterations }),
    },
  } as unknown as Animation;
}

export function installResizeObserver(): {
  observe: Mock<ResizeObserver['observe']>;
  unobserve: Mock<ResizeObserver['unobserve']>;
  resize: (target?: Element) => void;
} {
  const original = window.ResizeObserver;
  const observe = vi.fn<ResizeObserver['observe']>();
  const unobserve = vi.fn<ResizeObserver['unobserve']>();
  let notify: (target?: Element) => void;
  window.ResizeObserver = class {
    observe = observe;
    unobserve = unobserve;
    disconnect = vi.fn();
    constructor(callback: ResizeObserverCallback) {
      notify = (target) => callback(target ? [{ target } as ResizeObserverEntry] : [], this);
    }
  };
  onTestFinished(() => {
    window.ResizeObserver = original;
  });
  return { observe, unobserve, resize: (target?: Element) => notify(target) };
}

// A cancel-aware frame queue: suspended renderers must be able to withdraw a
// pending frame, which a plain callback array cannot express.
const installFrameQueue = () => {
  const pending = new Map<number, FrameRequestCallback>();
  let nextId = 1;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    const id = nextId;
    nextId += 1;
    pending.set(id, callback);
    return id;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id: number) => {
    pending.delete(id);
  });
  return {
    flush(timestamp: number) {
      const callbacks = [...pending.values()];
      pending.clear();
      for (const callback of callbacks) callback(timestamp);
    },
    size: () => pending.size,
  };
};

export const installReducedTransparencyMedia = (initial = false) => {
  let reduced = initial;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const originalMatchMedia = window.matchMedia.bind(window);
  const transparencyMedia = {
    get matches() {
      return reduced;
    },
    media: '(prefers-reduced-transparency: reduce)',
    addEventListener: vi.fn((name: string, listener: (event: MediaQueryListEvent) => void) => {
      if (name === 'change') listeners.add(listener);
    }),
    removeEventListener: vi.fn((name: string, listener: (event: MediaQueryListEvent) => void) => {
      if (name === 'change') listeners.delete(listener);
    }),
  } as unknown as MediaQueryList;
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    query === transparencyMedia.media ? transparencyMedia : originalMatchMedia(query),
  );
  return {
    listeners,
    setReduced(matches: boolean) {
      reduced = matches;
      for (const listener of listeners) {
        listener({ matches } as MediaQueryListEvent);
      }
    },
  };
};

// happy-dom delivers MutationObserver records on the microtask queue.
export const flushMutations = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

// Runtime suites do not load Tailwind's scoped layers. Supply the computed
// marker with flat stylesheet rules for the fixture surfaces and boundaries.
export function installGlassTierStyles(): HTMLStyleElement {
  const subtle = [
    '.ui-input',
    '.ui-textarea',
    '.ui-select',
    '.ui-choice__control',
    'table.ui-table',
    '.neoverse-prose table',
    '.ui-disclosure',
    '.neoverse-prose details',
  ];
  const elevated = ['.material-role-panel', '.ui-select__popover'];
  const nonoptical = ['solid', 'frosted'].flatMap((material) =>
    [...subtle, ...elevated].map(
      (selector) => `[data-neoverse-material='${material}'] ${selector}`,
    ),
  );
  const style = document.createElement('style');
  style.textContent = `
    ${subtle.join(', ')} { --neoverse-glass-tier: subtle; }
    ${elevated.join(', ')} { --neoverse-glass-tier: elevated; }
    ${nonoptical.join(', ')} { --neoverse-glass-tier: initial; }
    [data-neoverse-material='frosted'].neoverse-prose details { --neoverse-glass-tier: initial; }
    .material-role-panel[data-neoverse-material='glass'] { --neoverse-glass-tier: elevated; }
    .ui-input[data-neoverse-material='glass'] { --neoverse-glass-tier: subtle; }
    .neoverse-prose details[data-neoverse-material='glass'] { --neoverse-glass-tier: subtle; }
    [data-neoverse-material='frosted'].neoverse-prose details[data-neoverse-material='glass'] { --neoverse-glass-tier: subtle; }
    .material-role-panel.material-frosted { --neoverse-glass-tier: initial; }
  `;
  document.head.append(style);
  return style;
}

const mountedRenderers: GlassRenderer[] = [];

export const createTestRenderer = (options?: GlassRendererOptions) => {
  const renderer = createGlassRenderer(options);
  mountedRenderers.push(renderer);
  return renderer;
};

export function mountScene(options?: GlassRendererOptions) {
  const gl = createFakeGl();
  installCanvasContext({ webgl2: gl });
  const frames = installFrameQueue();
  const renderer = createTestRenderer(options);
  renderer.mount();
  return { gl, frames, renderer };
}

export function registerGlassRendererSuiteHooks(): void {
  let tierStyles: HTMLStyleElement;
  afterEach(() => {
    for (const renderer of mountedRenderers) {
      renderer.destroy();
    }
    mountedRenderers.length = 0;
    tierStyles.remove();
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    document.documentElement.removeAttribute(glassRendererAttribute);
    document.documentElement.style.removeProperty('--neoverse-color-edge-light');
    document.documentElement.style.removeProperty('color-scheme');
    document.documentElement.style.removeProperty('--neoverse-material-edge-refraction-gain');
    document.body.innerHTML = '';
    tierStyles = installGlassTierStyles();
  });
}
