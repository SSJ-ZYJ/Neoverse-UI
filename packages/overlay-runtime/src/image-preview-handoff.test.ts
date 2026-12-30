import { expect, test } from 'bun:test';
import { createImagePreviewHandoff } from './image-preview-handoff.js';
import { createRect } from './image-preview-occlusion.js';

const occluder = 'data-neoverse-glass-occluder';
const masked = 'data-neoverse-image-preview-origin';
type Branch = { children: Branch[] };
type Flight = { keyframes: Keyframe[]; options: KeyframeAnimationOptions };

function createHarness(width = 1440, height = 900, base = createRect(120, 200, 1200, 400)) {
  const viewport = createRect(0, 0, width, height);
  const view = Object.assign(new EventTarget(), {
    innerWidth: width,
    innerHeight: height,
    getComputedStyle: (node: HTMLElement) => node.style,
    matchMedia: () => ({ matches: false }),
  });
  const doc = Object.assign(new EventTarget(), { activeElement: null, defaultView: view });

  function node(
    tag: string,
    parent: Branch | null,
    rect = viewport,
    style: Partial<CSSStyleDeclaration> = {},
  ) {
    const attributes = new Map<string, string>();
    const inline = new Map<string, string>();
    const element = Object.assign(new EventTarget(), {
      ownerDocument: doc,
      tagName: tag.toUpperCase(),
      isConnected: true,
      parentElement: parent,
      children: [] as Branch[],
      getBoundingClientRect: () => rect,
      getAttribute: (name: string) => attributes.get(name) ?? null,
      setAttribute: (name: string, value: string) => attributes.set(name, value),
      removeAttribute: (name: string) => attributes.delete(name),
      hasAttribute: (name: string) => attributes.has(name),
      style: {
        position: 'static',
        visibility: 'visible',
        overflowX: 'visible',
        overflowY: 'visible',
        objectFit: 'fill',
        ...style,
        getPropertyValue: (name: string) => inline.get(name) ?? '',
        getPropertyPriority: () => '',
        setProperty: (name: string, value: string) => inline.set(name, value),
        removeProperty: (name: string) => inline.delete(name),
      },
    });
    parent?.children.push(element);
    return element;
  }

  const html = node('html', null);
  const body = node('body', html);
  Object.assign(doc, { documentElement: html, body });
  const shell = node('div', body, viewport, { isolation: 'isolate' });
  const modal = node('dialog', body, viewport, { position: 'fixed' });
  const scrim = node('div', modal, viewport, {
    transitionDuration: '300ms',
    transitionTimingFunction: 'ease',
  });
  const stage = node('div', modal, createRect(0, 0, width, height - 64));
  const closed = Promise.withResolvers<void>();
  const dialog = Object.assign(modal, {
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
  }) as unknown as HTMLDialogElement;

  const calls: Flight[] = [];
  const originCalls: Flight[] = [];
  const opened = Promise.withResolvers<void>();
  function image(parent: Branch, rect: DOMRect, style: Partial<CSSStyleDeclaration> = {}) {
    const flights = parent === stage ? calls : originCalls;
    return Object.assign(node('img', parent, rect, { borderTopLeftRadius: '16px', ...style }), {
      complete: true,
      naturalWidth: 1200,
      naturalHeight: 400,
      animate(keyframes: Keyframe[], options: KeyframeAnimationOptions) {
        flights.push({ keyframes, options });
        return { cancel: opened.resolve, finished: Promise.resolve() };
      },
    }) as unknown as HTMLImageElement;
  }

  const createPhoto = () => image(stage, base, { borderTopLeftRadius: '12px' });
  const previewImage = createPhoto();
  const handoff = createImagePreviewHandoff();
  function sync(origin: HTMLImageElement | null, open: boolean, photo = previewImage) {
    handoff.sync(dialog, photo, origin, open);
  }
  return {
    body,
    shell,
    node,
    image,
    dialog,
    stage,
    previewImage,
    createPhoto,
    calls,
    originCalls,
    opened: opened.promise,
    closed: closed.promise,
    sync,
    clear: handoff.clear,
  };
}

function coldPreview() {
  const scene = createHarness();
  const { previewImage } = scene;
  const origin = scene.image(scene.shell, createRect(60, 90, 300, 100));
  Object.assign(previewImage, { complete: false, naturalWidth: 0, naturalHeight: 0 });
  function finish(success = true) {
    Object.assign(previewImage, {
      complete: true,
      naturalWidth: success ? 1200 : 0,
      naturalHeight: success ? 400 : 0,
    });
    previewImage.dispatchEvent(new Event(success ? 'load' : 'error'));
  }
  return { ...scene, origin, finish };
}

test('a delayed photo flies once from the current thumbnail and shields the page until return', async () => {
  const { dialog, origin, calls, finish, closed, sync } = coldPreview();
  sync(origin, false);
  expect(dialog.hasAttribute(occluder)).toBe(false);
  sync(origin, true);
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
  sync(origin, false);
  expect(calls).toHaveLength(2);
  expect(dialog.getAttribute(occluder)).toBe('topmost');
  await closed;
  expect(dialog.open).toBe(false);
  expect(dialog.hasAttribute(occluder)).toBe(false);
  expect(origin.hasAttribute(masked)).toBe(false);
});

test('changing photos discards the old load and flies the cached replacement immediately', () => {
  const { dialog, origin, calls, finish, createPhoto, sync, clear } = coldPreview();
  sync(origin, true);
  sync(origin, true, createPhoto());
  expect(calls).toHaveLength(1);
  finish();
  expect(calls).toHaveLength(1);
  expect(origin.hasAttribute(masked)).toBe(true);
  expect(dialog.getAttribute(occluder)).toBe('topmost');
  clear();
  expect(origin.hasAttribute(masked)).toBe(false);
  expect(dialog.hasAttribute(occluder)).toBe(false);
});

for (const action of ['close', 'unmount', 'error', 'no thumbnail']) {
  test(`a pending photo cannot start a flight after dismissal: ${action}`, async () => {
    const { dialog, origin, calls, finish, closed, sync, clear } = coldPreview();
    const thumbnail = action === 'no thumbnail' ? null : origin;
    sync(thumbnail, true);
    if (action === 'error') finish(false);
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute(occluder)).toBe('topmost');
    if (action === 'unmount') {
      clear();
      dialog.close();
    } else {
      sync(thumbnail, false);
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
    const { shell, image, calls, sync } = createHarness();
    const origin = image(shell, createRect(300, 100, 200, 200), {
      objectFit: fit,
      objectPosition: '75% 50%',
    });
    sync(origin, true);
    sync(origin, false);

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

function belowStickyHeader(rect: DOMRect, frosted = false) {
  const scene = createHarness();
  const { node, shell, image } = scene;
  const wrap = node('div', shell, createRect(0, 0, 1440, 88), { position: 'sticky', zIndex: '20' });
  const surface = frosted
    ? { backdropFilter: 'blur(18px)', backgroundColor: 'rgba(10, 14, 24, 0.72)' }
    : { backgroundColor: 'rgb(12, 16, 28)' };
  node('header', wrap, createRect(64, 16, 1312, 72), surface);
  const main = node('main', shell, createRect(0, 88, 1440, 2000));
  const card = node('article', main, createRect(64, rect.top - 10, 1080, 1200), {
    position: 'relative',
    zIndex: '1',
  });
  return { ...scene, origin: image(card, rect) };
}

test('clips both flights at a sticky header and restores the thumbnail on close', async () => {
  const { dialog, origin, previewImage, stage, calls, originCalls, opened, closed, sync } =
    belowStickyHeader(createRect(264, 10, 856, 285), true);
  const scale = 856 / 1200;
  const crop = (400 * scale - 285) / 2;

  for (const open of [true, false]) {
    sync(origin, open);
    expect(calls).toHaveLength(open ? 1 : 2);
    expect(originCalls).toHaveLength(calls.length);
    const frames = calls.at(-1)?.keyframes ?? [];
    const edge = open ? frames[0] : frames.at(-1);
    const inset = parseInset(String(edge?.clipPath));
    expect(inset.top * scale - crop).toBeCloseTo(78, 1);
    expect(inset.bottom * scale).toBeCloseTo(crop, 1);
    expect(inset.round.startsWith('0px 0px ')).toBe(true);
    expect(stage.style.getPropertyValue('clip-path')).toBe('inset(88px 0px -64px 0px)');
    expect(previewImage.style.getPropertyValue('clip-path')).toBe(
      open ? '' : String(edge?.clipPath),
    );
    expect(origin.style.getPropertyValue('clip-path')).toContain('inset(0% 0% ');

    const fade = originCalls.at(-1);
    expect(fade?.keyframes[0]?.opacity).toBe(open ? 1 : 0);
    expect(fade?.keyframes[0]?.clipPath).toBeUndefined();
    expect(fade?.keyframes.at(-1)?.opacity).toBe(open ? 0 : 1);
    if (open) {
      await opened;
    } else {
      expect(fade?.options.fill).toBe('both');
      const crossing = frames.find(({ offset }) => Number(offset) > 0.5 && Number(offset) < 0.65);
      const atHeader = parseInset(String(crossing?.clipPath));
      expect(atHeader.top).toBeCloseTo(atHeader.bottom, 1);
      await closed;
    }
    expect(stage.style.getPropertyValue('clip-path')).toBe('');
    expect(origin.style.getPropertyValue('clip-path')).toBe('');
  }
  expect(dialog.open).toBe(false);
  expect(origin.hasAttribute(masked)).toBe(false);
  expect(previewImage.style.getPropertyValue('clip-path')).toBe('');
});

test('a scrolled thumbnail is no longer sliced after clearing sticky chrome', async () => {
  const { origin, calls, sync, opened } = belowStickyHeader(createRect(264, -40, 855, 285));
  sync(origin, true);
  await opened;
  sync(origin, false);
  // The thumbnail clears the header 128px into a 240px flight.
  for (const [index, offset] of [128 / 240, 112 / 240].entries()) {
    const crossing = calls[index]?.keyframes.find(
      (frame) => Math.abs(Number(frame.offset) - offset) < 0.001,
    );
    expect(parseInset(String(crossing?.clipPath)).top).toBeCloseTo(0, 1);
  }
  const end = parseInset(String(calls[1]?.keyframes.at(-1)?.clipPath));
  expect(end.top * (285 / 400)).toBeCloseTo(128, 1);
});

test('trims stacked sticky chrome in order from the viewport edge inward on narrow viewports', () => {
  const { shell, node, image, calls, sync } = createHarness(
    390,
    844,
    createRect(16, 320, 358, 120),
  );
  const header = node('div', shell, createRect(0, 0, 390, 76), {
    position: 'sticky',
    zIndex: '20',
  });
  node('header', header, createRect(12, 8, 366, 68), { backgroundColor: 'rgb(12, 16, 28)' });
  const page = node('main', shell, createRect(16, 80, 358, 1800), { position: 'relative' });
  const railBox = createRect(16, 80, 358, 60);
  const rail = node('aside', page, railBox, { position: 'sticky', zIndex: '2' });
  node('div', rail, railBox, { backdropFilter: 'blur(16px)' });
  const card = node('article', page, createRect(16, 40, 358, 1200), {
    position: 'relative',
    zIndex: '1',
  });
  const origin = image(card, createRect(24, 40, 342, 120), { borderTopLeftRadius: '12px' });
  sync(origin, true);
  sync(origin, false);
  const end = parseInset(String(calls[1]?.keyframes.at(-1)?.clipPath));
  // Header ends at y=76, sticky rail at y=140. Both must trim the thumbnail.
  expect(end.top).toBeCloseTo(100, 1);
  expect(end.bottom).toBeCloseTo(0, 1);
});

test('a thumbnail fully hidden by the header falls back to a modal fade', () => {
  const { dialog, origin, calls, sync } = belowStickyHeader(createRect(264, -200, 856, 280));
  sync(origin, true);
  expect(calls).toHaveLength(0);
  expect(dialog.open).toBe(true);
});

test('ignores pointer-transparent overlays, narrow scrollbars and lower stacking contexts', () => {
  const { body, shell, node, image, calls, sync } = createHarness();
  const fixed = { position: 'fixed', zIndex: '50', backgroundColor: 'rgba(255, 255, 255, 0.3)' };
  node('div', body, createRect(0, 0, 1440, 900), { ...fixed, pointerEvents: 'none' });
  node('div', body, createRect(1426, 88, 10, 800), fixed);
  node('div', shell, createRect(0, 0, 1440, 400), {
    position: 'sticky',
    zIndex: '0',
    backgroundColor: 'rgb(8, 12, 20)',
  });
  const card = node('article', shell, createRect(64, 144, 1080, 1200), {
    position: 'relative',
    zIndex: '1',
  });
  sync(image(card, createRect(264, 152, 855, 285)), true);
  const inset = parseInset(String(calls[0]?.keyframes[0]?.clipPath));
  expect(inset).toMatchObject({ top: 0, bottom: 0, left: 0, right: 0 });
  expect(inset.round).not.toContain('0px');
});

test('clips the bottom edge against a fixed footer bar', () => {
  const { body, shell, node, image, calls, sync } = createHarness();
  node('footer', body, createRect(0, 820, 1440, 80), {
    position: 'fixed',
    zIndex: '30',
    backgroundColor: 'rgb(14, 18, 28)',
  });
  const origin = image(shell, createRect(264, 640, 856, 240));
  sync(origin, true);
  sync(origin, false);
  const end = parseInset(String(calls[1]?.keyframes.at(-1)?.clipPath));
  const scale = 856 / 1200;
  const crop = (400 * scale - 240) / 2;
  expect(end.top * scale).toBeCloseTo(crop, 1);
  expect(end.bottom * scale - crop).toBeCloseTo(60, 1);
  expect(end.round.endsWith('0px 0px')).toBe(true);
  for (const { keyframes } of calls) {
    for (const frame of keyframes) expect(String(frame.transform)).toMatch(/scale\([\d.]+\)$/);
  }
});
