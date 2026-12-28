import { expect, test } from 'bun:test';
import { createImagePreviewHandoff } from './image-preview-handoff.js';
import { createRect } from './image-preview-occlusion.js';

type MockStyle = Partial<Record<string, string>>;

interface MockNode {
  tagName: string;
  parentElement: MockNode | null;
  children: MockNode[];
  ownerDocument: MockDocument;
  isConnected: boolean;
  style: CSSStyleDeclaration;
  rect: DOMRect;
  attributes: Map<string, string>;
  getBoundingClientRect: () => DOMRect;
  getAttribute: (name: string) => string | null;
  setAttribute: (name: string, value: string) => void;
  removeAttribute: (name: string) => void;
  hasAttribute: (name: string) => boolean;
  contains: (other: unknown) => boolean;
  compareDocumentPosition: (other: MockNode) => number;
}

interface MockDocument {
  documentElement: MockNode;
  body: MockNode;
  activeElement: unknown;
  defaultView: Window;
  addEventListener: () => void;
  removeEventListener: () => void;
}

function makeStyle(overrides: MockStyle = {}): CSSStyleDeclaration {
  const inline = new Map<string, { value: string; priority: string }>();
  return {
    display: 'block',
    visibility: 'visible',
    opacity: '1',
    position: 'static',
    zIndex: 'auto',
    isolation: 'auto',
    overflowX: 'visible',
    overflowY: 'visible',
    objectFit: 'fill',
    objectPosition: '50% 50%',
    borderTopLeftRadius: '0px',
    borderTopRightRadius: '0px',
    borderBottomRightRadius: '0px',
    borderBottomLeftRadius: '0px',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    backgroundImage: 'none',
    backdropFilter: 'none',
    pointerEvents: 'auto',
    transform: 'none',
    rotate: 'none',
    scale: 'none',
    translate: 'none',
    filter: 'none',
    mixBlendMode: 'normal',
    clipPath: 'none',
    transitionDuration: '300ms',
    transitionTimingFunction: 'ease',
    getPropertyValue: (name: string) => inline.get(name)?.value ?? '',
    getPropertyPriority: (name: string) => inline.get(name)?.priority ?? '',
    setProperty: (name: string, value: string, priority = '') => {
      if (value) inline.set(name, { value, priority });
      else inline.delete(name);
    },
    removeProperty: (name: string) => {
      const prev = inline.get(name)?.value ?? '';
      inline.delete(name);
      return prev;
    },
    ...overrides,
  } as unknown as CSSStyleDeclaration;
}

function createHarness(viewport = { width: 1440, height: 900 }) {
  const styles = new Map<MockNode, CSSStyleDeclaration>();
  const order: MockNode[] = [];
  const doc = {
    activeElement: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  } as unknown as MockDocument;
  const view = Object.assign(new EventTarget(), {
    innerWidth: viewport.width,
    innerHeight: viewport.height,
    getComputedStyle: (element: MockNode) => styles.get(element) ?? makeStyle(),
    matchMedia: () => ({ matches: false }),
  }) as unknown as Window;
  doc.defaultView = view;

  function makeNode(
    tagName: string,
    rect: DOMRect,
    styleOverrides: MockStyle = {},
    parent: MockNode | null = null,
  ): MockNode {
    const attributes = new Map<string, string>();
    const node: MockNode = {
      tagName: tagName.toUpperCase(),
      parentElement: parent,
      children: [],
      ownerDocument: doc,
      isConnected: true,
      style: makeStyle(),
      rect,
      attributes,
      getBoundingClientRect: () => node.rect,
      getAttribute: (name) => attributes.get(name) ?? null,
      setAttribute: (name, value) => {
        attributes.set(name, value);
      },
      removeAttribute: (name) => {
        attributes.delete(name);
      },
      hasAttribute: (name) => attributes.has(name),
      contains: (other) => {
        for (let cursor = other as MockNode | null; cursor; cursor = cursor.parentElement) {
          if (cursor === node) return true;
        }
        return false;
      },
      compareDocumentPosition: (other) => {
        const a = order.indexOf(node);
        const b = order.indexOf(other);
        return a < b ? 4 : a > b ? 2 : 0;
      },
    };
    styles.set(node, makeStyle(styleOverrides));
    order.push(node);
    if (parent) parent.children.push(node);
    return node;
  }

  const html = makeNode('html', createRect(0, 0, viewport.width, viewport.height));
  const body = makeNode('body', createRect(0, 0, viewport.width, viewport.height), {}, html);
  doc.documentElement = html;
  doc.body = body;
  const shell = makeNode(
    'div',
    createRect(0, 0, viewport.width, viewport.height),
    { isolation: 'isolate' },
    body,
  );

  function createDialog(baseRect = createRect(120, 200, 1200, 400)) {
    const calls: Array<{ keyframes: Keyframe[]; options: KeyframeAnimationOptions }> = [];
    const closed = Promise.withResolvers<void>();
    const dialog = Object.assign(
      makeNode(
        'dialog',
        createRect(0, 0, viewport.width, viewport.height),
        { position: 'fixed' },
        body,
      ),
      {
        open: false,
        inert: false,
        showModal() {
          this.open = true;
        },
        close() {
          this.open = false;
          closed.resolve();
        },
        querySelector: (selector: string) =>
          selector === '[data-neoverse-image-preview-scrim]' ? scrim : null,
      },
    );
    const scrim = Object.assign(
      makeNode(
        'div',
        createRect(0, 0, viewport.width, viewport.height),
        { transitionDuration: '300ms', transitionTimingFunction: 'ease' },
        dialog,
      ),
      { getAnimations: () => [] },
    );
    const stage = makeNode(
      'div',
      createRect(0, 0, viewport.width, viewport.height - 64),
      {},
      dialog,
    );
    function createPhoto() {
      return Object.assign(makeNode('img', baseRect, { borderTopLeftRadius: '12px' }, stage), {
        complete: true,
        naturalWidth: 2172,
        naturalHeight: 724,
        animate(keyframes: Keyframe[], options: KeyframeAnimationOptions) {
          calls.push({ keyframes, options });
          return { cancel: () => undefined, finished: Promise.resolve() } as unknown as Animation;
        },
      }) as unknown as HTMLImageElement;
    }
    return {
      dialog: dialog as unknown as HTMLDialogElement,
      closed: closed.promise,
      stage: stage as unknown as HTMLElement,
      previewImage: createPhoto(),
      createPhoto,
      calls,
    };
  }

  return { body, shell, makeNode, createDialog };
}

function coldPreview() {
  const { shell, makeNode, createDialog } = createHarness();
  const origin = Object.assign(makeNode('img', createRect(60, 90, 300, 100), {}, shell), {
    complete: true,
    naturalWidth: 900,
    naturalHeight: 300,
  });
  const { dialog, previewImage, calls, closed, createPhoto } = createDialog();
  const events = new EventTarget();
  Object.assign(previewImage, {
    complete: false,
    naturalWidth: 0,
    naturalHeight: 0,
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  });
  function finish(success = true) {
    Object.assign(previewImage, {
      complete: true,
      naturalWidth: success ? 1200 : 0,
      naturalHeight: success ? 400 : 0,
    });
    events.dispatchEvent(new Event(success ? 'load' : 'error'));
  }
  return {
    dialog,
    previewImage,
    calls,
    closed,
    origin: origin as unknown as HTMLImageElement,
    finish,
    createPhoto,
  };
}

const occluder = 'data-neoverse-glass-occluder';
const masked = 'data-neoverse-image-preview-origin';

test('a delayed photo flies once from the current thumbnail and shields the page until return', async () => {
  const { dialog, previewImage, origin, calls, finish, closed } = coldPreview();
  const handoff = createImagePreviewHandoff();
  handoff.sync(dialog, previewImage, origin, false);
  expect(dialog.hasAttribute(occluder)).toBe(false);
  handoff.sync(dialog, previewImage, origin, true);
  expect(dialog.open).toBe(true);
  expect(calls).toHaveLength(0);
  expect(origin.hasAttribute(masked)).toBe(false);
  expect(dialog.getAttribute(occluder)).toBe('topmost');
  origin.getBoundingClientRect = () => createRect(200, 100, 300, 100);
  dialog.ownerDocument.defaultView?.dispatchEvent(new Event('resize'));
  finish();
  finish();
  expect(calls).toHaveLength(1);
  expect(calls[0]?.keyframes[0]?.transform).toBe('translate3d(-370px, -250px, 0) scale(0.25)');
  expect(origin.hasAttribute(masked)).toBe(true);
  handoff.sync(dialog, previewImage, origin, false);
  expect(calls).toHaveLength(2);
  expect(dialog.getAttribute(occluder)).toBe('topmost');
  await closed;
  expect(dialog.open).toBe(false);
  expect(dialog.hasAttribute(occluder)).toBe(false);
  expect(origin.hasAttribute(masked)).toBe(false);
});

test('changing photos discards the old load and flies the cached replacement immediately', () => {
  const { dialog, previewImage, origin, calls, finish, createPhoto } = coldPreview();
  const handoff = createImagePreviewHandoff();
  handoff.sync(dialog, previewImage, origin, true);
  handoff.sync(dialog, createPhoto(), origin, true);
  expect(calls).toHaveLength(1);
  finish();
  expect(calls).toHaveLength(1);
  expect(origin.hasAttribute(masked)).toBe(true);
  expect(dialog.getAttribute(occluder)).toBe('topmost');
  handoff.clear();
  expect(origin.hasAttribute(masked)).toBe(false);
  expect(dialog.hasAttribute(occluder)).toBe(false);
});

test('a preview without a thumbnail covers the page and closes before the photo arrives', async () => {
  const { dialog, previewImage, calls, closed, finish } = coldPreview();
  const handoff = createImagePreviewHandoff();
  handoff.sync(dialog, previewImage, null, true);
  expect(dialog.open).toBe(true);
  expect(dialog.getAttribute(occluder)).toBe('topmost');
  handoff.sync(dialog, previewImage, null, false);
  await closed;
  finish();
  expect(dialog.open).toBe(false);
  expect(dialog.hasAttribute(occluder)).toBe(false);
  expect(calls).toHaveLength(0);
});

for (const action of ['close', 'unmount', 'error']) {
  test(`a pending photo cannot start a flight after ${action}`, async () => {
    const { dialog, previewImage, origin, calls, finish, closed } = coldPreview();
    const handoff = createImagePreviewHandoff();
    handoff.sync(dialog, previewImage, origin, true);
    if (action === 'error') {
      finish(false);
      expect(dialog.open).toBe(true);
      expect(dialog.getAttribute(occluder)).toBe('topmost');
    }
    if (action === 'unmount') {
      handoff.clear();
      dialog.close();
    } else {
      handoff.sync(dialog, previewImage, origin, false);
    }
    finish();
    await closed;
    expect(calls).toHaveLength(0);
    expect(origin.hasAttribute(masked)).toBe(false);
    expect(dialog.open).toBe(false);
    expect(dialog.hasAttribute(occluder)).toBe(false);
  });
}

function parseInset(clipPath: string) {
  const match = clipPath.match(
    /^inset\(([\d.-]+)px ([\d.-]+)px ([\d.-]+)px ([\d.-]+)px round ([^)]+)\)$/,
  );
  if (!match) throw new Error(`Unexpected clipPath: ${clipPath}`);
  return {
    top: Number.parseFloat(match[1] ?? '0'),
    right: Number.parseFloat(match[2] ?? '0'),
    bottom: Number.parseFloat(match[3] ?? '0'),
    left: Number.parseFloat(match[4] ?? '0'),
    round: match[5] ?? '',
  };
}

for (const [fit, leftCrop] of [
  ['fill', 200],
  ['cover', 300],
] as const) {
  test(`a square ${fit} thumbnail keeps the photo proportional and returns to its crop`, () => {
    const { shell, makeNode, createDialog } = createHarness();
    const origin = Object.assign(
      makeNode(
        'img',
        createRect(300, 100, 200, 200),
        { objectFit: fit, objectPosition: '75% 50%' },
        shell,
      ),
      { complete: true, naturalWidth: 1200, naturalHeight: 400 },
    ) as unknown as HTMLImageElement;
    const { dialog, previewImage, calls } = createDialog();
    const handoff = createImagePreviewHandoff();
    handoff.sync(dialog, previewImage, origin, true);
    handoff.sync(dialog, previewImage, origin, false);

    // A 600×200 photo covers the square. Fill has no natural crop; cover
    // places 75% of the excess width to the left of the visible thumbnail.
    for (const frame of [calls[0]?.keyframes[0], calls[1]?.keyframes.at(-1)]) {
      const inset = parseInset(String(frame?.clipPath));
      expect(inset.left * 0.5).toBeCloseTo(leftCrop);
      expect(inset.right * 0.5).toBeCloseTo(400 - leftCrop);
      expect(frame?.transform).toBe(`translate3d(${-120 - leftCrop}px, -200px, 0) scale(0.5)`);
    }
  });
}

test('clips open and close handoff keyframes below a floating sticky header', async () => {
  const { shell, makeNode, createDialog } = createHarness();
  const headerWrap = makeNode(
    'div',
    createRect(0, 0, 1440, 88),
    { position: 'sticky', zIndex: '20' },
    shell,
  );
  makeNode(
    'header',
    createRect(64, 16, 1312, 72),
    { backdropFilter: 'blur(18px)', backgroundColor: 'rgba(10, 14, 24, 0.72)' },
    headerWrap,
  );
  const main = makeNode('main', createRect(0, 88, 1440, 2000), {}, shell);
  const card = makeNode(
    'article',
    createRect(64, 0, 1080, 1200),
    { position: 'relative', zIndex: '1' },
    main,
  );
  const originCalls: Array<{ keyframes: Keyframe[]; options: KeyframeAnimationOptions }> = [];
  const origin = Object.assign(
    makeNode('img', createRect(264, 10, 856, 285), { borderTopLeftRadius: '16px' }, card),
    {
      complete: true,
      naturalWidth: 2172,
      naturalHeight: 724,
      animate(keyframes: Keyframe[], options: KeyframeAnimationOptions) {
        originCalls.push({ keyframes, options });
        return { cancel: () => undefined, finished: Promise.resolve() } as unknown as Animation;
      },
    },
  ) as unknown as HTMLImageElement;

  const { dialog, stage, previewImage, calls } = createDialog(createRect(120, 200, 1200, 400));
  const handoff = createImagePreviewHandoff();

  handoff.sync(dialog, previewImage, origin, true);
  expect(calls).toHaveLength(1);
  expect(stage.style.getPropertyValue('clip-path')).toBe('inset(88px 0px -64px 0px)');
  expect(previewImage.style.getPropertyValue('clip-path')).toBe('');
  expect(origin.style.getPropertyValue('clip-path')).toContain('inset(0% 0% ');
  const openFrames = calls[0]?.keyframes ?? [];
  const openStart = parseInset(String(openFrames[0]?.clipPath));
  const scale = 856 / 1200;
  const crop = (400 * scale - 285) / 2;
  // Top edge is trimmed from y=10 down to header bottom y=88 (78px in viewport space).
  expect(openStart.top * scale - crop).toBeCloseTo(78, 1);
  expect(openStart.bottom * scale).toBeCloseTo(crop, 1);
  expect(openStart.round.startsWith('0px 0px ')).toBe(true);
  // Real thumbnail fades its behind-header strip out cleanly on open using opacity-only keyframes.
  expect(originCalls).toHaveLength(1);
  expect(originCalls[0]?.keyframes[0]?.opacity).toBe(1);
  expect(originCalls[0]?.keyframes[0]?.clipPath).toBeUndefined();
  expect(originCalls[0]?.keyframes.at(-1)?.opacity).toBe(0);

  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(stage.style.getPropertyValue('clip-path')).toBe('');
  expect(origin.style.getPropertyValue('clip-path')).toBe('');

  handoff.sync(dialog, previewImage, origin, false);
  expect(calls).toHaveLength(2);
  const closeFrames = calls[1]?.keyframes ?? [];
  expect(stage.style.getPropertyValue('clip-path')).toBe('inset(88px 0px -64px 0px)');
  expect(previewImage.style.getPropertyValue('clip-path')).toBe(
    String(closeFrames.at(-1)?.clipPath),
  );
  expect(origin.style.getPropertyValue('clip-path')).toContain('inset(0% 0% ');
  // Mid-air stop at crossing offset remains unclipped until the top edge actually reaches y=88.
  const crossingFrame = closeFrames.find(
    (stop) => typeof stop.offset === 'number' && stop.offset > 0.5 && stop.offset < 0.65,
  );
  expect(crossingFrame).toBeDefined();
  const crossing = parseInset(String(crossingFrame?.clipPath));
  expect(crossing.top).toBeCloseTo(crossing.bottom, 1);
  const closeEnd = parseInset(String(closeFrames.at(-1)?.clipPath));
  expect(closeEnd.top * scale - crop).toBeCloseTo(78, 1);
  expect(closeEnd.bottom * scale).toBeCloseTo(crop, 1);
  expect(closeEnd.round.startsWith('0px 0px ')).toBe(true);
  // Real thumbnail fades its behind-header strip back in with fill: both so glass blur does not pop.
  expect(originCalls).toHaveLength(2);
  expect(originCalls[1]?.options.fill).toBe('both');
  expect(originCalls[1]?.keyframes[0]?.opacity).toBe(0);
  expect(originCalls[1]?.keyframes[0]?.clipPath).toBeUndefined();
  expect(originCalls[1]?.keyframes.at(-1)?.opacity).toBe(1);

  // Finishing the close animation clears static clip guards and the origin attribute synchronously with dialog.close().
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(dialog.open).toBe(false);
  expect(origin.hasAttribute('data-neoverse-image-preview-origin')).toBe(false);
  expect(stage.style.getPropertyValue('clip-path')).toBe('');
  expect(previewImage.style.getPropertyValue('clip-path')).toBe('');
  expect(origin.style.getPropertyValue('clip-path')).toBe('');
});

test('does not keep a viewport-scrolled thumbnail sliced in mid-air after clearing sticky chrome', async () => {
  const { shell, makeNode, createDialog } = createHarness();
  const headerWrap = makeNode(
    'div',
    createRect(0, 0, 1440, 88),
    { position: 'sticky', zIndex: '20' },
    shell,
  );
  makeNode(
    'header',
    createRect(64, 16, 1312, 72),
    { backgroundColor: 'rgb(12, 16, 28)' },
    headerWrap,
  );
  const main = makeNode('main', createRect(0, 88, 1440, 2000), {}, shell);
  const origin = Object.assign(
    makeNode('img', createRect(264, -40, 855, 285), { borderTopLeftRadius: '16px' }, main),
    { complete: true, naturalWidth: 2172, naturalHeight: 724 },
  ) as unknown as HTMLImageElement;

  const { dialog, previewImage, calls } = createDialog(createRect(120, 200, 1200, 400));
  const handoff = createImagePreviewHandoff();

  handoff.sync(dialog, previewImage, origin, true);
  const openFrames = calls[0]?.keyframes ?? [];
  // Crossing offset is (-40 - 88) / (-40 - 200) = 128 / 240 ≈ 0.533; once cleared, top inset must be 0.
  const openCleared = openFrames.find(
    (stop) => typeof stop.offset === 'number' && stop.offset > 0.5 && stop.offset < 0.6,
  );
  expect(openCleared).toBeDefined();
  expect(parseInset(String(openCleared?.clipPath)).top).toBeCloseTo(0, 1);

  await new Promise((resolve) => setTimeout(resolve, 0));

  handoff.sync(dialog, previewImage, origin, false);
  const closeFrames = calls[1]?.keyframes ?? [];
  const closeCrossing = closeFrames.find(
    (stop) => typeof stop.offset === 'number' && stop.offset > 0.4 && stop.offset < 0.55,
  );
  expect(closeCrossing).toBeDefined();
  expect(parseInset(String(closeCrossing?.clipPath)).top).toBeCloseTo(0, 1);
  const closeEnd = parseInset(String(closeFrames.at(-1)?.clipPath));
  expect(closeEnd.top * (285 / 400)).toBeCloseTo(128, 1);
});

test('trims stacked sticky chrome in order from the viewport edge inward on narrow viewports', () => {
  const { shell, makeNode, createDialog } = createHarness({ width: 390, height: 844 });
  const headerWrap = makeNode(
    'div',
    createRect(0, 0, 390, 76),
    { position: 'sticky', zIndex: '20' },
    shell,
  );
  makeNode(
    'header',
    createRect(12, 8, 366, 68),
    { backgroundColor: 'rgb(12, 16, 28)' },
    headerWrap,
  );
  const main = makeNode('main', createRect(0, 76, 390, 2000), {}, shell);
  const page = makeNode('div', createRect(16, 80, 358, 1800), { position: 'relative' }, main);
  const rail = makeNode(
    'aside',
    createRect(16, 80, 358, 60),
    { position: 'sticky', zIndex: '2' },
    page,
  );
  makeNode(
    'div',
    createRect(16, 80, 358, 60),
    { backdropFilter: 'blur(16px)', backgroundColor: 'rgba(12, 16, 28, 0.7)' },
    rail,
  );
  const card = makeNode(
    'article',
    createRect(16, 40, 358, 1200),
    { position: 'relative', zIndex: '1' },
    page,
  );
  const origin = Object.assign(
    makeNode('img', createRect(24, 40, 342, 120), { borderTopLeftRadius: '12px' }, card),
    { complete: true, naturalWidth: 1200, naturalHeight: 400 },
  ) as unknown as HTMLImageElement;

  const { dialog, previewImage, calls } = createDialog(createRect(16, 320, 358, 120));
  const handoff = createImagePreviewHandoff();

  handoff.sync(dialog, previewImage, origin, true);
  handoff.sync(dialog, previewImage, origin, false);
  expect(calls).toHaveLength(2);
  const closeEnd = parseInset(String(calls[1]?.keyframes.at(-1)?.clipPath));
  // Both header (bottom 76) and stacked sticky rail (bottom 140) trim the top edge to y=140.
  expect(closeEnd.top).toBeCloseTo(100, 1);
  expect(closeEnd.bottom).toBeCloseTo(0, 1);
});

test('falls back to a modal fade when the thumbnail is completely occluded behind a floating header', () => {
  const { shell, makeNode, createDialog } = createHarness();
  const headerWrap = makeNode(
    'div',
    createRect(0, 0, 1440, 88),
    { position: 'sticky', zIndex: '20' },
    shell,
  );
  makeNode(
    'header',
    createRect(64, 16, 1312, 72),
    { backgroundColor: 'rgb(12, 16, 28)' },
    headerWrap,
  );
  const main = makeNode('main', createRect(0, 88, 1440, 2000), {}, shell);
  const card = makeNode(
    'article',
    createRect(64, -220, 1080, 1200),
    { position: 'relative', zIndex: '1' },
    main,
  );
  const origin = Object.assign(
    makeNode('img', createRect(264, -200, 856, 280), { borderTopLeftRadius: '16px' }, card),
    { complete: true, naturalWidth: 2172, naturalHeight: 724 },
  ) as unknown as HTMLImageElement;

  const { dialog, previewImage, calls } = createDialog();
  const handoff = createImagePreviewHandoff();

  handoff.sync(dialog, previewImage, origin, true);
  expect(calls).toHaveLength(0);
  expect(dialog.open).toBe(true);
});

test('ignores pointer-events:none overlays, narrow scrollbars, and lower-stacked elements', () => {
  const { body, shell, makeNode, createDialog } = createHarness();
  makeNode(
    'div',
    createRect(0, 0, 1440, 900),
    {
      position: 'fixed',
      zIndex: '99',
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      pointerEvents: 'none',
    },
    body,
  );
  makeNode(
    'div',
    createRect(1426, 88, 10, 800),
    { position: 'fixed', zIndex: '50', backgroundColor: 'rgba(255, 255, 255, 0.3)' },
    body,
  );
  makeNode(
    'div',
    createRect(0, 0, 1440, 400),
    { position: 'sticky', zIndex: '0', backgroundColor: 'rgb(8, 12, 20)' },
    shell,
  );
  const main = makeNode('main', createRect(0, 88, 1440, 2000), {}, shell);
  const card = makeNode(
    'article',
    createRect(64, 144, 1080, 1200),
    { position: 'relative', zIndex: '1' },
    main,
  );
  const origin = Object.assign(
    makeNode('img', createRect(264, 152, 855, 285), { borderTopLeftRadius: '16px' }, card),
    { complete: true, naturalWidth: 2172, naturalHeight: 724 },
  ) as unknown as HTMLImageElement;

  const { dialog, previewImage, calls } = createDialog();
  const handoff = createImagePreviewHandoff();

  handoff.sync(dialog, previewImage, origin, true);
  expect(calls).toHaveLength(1);
  const openStart = parseInset(String(calls[0]?.keyframes[0]?.clipPath));
  expect(openStart.top).toBeCloseTo(0, 1);
  expect(openStart.bottom).toBeCloseTo(0, 1);
  expect(openStart.left).toBeCloseTo(0, 1);
  expect(openStart.right).toBeCloseTo(0, 1);
  expect(openStart.round).not.toContain('0px');
});

test('clips the bottom edge against a fixed footer bar', () => {
  const { body, shell, makeNode, createDialog } = createHarness();
  makeNode(
    'footer',
    createRect(0, 820, 1440, 80),
    { position: 'fixed', zIndex: '30', backgroundColor: 'rgb(14, 18, 28)' },
    body,
  );
  const main = makeNode('main', createRect(0, 0, 1440, 2000), {}, shell);
  const origin = Object.assign(
    makeNode('img', createRect(264, 640, 856, 240), { borderTopLeftRadius: '16px' }, main),
    { complete: true, naturalWidth: 2172, naturalHeight: 724 },
  ) as unknown as HTMLImageElement;

  const { dialog, previewImage, calls } = createDialog(createRect(120, 200, 1200, 400));
  const handoff = createImagePreviewHandoff();

  handoff.sync(dialog, previewImage, origin, true);
  handoff.sync(dialog, previewImage, origin, false);
  const closeEnd = parseInset(String(calls[1]?.keyframes.at(-1)?.clipPath));
  const scale = 856 / 1200;
  const crop = (400 * scale - 240) / 2;
  // Bottom edge is trimmed from y=880 up to fixed footer top y=820 (60px in viewport space).
  expect(closeEnd.top * scale).toBeCloseTo(crop, 1);
  expect(closeEnd.bottom * scale - crop).toBeCloseTo(60, 1);
  for (const { keyframes } of calls) {
    for (const frame of keyframes) {
      expect(String(frame.transform)).toMatch(/scale\([\d.]+\)$/);
    }
  }
  expect(closeEnd.round.endsWith('0px 0px')).toBe(true);
});
