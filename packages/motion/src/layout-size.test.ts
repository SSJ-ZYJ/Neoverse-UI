import { describe, expect, test } from 'bun:test';
import { animateDisclosure, attachLayoutSizeMotion } from './index.js';

interface RecordedAnimation {
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions | undefined;
  canceled: number;
  finish: () => void;
}

class FakeAnimation {
  readonly keyframes: Keyframe[];
  readonly options: KeyframeAnimationOptions | undefined;
  canceled = 0;
  readonly finished: Promise<void>;
  private resolveFinished!: () => void;
  private rejectFinished!: (reason?: unknown) => void;

  constructor(keyframes: Keyframe[], options?: KeyframeAnimationOptions) {
    this.keyframes = keyframes;
    this.options = options;
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    this.finished = promise;
    this.resolveFinished = resolve;
    this.rejectFinished = reject;
  }

  finish(): void {
    this.resolveFinished();
  }

  cancel(): void {
    this.canceled += 1;
    void this.finished.catch(() => undefined);
    this.rejectFinished(new Error('canceled'));
  }
}

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];
  readonly animations: FakeAnimation[] = [];
  readonly events: string[] = [];
  parentElement: FakeElement | null = null;
  offsetWidth = 0;
  offsetHeight = 0;
  hidden = false;
  readonly style = {
    getPropertyValue: () => '',
    getPropertyPriority: () => '',
    setProperty: () => undefined,
    removeProperty: () => undefined,
  };
  ownerDocument!: { defaultView: FakeWindow };

  constructor(
    width: number,
    height: number,
    attrs: Record<string, string> = {},
    view?: FakeWindow,
  ) {
    this.offsetWidth = width;
    this.offsetHeight = height;
    for (const [k, v] of Object.entries(attrs)) this.attributes.set(k, v);
    if (view) this.ownerDocument = { defaultView: view };
  }

  append(...nodes: FakeElement[]): void {
    for (const node of nodes) {
      node.parentElement = this;
      node.ownerDocument = this.ownerDocument;
      this.children.push(node);
    }
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  contains(other: unknown): boolean {
    if (other === this) return true;
    return this.children.some((child) => child.contains(other));
  }

  matches(selector: string): boolean {
    if (selector.startsWith('.')) {
      return this.attributes.get('class')?.split(' ').includes(selector.slice(1)) ?? false;
    }
    const match = /^\[([^\]]+)\]$/.exec(selector);
    return Boolean(match?.[1] && this.hasAttribute(match[1]));
  }

  closest(selector: string): FakeElement | null {
    let cursor: FakeElement | null = this;
    while (cursor) {
      if (cursor.matches(selector)) return cursor;
      cursor = cursor.parentElement;
    }
    return null;
  }

  querySelectorAll(selector: string): FakeElement[] {
    const result: FakeElement[] = [];
    const visit = (node: FakeElement) => {
      for (const child of node.children) {
        if (child.matches(selector)) result.push(child);
        visit(child);
      }
    };
    visit(this);
    return result;
  }

  animate(keyframes: Keyframe[], options?: KeyframeAnimationOptions): FakeAnimation {
    const animation = new FakeAnimation(keyframes, options);
    this.animations.push(animation);
    return animation;
  }

  dispatchEvent(event: { type: string }): boolean {
    this.events.push(event.type);
    return true;
  }
}

class FakeHTMLElement extends FakeElement {}

class FakeWindow {
  readonly Element = FakeElement;
  readonly HTMLElement = FakeHTMLElement;
  readonly Event = class {
    readonly type: string;
    constructor(type: string) {
      this.type = type;
    }
  };
  reducedMotion = false;
  resizeCallback?: ResizeObserverCallback;
  mutationCallback?: MutationCallback;
  membershipCallback: MutationCallback | undefined;
  readonly observed = new Set<Element>();
  private readonly resizeListeners = new Set<() => void>();
  private readonly mediaListeners = new Set<() => void>();

  readonly ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) {
      currentWindow.resizeCallback = callback;
    }
    observe(element: Element) {
      currentWindow.observed.add(element);
    }
    unobserve(element: Element) {
      currentWindow.observed.delete(element);
    }
    disconnect() {
      currentWindow.observed.clear();
    }
  };

  readonly MutationObserver = class {
    constructor(private readonly callback: MutationCallback) {}
    observe(_element: Element, options: MutationObserverInit) {
      if (options.childList && !options.attributes) {
        currentWindow.membershipCallback = this.callback;
      } else {
        currentWindow.mutationCallback = this.callback;
      }
    }
    disconnect() {
      if (currentWindow.membershipCallback === this.callback) {
        currentWindow.membershipCallback = undefined;
      }
      if (currentWindow.mutationCallback === this.callback) delete currentWindow.mutationCallback;
    }
  };

  matchMedia() {
    return {
      get matches() {
        return currentWindow.reducedMotion;
      },
      addEventListener: (_type: string, listener: () => void) => this.mediaListeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) =>
        this.mediaListeners.delete(listener),
    };
  }

  getComputedStyle(element: FakeElement) {
    // Until the observer cancels a fill, it reads the displayed frame, not
    // the new natural size supplied by the next mutation.
    const animation = element.animations.at(-1);
    const frame = animation?.canceled === 0 ? animation.keyframes[0] : undefined;
    const width = frame?.width ?? `${element.offsetWidth}px`;
    return {
      width,
      inlineSize: width,
      height: frame?.height ?? `${element.offsetHeight}px`,
      getPropertyValue(name: string) {
        if (name === '--neoverse-motion-spatial-duration') return '420ms';
        if (name === '--neoverse-motion-spatial-easing') return 'cubic-bezier(0.22, 1, 0.36, 1)';
        return '';
      },
    };
  }

  addEventListener(_type: string, listener: () => void) {
    this.resizeListeners.add(listener);
  }

  removeEventListener(_type: string, listener: () => void) {
    this.resizeListeners.delete(listener);
  }

  emitResize(elements: FakeElement[]) {
    this.resizeCallback?.(
      elements.map(
        (target) =>
          ({
            target,
            borderBoxSize: [{ inlineSize: target.offsetWidth, blockSize: target.offsetHeight }],
          }) as unknown as ResizeObserverEntry,
      ),
      {} as ResizeObserver,
    );
  }

  emitChildren(addedNodes: FakeElement[], removedNodes: FakeElement[] = []) {
    this.membershipCallback?.(
      [{ type: 'childList', addedNodes, removedNodes } as unknown as MutationRecord],
      {} as MutationObserver,
    );
  }

  emitMutation(target: FakeElement) {
    this.mutationCallback?.(
      [
        {
          target,
          type: 'attributes',
          addedNodes: [] as unknown as NodeList,
          removedNodes: [] as unknown as NodeList,
        } as unknown as MutationRecord,
      ],
      {} as MutationObserver,
    );
  }
}

let currentWindow = new FakeWindow();

function setupTree() {
  currentWindow = new FakeWindow();
  const root = new FakeHTMLElement(800, 600, {}, currentWindow);
  const card = new FakeHTMLElement(320, 200, { 'data-neoverse-size-motion': '' }, currentWindow);
  const button = new FakeHTMLElement(100, 32, { 'data-neoverse-size-motion': '' }, currentWindow);
  const label = new FakeHTMLElement(
    80,
    20,
    { 'data-neoverse-size-motion-label': '' },
    currentWindow,
  );
  button.append(label);
  card.append(button);
  root.append(card);
  return { view: currentWindow, root, card, button, label };
}

describe('attachLayoutSizeMotion', () => {
  test('animates height-only resize on a card and releases fill on finish', async () => {
    const { view, root, card } = setupTree();
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement);
    view.emitResize([card]);

    card.offsetHeight = 260;
    view.emitMutation(card);

    expect(card.animations).toHaveLength(1);
    const anim = card.animations[0] as unknown as RecordedAnimation;
    expect(anim.keyframes).toEqual([
      { height: '200px', minHeight: '200px', maxHeight: '200px' },
      { height: '260px', minHeight: '260px', maxHeight: '260px' },
    ]);
    expect(root.events).toEqual(['neoverse-motion-start']);
    expect(view.observed.has(card as unknown as Element)).toBe(false);

    anim.finish();
    await Promise.resolve();
    expect(anim.canceled).toBe(1);
    expect(view.observed.has(card as unknown as Element)).toBe(true);
    detach();
  });

  test('animates an immediate root attribute change before the first resize notification', () => {
    const { view, root, card } = setupTree();
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement, {
      rootAttributesOnly: true,
    });

    card.offsetHeight = 160;
    view.emitMutation(root);

    expect(card.animations[0]?.keyframes.map(({ height }) => height)).toEqual(['200px', '160px']);
    detach();
  });

  test('late cards resize on the first language change without restarting retained cards', () => {
    const { view, root, card } = setupTree();
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement, {
      rootAttributesOnly: true,
      attributes: ['lang'],
      exclude: '.static',
    });

    const section = new FakeHTMLElement(320, 320, {}, view);
    const marker = { 'data-neoverse-size-motion': '' };
    const late = new FakeHTMLElement(210, 150, marker, view);
    const excluded = new FakeHTMLElement(100, 80, { ...marker, class: 'static' }, view);
    section.append(late, excluded);
    root.append(section);
    view.emitChildren([section]);
    expect(root.events).toEqual([]);
    expect(view.observed.has(excluded as unknown as Element)).toBe(false);

    late.offsetWidth = 300;
    late.offsetHeight = 180;
    card.offsetWidth = 350;
    view.emitMutation(root);
    expect(late.animations[0]?.keyframes.map(({ width, height }) => [width, height])).toEqual([
      ['210px', '150px'],
      ['300px', '180px'],
    ]);
    const next = new FakeHTMLElement(210, 150, marker, view);
    root.children.pop();
    root.append(next);
    view.emitChildren([next], [section]);
    expect(late.animations[0]?.canceled).toBe(1);
    expect(view.observed.has(next as unknown as Element)).toBe(true);
    expect(card.animations[0]?.canceled).toBe(0);
    expect(root.events).toEqual(['neoverse-motion-start']);

    view.reducedMotion = true;
    next.offsetWidth = 280;
    view.emitMutation(root);
    expect(next.animations).toEqual([]);
    detach();
    expect(card.animations[0]?.canceled).toBe(1);
    expect(view.observed.size).toBe(0);
    view.emitChildren([next]);
    expect(view.observed.size).toBe(0);
  });

  test('a wrapping viewport follows each new endpoint and releases on interruption', async () => {
    const { view, root, button, label } = setupTree();
    label.setAttribute('data-neoverse-size-motion-label', 'flow');
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement);
    view.emitResize([button]);
    button.offsetHeight = 64;
    view.emitMutation(button);
    expect(label.animations).toHaveLength(0);

    button.offsetWidth = 240;
    label.offsetWidth = 220;
    view.emitMutation(button);
    expect(label.animations[0]?.keyframes[0]?.gridTemplateColumns).toBe('220px');
    expect(label.animations[0]?.keyframes[0]?.whiteSpace).toBeUndefined();

    button.offsetWidth = 150;
    label.offsetWidth = 130;
    view.emitMutation(button);
    expect(label.animations[0]?.canceled).toBe(1);
    expect(label.animations[1]?.keyframes[0]?.gridTemplateColumns).toBe('130px');
    button.animations.at(-1)?.cancel();
    await Promise.resolve();
    expect(label.animations[1]?.canceled).toBe(1);
    expect(view.observed.has(button as unknown as Element)).toBe(true);
    detach();
  });

  test('scopes single-line label locks to each label owning target', async () => {
    const { view, root, card, button, label } = setupTree();
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement);
    view.emitResize([card, button]);

    // Only the outer card changes height; descendant button label must not lock.
    card.offsetHeight = 280;
    view.emitMutation(card);
    expect(card.animations).toHaveLength(1);
    expect(button.animations).toHaveLength(0);
    expect(label.animations).toHaveLength(0);

    card.animations[0]?.finish();
    await Promise.resolve();
    view.emitResize([card, button]);

    // When both card and button resize together, only button owns the label lock.
    card.offsetHeight = 320;
    button.offsetWidth = 140;
    view.emitMutation(button);
    expect(card.animations).toHaveLength(2);
    expect(button.animations).toHaveLength(1);
    expect(label.animations).toHaveLength(1);
    detach();
  });

  test('grouped sidebar links follow their rail while a nested card can still resize', () => {
    const { view, root, card, button, label } = setupTree();
    root.setAttribute('class', 'ui-sidebar__nav');
    button.setAttribute('class', 'ui-navigation-item');
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement, {
      exclude: '[data-size-motion-ignore]',
    });
    view.emitResize([card, button]);
    card.offsetHeight = 240;
    button.offsetWidth = 32;
    view.emitMutation(root);
    expect(card.animations).toHaveLength(1);
    expect(button.animations).toHaveLength(0);
    expect(label.animations).toHaveLength(0);
    detach();
  });

  test('switching a link to wrapping releases its width and label until it is compact again', () => {
    const { view, root, card, button, label } = setupTree();
    button.setAttribute('class', 'ui-navigation-item');
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement);
    view.emitResize([card, button]);
    button.offsetWidth = 140;
    view.emitMutation(button);

    button.setAttribute('class', 'ui-navigation-item ui-navigation-item--wrap');
    card.offsetHeight = 240;
    view.emitMutation(button);
    expect(button.animations[0]?.canceled).toBe(1);
    expect(label.animations[0]?.canceled).toBe(1);
    expect(label.animations).toHaveLength(1);
    expect(card.animations).toHaveLength(1);

    button.setAttribute('class', 'ui-navigation-item');
    view.emitMutation(button);
    view.emitResize([button]);
    button.offsetWidth = 180;
    view.emitMutation(button);
    expect(button.animations[1]?.keyframes.map(({ width }) => width)).toEqual(['140px', '180px']);
    expect(label.animations).toHaveLength(2);
    detach();
  });

  test('an ignored subtree neither resizes its parent nor locks labels on an outer resize', () => {
    const { view, root, card, button, label } = setupTree();
    button.setAttribute('data-size-motion-ignore', '');
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement, {
      exclude: '[data-size-motion-ignore]',
    });
    view.emitResize([card, button]);

    card.offsetHeight = 260;
    button.offsetWidth = 140;
    view.emitMutation(label);
    expect(card.animations).toHaveLength(0);
    view.emitMutation(root);
    expect(card.animations).toHaveLength(1);
    expect(button.animations).toHaveLength(0);
    expect(label.animations).toHaveLength(0);
    detach();
  });

  test('an opt-out during a resize releases the whole subtree and its labels', () => {
    const { view, root, card, button, label } = setupTree();
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement, {
      exclude: '[data-compact]',
    });
    view.emitResize([card, button]);
    button.offsetWidth = 140;
    view.emitMutation(button);
    card.setAttribute('data-compact', '');
    view.emitMutation(card);
    expect(button.animations[0]?.canceled).toBe(1);
    expect(label.animations[0]?.canceled).toBe(1);
    detach();
  });

  test('root-only changes resize controls but leave excluded labels alone', () => {
    const { view, root, button, label } = setupTree();
    label.setAttribute('data-size-motion-ignore', '');
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement, {
      rootAttributesOnly: true,
      exclude: '[data-size-motion-ignore]',
    });
    button.offsetWidth = 140;
    view.emitMutation(root);
    expect(button.animations).toHaveLength(1);
    expect(label.animations).toHaveLength(0);
    detach();
  });

  test('skips size animations under prefers-reduced-motion', () => {
    const { view, root, card } = setupTree();
    view.reducedMotion = true;
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement);
    view.emitResize([card]);

    card.offsetHeight = 260;
    view.emitMutation(card);

    expect(card.animations).toHaveLength(0);
    expect(root.events).toEqual([]);
    detach();
  });

  test('ignores disclosure-owned mutations on the enclosing card while keeping sibling buttons live', async () => {
    const { view, root, card, button } = setupTree();
    const region = new FakeHTMLElement(300, 120, {}, currentWindow);
    card.append(region);
    const detach = attachLayoutSizeMotion(root as unknown as HTMLElement);
    view.emitResize([card, button]);

    const disclosure = animateDisclosure(region as unknown as HTMLElement, false, {
      duration: '240ms',
      easing: 'ease-out',
    });
    expect(region.animations).toHaveLength(1);

    // Sibling toggle button still animates while card yields to the live disclosure region.
    button.offsetWidth = 128;
    card.offsetHeight = 140;
    view.emitMutation(button);
    expect(button.animations).toHaveLength(1);
    expect(card.animations).toHaveLength(0);

    // Simulate settle(region, false) setting `hidden` while ResizeObserver for `card` is still stale.
    region.animations[0]?.finish();
    await Promise.resolve();
    view.emitMutation(region);
    await disclosure.finished;
    expect(card.animations).toHaveLength(0);

    // After the microtask release, unrelated mutations on the card animate normally.
    await Promise.resolve();
    view.emitResize([card]);
    card.offsetHeight = 260;
    view.emitMutation(card);
    expect(card.animations).toHaveLength(1);
    detach();
  });
});
