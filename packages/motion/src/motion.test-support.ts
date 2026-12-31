import { Window as HappyWindow } from 'happy-dom';

const cleanup: Array<() => void> = [];

/** Restore the original browser globals and close each window created by this test */
export function closeMotionDom() {
  while (cleanup.length) cleanup.pop()?.();
}

function replace(target: object, name: string, value: unknown) {
  const prior = Object.getOwnPropertyDescriptor(target, name);
  Object.defineProperty(target, name, { configurable: true, writable: true, value });
  cleanup.push(() => {
    if (prior) Object.defineProperty(target, name, prior);
    else Reflect.deleteProperty(target, name);
  });
}

class RecordedAnimation {
  private readonly completion = Promise.withResolvers<void>();
  readonly finished = this.completion.promise;
  readonly finish = this.completion.resolve;
  canceled = 0;

  constructor(
    readonly keyframes: Keyframe[],
    readonly options: KeyframeAnimationOptions,
  ) {}

  cancel() {
    this.canceled++;
    this.completion.reject(new DOMException('Canceled', 'AbortError'));
  }
}

/** Inspect recorded WAAPI calls on a DOM node created by the runtime */
export interface AnimatedElement extends HTMLElement {
  readonly animations: RecordedAnimation[];
}

/** Install a test window with controllable reduced motion and WAAPI settlement */
export function motionDom(reduced = false) {
  const win = new HappyWindow() as unknown as Window & typeof globalThis;
  cleanup.push(() => win.close());
  const media = Object.assign(new win.EventTarget(), { matches: reduced });
  const matchMedia = win.matchMedia.bind(win);
  replace(win, 'matchMedia', (query: string) =>
    query === '(prefers-reduced-motion: reduce)' ? media : matchMedia(query),
  );
  replace(globalThis, 'window', win);
  replace(globalThis, 'document', win.document);
  replace(globalThis, 'HTMLElement', win.HTMLElement);
  replace(globalThis, 'Event', win.Event);
  replace(globalThis, 'getComputedStyle', win.getComputedStyle.bind(win));
  replace(
    win.Element.prototype,
    'animate',
    function (
      this: { animations?: RecordedAnimation[] },
      frames: Keyframe[],
      options: KeyframeAnimationOptions,
    ) {
      const animation = new RecordedAnimation(frames, options);
      this.animations ??= [];
      this.animations.push(animation);
      return animation;
    },
  );
  return { win, document: win.document, media, replace };
}

/** Give a real DOM node controllable geometry in layout pixels */
export function motionBox(parent: HTMLElement, width = 100, height = 32, x = 0, y = 0) {
  const rect = new window.DOMRect(x, y, width, height);
  const animations: RecordedAnimation[] = [];
  const box = Object.assign(document.createElement('div'), { animations, rect });
  Object.defineProperties(box, {
    offsetWidth: { configurable: true, get: () => rect.width },
    offsetHeight: { configurable: true, get: () => rect.height },
    getClientRects: { value: () => (rect.width && rect.height ? [rect] : []) },
  });
  box.getBoundingClientRect = () => rect;
  parent.append(box);
  return box;
}

/** Let the test deliver or cancel pending animation frames at controlled times */
export function pendingFrames(win: Window) {
  const frames = new Map<number, FrameRequestCallback>();
  let id = 0;
  win.requestAnimationFrame = (callback) => {
    frames.set(++id, callback);
    return id;
  };
  win.cancelAnimationFrame = (frame) => frames.delete(frame);
  return frames;
}

/** Wait for the next measurement or paint callback */
export function nextFrame(win: Window) {
  const { promise, resolve } = Promise.withResolvers<void>();
  win.requestAnimationFrame(() => resolve());
  return promise;
}

/** Deliver intersections only to active observers of the target */
export function revealDom(reduced = false) {
  const { win, document, replace } = motionDom(reduced);
  document.documentElement.style.setProperty('--neoverse-motion-enter-duration', '220ms');
  const records: Observer[] = [];
  class Observer {
    target?: Element;
    disconnected = false;
    constructor(
      readonly notify: (entries: Partial<IntersectionObserverEntry>[]) => void,
      readonly options: IntersectionObserverInit,
    ) {
      records.push(this);
    }
    observe(target: Element) {
      this.disconnected = false;
      this.target = target;
    }
    unobserve(target: Element) {
      if (this.target === target) delete this.target;
    }
    disconnect() {
      this.disconnected = true;
    }
  }
  replace(win, 'IntersectionObserver', Observer);
  replace(win, 'requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
  function intersect(
    target: Element,
    intersectionRatio = 1,
    entry?: Partial<IntersectionObserverEntry>,
  ) {
    for (const record of records) {
      if (record.target === target && !record.disconnected) {
        record.notify([
          { target, intersectionRatio, isIntersecting: intersectionRatio > 0, ...entry },
        ]);
      }
    }
  }
  return { win, document, records, intersect, replace };
}
