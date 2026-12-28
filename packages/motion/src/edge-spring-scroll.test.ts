import { afterEach, describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { attachEdgeSpringScroll, type EdgeSpringScrollOptions } from './index.js';

const windows: Window[] = [];

afterEach(() => {
  for (const browser of windows.splice(0)) browser.close();
});

function setup(options: EdgeSpringScrollOptions = {}) {
  const browser = new Window();
  windows.push(browser);
  const view = browser as unknown as typeof window;
  const scroller = view.document.createElement('div');
  const extent = view.document.createElement('div');
  const content = view.document.createElement('button');
  extent.style.overflow = 'clip';
  extent.append(content);
  scroller.append(extent);
  view.document.body.append(scroller);
  let captured: number | undefined;
  Object.defineProperties(scroller, {
    clientWidth: { value: 300 },
    scrollWidth: { value: 1300 },
  });
  scroller.setPointerCapture = (id) => {
    captured = id;
  };
  scroller.hasPointerCapture = (id) => captured === id;
  scroller.releasePointerCapture = () => {
    captured = undefined;
  };
  let frameId = 0;
  const frames = new Map<number, FrameRequestCallback>();
  view.requestAnimationFrame = (callback) => {
    frames.set(++frameId, callback);
    return frameId;
  };
  view.cancelAnimationFrame = (id) => frames.delete(id);
  const advance = (time: number) => {
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback(time);
  };
  const pointer = (type: string, time: number, x: number, y = 0) => {
    const event = new view.PointerEvent(type, {
      pointerId: 1,
      isPrimary: true,
      clientX: x,
      clientY: y,
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(event, 'timeStamp', { value: time });
    return content.dispatchEvent(event);
  };
  const media = new view.EventTarget();
  let reduced = false;
  Object.defineProperty(media, 'matches', { get: () => reduced });
  Object.defineProperty(view, 'matchMedia', { value: () => media });
  const reduce = () => {
    reduced = true;
    media.dispatchEvent(new view.Event('change'));
  };
  scroller.style.touchAction = 'manipulation';
  content.style.transform = 'scale(0.8)';
  const detach = attachEdgeSpringScroll(scroller, content, options);
  const offset = () => Number.parseFloat(content.style.translate) || 0;
  return { scroller, content, view, pointer, advance, offset, detach, reduce };
}

describe('attachEdgeSpringScroll', () => {
  test('a canceled pull returns critically without crossing the edge, even after dropped frames', () => {
    for (const interval of [8, 16, 100]) {
      const { scroller, pointer, advance, offset } = setup({
        edgeMax: 40,
        edgeResistance: 0.5,
        springFrequency: 0.01,
      });
      pointer('pointerdown', 0, 0);
      pointer('pointermove', 20, 80);
      expect(scroller.scrollLeft).toBe(0);
      expect(offset()).toBeCloseTo(20);
      pointer('pointercancel', 20, 80);
      let previous = offset();
      for (let elapsed = interval; elapsed < 100; elapsed += interval) {
        advance(20 + elapsed);
        expect(offset()).toBeLessThan(previous);
        previous = offset();
      }
      advance(120);
      // A critically damped spring released from rest retains 2/e after one time constant.
      expect(offset()).toBeCloseTo(14.71518, 4);
      advance(1020);
      expect(offset()).toBe(0);
    }
  });

  test('a fast reversal cannot cross the resting edge and a new press catches the return', () => {
    const { pointer, advance, offset } = setup();
    pointer('pointerdown', 0, 0);
    pointer('pointermove', 60, 600);
    pointer('pointermove', 80, 10);
    const released = offset();
    expect(released).toBeGreaterThan(0);
    pointer('pointerup', 80, 10);
    advance(100);
    const returning = offset();
    expect(returning).toBeGreaterThan(0);
    expect(returning).toBeLessThan(released);
    pointer('pointerdown', 101, 20);
    advance(300);
    expect(offset()).toBe(returning);
    pointer('pointermove', 301, 30);
    expect(offset()).toBeGreaterThan(returning);
    pointer('pointerup', 302, 30);
    advance(1300);
    expect(offset()).toBe(0);
  });

  test('coasting respects friction and reaches the same position even on a late frame', () => {
    function swipe(inertiaFriction: number, interval: number) {
      const { pointer, advance, scroller } = setup({ inertiaFriction });
      pointer('pointerdown', 0, 100);
      pointer('pointermove', 50, 50);
      pointer('pointerup', 50, 50);
      for (let time = 50 + interval; time < 250; time += interval) advance(time);
      advance(250);
      return scroller.scrollLeft;
    }
    expect(swipe(0, 20)).toBe(50);
    const slower = swipe(0.8, 8);
    expect(slower).toBeGreaterThan(50);
    const faster = swipe(0.95, 16);
    expect(faster).toBeGreaterThan(slower);
    expect(swipe(0.95, 200)).toBeCloseTo(faster, 5);
  });

  test('a late frame includes the elapsed spring return after coasting into the far edge', () => {
    function hitEdge(interval: number) {
      const { pointer, advance, scroller, offset } = setup();
      scroller.scrollLeft = 920;
      pointer('pointerdown', 0, 100);
      pointer('pointermove', 40, 40);
      pointer('pointerup', 40, 40);
      for (let time = 40 + interval; time < 180; time += interval) advance(time);
      advance(180);
      expect(scroller.scrollLeft).toBe(1000);
      const rebound = offset();
      expect(rebound).toBeLessThan(0);
      advance(1400);
      expect(offset()).toBe(0);
      return rebound;
    }
    expect(hitEdge(8)).toBeCloseTo(hitEdge(140), 5);
  });

  test('vertical intent and small taps keep native activation; only horizontal drags consume a click', () => {
    const actions: string[] = [];
    const { pointer, scroller, content, view, advance } = setup({
      dragThreshold: 12,
      onPress: () => actions.push('press'),
      onDragStart: () => actions.push('drag'),
    });
    content.addEventListener('click', () => actions.push('activate'));
    const click = (detail: number) =>
      content.dispatchEvent(
        new view.MouseEvent('click', { detail, bubbles: true, cancelable: true }),
      );
    pointer('pointerdown', 0, 90);
    expect(pointer('pointermove', 10, 80)).toBe(true);
    pointer('pointerup', 20, 80);
    expect(click(1)).toBe(true);
    pointer('pointerdown', 30, 100);
    expect(pointer('pointermove', 40, 90, 20)).toBe(true);
    expect(pointer('pointermove', 50, 60, 20)).toBe(true);
    pointer('pointerup', 60, 60, 20);
    expect(scroller.scrollLeft).toBe(0);
    pointer('pointerdown', 70, 90);
    expect(pointer('pointermove', 80, 20, 5)).toBe(false);
    pointer('pointerup', 600, 20, 5);
    expect(click(0)).toBe(true);
    expect(click(1)).toBe(false);
    advance(900);
    expect(scroller.scrollLeft).toBe(70);
    expect(actions).toEqual(['press', 'activate', 'press', 'press', 'drag', 'activate']);
  });

  test('switching to reduced motion stops the return but keeps direct scrolling', () => {
    const { pointer, advance, offset, reduce, scroller } = setup();
    pointer('pointerdown', 0, 0);
    pointer('pointermove', 20, 100);
    pointer('pointerup', 20, 100);
    expect(offset()).toBeGreaterThan(0);
    reduce();
    expect(offset()).toBe(0);
    advance(120);
    expect(offset()).toBe(0);
    pointer('pointerdown', 130, 100);
    pointer('pointermove', 150, 200);
    expect(offset()).toBe(0);
    pointer('pointermove', 170, 10);
    pointer('pointerup', 170, 10);
    advance(400);
    expect(scroller.scrollLeft).toBe(90);
  });

  test('detaching cancels pending motion and releases an active drag without disturbing transforms', () => {
    for (const active of [false, true]) {
      const { pointer, advance, offset, detach, scroller, content } = setup();
      pointer('pointerdown', 0, 0);
      pointer('pointermove', 10, 120);
      expect(scroller.hasPointerCapture(1)).toBe(true);
      if (!active) pointer('pointerup', 10, 120);
      detach();
      expect(scroller.hasPointerCapture(1)).toBe(false);
      expect(scroller.style.touchAction).toBe('manipulation');
      expect(content.style.transform).toBe('scale(0.8)');
      expect(pointer('pointermove', 20, -30)).toBe(true);
      pointer('pointerdown', 30, 100);
      expect(pointer('pointermove', 40, 20)).toBe(true);
      advance(90);
      expect(offset()).toBe(0);
      expect(scroller.scrollLeft).toBe(0);
    }
  });
});
