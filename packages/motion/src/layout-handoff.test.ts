import { describe, expect, test } from 'bun:test';
import {
  attachLayoutHandoff,
  cancelLayoutHandoff,
  captureLayoutHandoff,
  layoutHandoffAttribute,
  layoutHandoffResizeAttribute,
  reconcileLayoutHandoff,
} from './index.js';

interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

class FakeAnimation {
  readonly keyframes: Keyframe[];
  readonly options: KeyframeAnimationOptions | undefined;
  canceled = 0;
  private readonly completion = Promise.withResolvers<void>();
  readonly finished = this.completion.promise;

  constructor(keyframes: Keyframe[], options?: KeyframeAnimationOptions) {
    this.keyframes = keyframes;
    this.options = options;
  }

  finish(): void {
    this.completion.resolve();
  }

  cancel(): void {
    this.canceled += 1;
    this.completion.reject(new Error('canceled'));
  }
}

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly animations: FakeAnimation[] = [];
  readonly children: FakeElement[] = [];
  readonly events: string[] = [];
  rect: RectBox;
  ownerDocument: { defaultView: FakeWindow };
  onAnimate?: (keyframes: Keyframe[]) => void;

  constructor(rect: RectBox, view: FakeWindow, attrs: Record<string, string> = {}) {
    this.rect = rect;
    this.ownerDocument = { defaultView: view };
    for (const [key, value] of Object.entries(attrs)) this.attributes.set(key, value);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }

  getClientRects(): RectBox[] {
    return this.rect.width > 0 && this.rect.height > 0 ? [this.rect] : [];
  }

  getBoundingClientRect(): RectBox {
    return { ...this.rect };
  }

  querySelectorAll(selector: string): FakeElement[] {
    const match = /^\[([^\]]+)\]$/.exec(selector);
    if (!match?.[1]) return [];
    const attr = match[1];
    return this.children.filter((child) => child.hasAttribute(attr));
  }

  animate(keyframes: Keyframe[], options?: KeyframeAnimationOptions): FakeAnimation {
    const animation = new FakeAnimation(keyframes, options);
    this.animations.push(animation);
    this.onAnimate?.(keyframes);
    return animation;
  }

  dispatchEvent(event: Event): boolean {
    this.events.push(event.type);
    return true;
  }
}

class FakeWindow {
  reduced = false;
  readonly listeners = new Map<string, Set<() => void>>();
  readonly Element = { prototype: { animate: () => undefined } };
  readonly Event = Event;

  matchMedia(_query: string) {
    return {
      matches: this.reduced,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    };
  }

  addEventListener(type: string, listener: () => void): void {
    const bucket = this.listeners.get(type) ?? new Set<() => void>();
    bucket.add(listener);
    this.listeners.set(type, bucket);
  }

  removeEventListener(type: string, listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  triggerResize(): void {
    for (const listener of [...(this.listeners.get('resize') ?? [])]) {
      this.listeners.get('resize')?.delete(listener);
      listener();
    }
  }
}

function withFakeGlobals<T>(view: FakeWindow, run: () => T): T {
  const previousHTMLElement = globalThis.HTMLElement;
  const previousGetComputedStyle = Object.getOwnPropertyDescriptor(globalThis, 'getComputedStyle');
  const previousWindow = globalThis.window;
  // @ts-expect-error minimal DOM harness for layout-handoff tests
  globalThis.HTMLElement = FakeElement;
  Object.defineProperty(globalThis, 'getComputedStyle', {
    configurable: true,
    value: () => ({
      getPropertyValue: (name: string) =>
        name.includes('duration') ? '240ms' : 'cubic-bezier(0.22, 1, 0.36, 1)',
    }),
  });
  // @ts-expect-error minimal DOM harness for layout-handoff tests
  globalThis.window = view;
  try {
    return run();
  } finally {
    globalThis.HTMLElement = previousHTMLElement;
    if (previousGetComputedStyle) {
      Object.defineProperty(globalThis, 'getComputedStyle', previousGetComputedStyle);
    } else {
      Reflect.deleteProperty(globalThis, 'getComputedStyle');
    }
    globalThis.window = previousWindow;
  }
}

describe('layout handoff primitive', () => {
  test('exposes canonical handoff attribute names', () => {
    expect(layoutHandoffAttribute).toBe('data-neoverse-layout-handoff');
    expect(layoutHandoffResizeAttribute).toBe('data-neoverse-layout-handoff-resize');
  });

  test('animates variable-height regions first without double-translating flow siblings', () => {
    const view = new FakeWindow();
    withFakeGlobals(view, () => {
      const beforeRoot = new FakeElement({ left: 0, top: 0, width: 1200, height: 800 }, view);
      beforeRoot.children.push(
        new FakeElement({ left: 32, top: 32, width: 700, height: 112 }, view, {
          [layoutHandoffAttribute]: 'docs-heading',
          [layoutHandoffResizeAttribute]: '',
        }),
        new FakeElement({ left: 32, top: 168, width: 700, height: 420 }, view, {
          [layoutHandoffAttribute]: 'docs-body',
        }),
      );
      const snapshot = captureLayoutHandoff(beforeRoot as unknown as ParentNode);

      const afterRoot = new FakeElement({ left: 0, top: 0, width: 1200, height: 800 }, view);
      const heading = new FakeElement({ left: 32, top: 32, width: 700, height: 148 }, view, {
        [layoutHandoffAttribute]: 'docs-heading',
        [layoutHandoffResizeAttribute]: '',
      });
      const body = new FakeElement({ left: 32, top: 204, width: 700, height: 600 }, view, {
        [layoutHandoffAttribute]: 'docs-body',
      });
      heading.onAnimate = () => {
        body.rect = { ...body.rect, top: 168 };
      };
      afterRoot.children.push(heading, body);

      const handle = reconcileLayoutHandoff(afterRoot as unknown as HTMLElement, snapshot);

      expect(handle.animations).toHaveLength(1);
      expect(heading.animations).toHaveLength(1);
      expect(heading.animations[0]?.keyframes).toEqual([
        { height: '112px', overflow: 'clip' },
        { height: '148px', overflow: 'clip' },
      ]);
      expect(body.animations).toHaveLength(0);
      expect(afterRoot.events).toEqual(['neoverse-motion-start']);
    });
  });

  test('FLIP-glides displaced controls, skips unchanged ones, and cancels on resize', () => {
    const view = new FakeWindow();
    withFakeGlobals(view, () => {
      const beforeRoot = new FakeElement({ left: 0, top: 0, width: 1200, height: 800 }, view);
      beforeRoot.children.push(
        new FakeElement({ left: 800, top: 16, width: 120, height: 36 }, view, {
          [layoutHandoffAttribute]: 'toolbar-material',
        }),
        new FakeElement({ left: 20, top: 180, width: 260, height: 500 }, view, {
          [layoutHandoffAttribute]: 'explorer-body',
        }),
      );
      const snapshot = captureLayoutHandoff(beforeRoot as unknown as ParentNode);

      const afterRoot = new FakeElement({ left: 0, top: 0, width: 1200, height: 800 }, view);
      const material = new FakeElement({ left: 824, top: 16, width: 120, height: 36 }, view, {
        [layoutHandoffAttribute]: 'toolbar-material',
      });
      const explorer = new FakeElement({ left: 20, top: 180.5, width: 260, height: 500 }, view, {
        [layoutHandoffAttribute]: 'explorer-body',
      });
      afterRoot.children.push(material, explorer);

      const handle = reconcileLayoutHandoff(afterRoot as unknown as HTMLElement, snapshot);

      expect(handle.animations).toHaveLength(1);
      expect(material.animations[0]?.keyframes).toEqual([
        { transform: 'translate3d(-24px, 0px, 0)' },
        { transform: 'none' },
      ]);
      expect(explorer.animations).toHaveLength(0);

      view.triggerResize();
      expect(material.animations[0]?.canceled).toBe(1);
    });
  });

  test('replacing a handoff cannot cancel another root or lose the replacement on settle', async () => {
    const view = new FakeWindow();
    const box = { left: 0, top: 0, width: 120, height: 60 };
    const previous = new Map([['title', box]]);
    const panel = () => {
      const root = new FakeElement(box, view);
      const title = new FakeElement({ ...box, top: 12 }, view, { 'data-key': 'title' });
      root.children.push(title);
      return { root: root as unknown as HTMLElement, animations: title.animations };
    };
    const first = panel();
    const second = panel();
    const options = { attribute: 'data-key' };
    const { original, concurrent, replacement } = withFakeGlobals(view, () => ({
      original: attachLayoutHandoff(first.root, previous, options),
      concurrent: attachLayoutHandoff(second.root, previous, options),
      replacement: attachLayoutHandoff(first.root, previous, options),
    }));

    expect(first.animations[0]?.canceled).toBe(1);
    await original.finished;
    expect(first.animations[1]?.canceled).toBe(0);
    cancelLayoutHandoff(first.root);
    await replacement.finished;
    expect(first.animations[1]?.canceled).toBe(1);
    expect(second.animations[0]?.canceled).toBe(0);

    second.animations[0]?.finish();
    await concurrent.finished;
    cancelLayoutHandoff(second.root);
    expect(second.animations[0]?.canceled).toBe(1);
    expect(view.listeners.get('resize')?.size).toBe(0);
  });

  test('skips animation under prefers-reduced-motion', () => {
    const view = new FakeWindow();
    view.reduced = true;
    withFakeGlobals(view, () => {
      const beforeRoot = new FakeElement({ left: 0, top: 0, width: 1200, height: 800 }, view);
      beforeRoot.children.push(
        new FakeElement({ left: 32, top: 32, width: 700, height: 112 }, view, {
          [layoutHandoffAttribute]: 'docs-heading',
          [layoutHandoffResizeAttribute]: '',
        }),
      );
      const snapshot = captureLayoutHandoff(beforeRoot as unknown as ParentNode);

      const afterRoot = new FakeElement({ left: 0, top: 0, width: 1200, height: 800 }, view);
      const heading = new FakeElement({ left: 32, top: 32, width: 700, height: 150 }, view, {
        [layoutHandoffAttribute]: 'docs-heading',
        [layoutHandoffResizeAttribute]: '',
      });
      afterRoot.children.push(heading);

      const handle = reconcileLayoutHandoff(afterRoot as unknown as HTMLElement, snapshot);

      expect(handle.animations).toHaveLength(0);
      expect(heading.animations).toHaveLength(0);
      expect(afterRoot.events).toEqual([]);
    });
  });
});
