import { describe, expect, it, vi } from 'vitest';
import { motionWakeEventName } from '../../motion-tracking';
import {
  addBox,
  addGlass,
  glassCanvas,
  installResizeObserver,
  mockAnimation,
  mockDocumentMethod,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const cardBox = { left: 20, top: 20, width: 200, height: 100 };

function animatedCard(keyframes: Keyframe[], running: boolean) {
  const card = addBox('article', cardBox, 'material-glass-elevated');
  const animation = mockAnimation(card, keyframes);
  const getAnimations = () => (running ? [animation] : []);
  mockDocumentMethod('getAnimations', getAnimations);
  Object.defineProperty(card, 'getAnimations', { value: getAnimations });
  return {
    card,
    start() {
      running = true;
      card.dispatchEvent(new Event('transitionrun', { bubbles: true }));
    },
    stop() {
      running = false;
    },
  };
}

describe('Glass motion tracking', () => {
  registerGlassRendererSuiteHooks();

  it('tracks WAAPI animations via document.getAnimations and neoverse-motion-start', () => {
    const badge = document.createElement('span');
    document.body.append(badge);
    const box = { left: 100, top: 40, width: 48, height: 32 };
    const neighbor = addBox('button', box, 'ui-button material-glass-subtle');
    const width = mockAnimation(badge, [{ width: '80px' }, { width: '140px' }]);
    let active = true;
    mockDocumentMethod('getAnimations', () => (active ? [width] : []));
    const { gl, frames } = mountScene({ maxDevicePixelRatio: 1 });

    badge.dispatchEvent(new Event(motionWakeEventName, { bubbles: true }));
    expect(frames.size()).toBe(1);
    setRect(neighbor, { ...box, left: 132 });
    frames.flush(1000);
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 132, 40, 48, 32);
    expect(frames.size()).toBe(1);

    setRect(neighbor, { ...box, left: 160 });
    active = false;
    frames.flush(1004);
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 160, 40, 48, 32);
    expect(frames.size()).toBe(0);
  });

  it('observes distant WAAPI transforms without rendering or enumerating the scene per tick', () => {
    const card = addGlass(cardBox);
    const icon = addBox('span', { left: 600 });
    const label = addBox('span', { left: 900 });
    const { gl, frames } = mountScene();
    const animations = [
      mockAnimation(icon, [{ transform: 'translateY(-3px)' }]),
      mockAnimation(label, [{ translate: '0 -2px' }]),
    ];
    mockDocumentMethod('getAnimations', () => animations);
    icon.dispatchEvent(new Event(motionWakeEventName, { bubbles: true }));
    gl.clear.mockClear();
    frames.flush(16);
    vi.mocked(card.getBoundingClientRect).mockClear();
    const query = vi.spyOn(document, 'querySelectorAll');
    frames.flush(32);
    frames.flush(48);
    expect(card.getBoundingClientRect).toHaveBeenCalledTimes(2);
    expect(query).not.toHaveBeenCalled();
    animations.length = 0;
    frames.flush(64);
    expect(gl.clear).not.toHaveBeenCalled();
    expect(frames.size()).toBe(0);
  });

  it('checks the final WAAPI position even if the cover lands on a rim after its last tick', () => {
    const card = addGlass(cardBox);
    const cover = addBox('span', { left: 500 });
    mockDocumentMethod('elementsFromPoint', (x) =>
      x >= cover.getBoundingClientRect().left ? [cover, card] : [card],
    );
    const { gl, frames } = mountScene();
    const animation = mockAnimation(cover, [{ transform: 'translateX(-300px)' }]);
    let active = true;
    mockDocumentMethod('getAnimations', () => (active ? [animation] : []));
    cover.dispatchEvent(new Event(motionWakeEventName, { bubbles: true }));
    frames.flush(16);
    gl.uniform1f.mockClear();
    active = false;
    setRect(cover, { left: 200 });
    frames.flush(32);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_occluder_count' }, 1);
    expect(frames.size()).toBe(0);
  });

  it('tracks scroll and active motion at 240 Hz without retaining the previous rim', () => {
    const motion = animatedCard([{ translate: '0px 0px' }, { translate: '40px 0px' }], false);
    const { gl, frames } = mountScene({ maxDevicePixelRatio: 1 });
    for (const [index, left] of [24, 28, 32, 16, 20].entries()) {
      gl.uniform4f.mockClear();
      setRect(motion.card, { ...cardBox, left });
      window.dispatchEvent(new Event('scroll'));
      frames.flush(1000 + index * 4);
      expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, left, 20, 200, 100);
    }

    gl.clear.mockClear();
    motion.start();
    for (let index = 0; index < 5; index += 1) {
      setRect(motion.card, { ...cardBox, left: 20 + index * 8 });
      frames.flush(1024 + index * 4);
    }
    expect(gl.clear).toHaveBeenCalledTimes(5);
    motion.stop();
    frames.flush(1044);
    expect(frames.size()).toBe(0);
  });

  it('settles after scrolling even while a document thumb animation stays running', () => {
    const card = addBox('article', cardBox, 'material-glass-elevated');
    const thumb = addBox('div', { width: 8, height: 80 }, 'ui-scrollbar__thumb');
    const travel = mockAnimation(thumb, [{ translate: '0 0' }, { translate: '0 720px' }]);
    mockDocumentMethod('getAnimations', () => [travel]);
    const { gl, frames } = mountScene({ maxDevicePixelRatio: 1 });
    gl.uniform4f.mockClear();
    setRect(card, { ...cardBox, top: 8 });
    window.dispatchEvent(new Event('scroll'));
    frames.flush(1000);
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 20, 8, 200, 100);
    expect(frames.size()).toBe(0);
  });

  it('ignores infinite internal decorative animations and view-transition pseudo masks', () => {
    const button = addBox('button', { width: 100, height: 32 }, 'ui-button material-glass-subtle');
    const spinner = document.createElement('svg');
    spinner.className = 'ui-loading-indicator';
    button.append(spinner);
    const slider = document.createElement('span');
    slider.className = 'ui-segmented-control__slider';
    const statusDot = document.createElement('span');
    statusDot.className = 'ui-status-indicator__dot';
    document.body.append(slider, statusDot);

    const infinite = { iterations: Number.POSITIVE_INFINITY };
    const tone = '--neoverse-button-tone-color';
    const animations = [
      mockAnimation(spinner, [{ transform: 'rotate(360deg)' }], infinite),
      mockAnimation(statusDot, [{ opacity: 0, transform: 'scale(2)' }], infinite),
      mockAnimation(slider, [{ translate: '60px 0px' }]),
      mockAnimation(document.documentElement, [{ opacity: 0 }], {
        pseudoElement: '::view-transition-old(root)',
      }),
      mockAnimation(button, [{ backgroundColor: 'blue' }], {
        transitionProperty: 'background-color',
      }),
      mockAnimation(button, [{ [tone]: 'blue' }], { transitionProperty: tone }),
    ];
    mockDocumentMethod('getAnimations', () => animations);
    const { gl, frames } = mountScene({ maxDevicePixelRatio: 1 });
    gl.clear.mockClear();

    spinner.dispatchEvent(new Event('animationstart', { bubbles: true }));
    slider.dispatchEvent(new Event('transitionrun', { bubbles: true }));
    button.dispatchEvent(
      Object.assign(new Event('transitionrun', { bubbles: true }), { propertyName: tone }),
    );
    frames.flush(1000);
    expect(frames.size()).toBe(0);
    expect(gl.clear).not.toHaveBeenCalled();
  });

  it('forces one settle frame after an opacity exit completes even with unchanged rect', () => {
    const motion = animatedCard([{ opacity: 1 }, { opacity: 0 }], true);
    const { gl, frames } = mountScene({ maxDevicePixelRatio: 1 });
    motion.start();
    frames.flush(1000);
    motion.stop();
    motion.card.style.opacity = '0';
    const canvas = glassCanvas();
    gl.drawArrays.mockClear();
    frames.flush(1016);
    expect(canvas.isConnected).toBe(false);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    expect(frames.size()).toBe(0);
  });

  it('repaints synchronously inside ResizeObserver callbacks', () => {
    const { resize } = installResizeObserver();
    const card = addBox(
      'article',
      { left: 10, top: 20, width: 120, height: 60 },
      'material-glass-elevated',
    );
    const { gl, frames } = mountScene({ maxDevicePixelRatio: 1 });
    setRect(card, { left: 10, top: 20, width: 180, height: 80 });
    resize();
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 10, 20, 180, 80);
    expect(frames.size()).toBe(0);
  });

  it('repaints only retained Glass when a surface resizes during an excluded transition', () => {
    const { resize } = installResizeObserver();
    const route = addBox('article', { left: 40, top: 80 }, 'material-glass-elevated');
    const dock = addBox(
      'nav',
      { left: 50, top: 400, width: 240, height: 48 },
      'material-glass-elevated',
    );
    const { gl, renderer } = mountScene();
    renderer.suspend({ exclude: route });
    gl.drawArrays.mockClear();

    setRect(route, { left: 60, top: 80, height: 180 });
    resize(route);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    setRect(dock, { left: 30, top: 400, width: 280, height: 48 });
    resize(dock);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 30, 400, 280, 48);
  });
});
