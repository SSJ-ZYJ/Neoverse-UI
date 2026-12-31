import { describe, expect, it, vi } from 'vitest';
import { glassRendererAttribute } from '../../index';
import {
  addBox,
  addGlass,
  flushMutations,
  installReducedTransparencyMedia,
  mockAnimation,
  mockDocumentMethod,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const canvasSelector = '[data-neoverse-glass-renderer-canvas]';

function addPage() {
  const page = document.createElement('section');
  const glass = addGlass({ left: 20 }, page);
  document.body.append(page);
  return { page, glass };
}

describe('Glass renderer transitions, mutations and reduced transparency', () => {
  registerGlassRendererSuiteHooks();

  it('tracks moving glass during CSS transitions and stops repainting when they finish', () => {
    const { page, glass } = addPage();
    let running = true;
    Object.defineProperty(page, 'getAnimations', {
      value: () => (running ? [{ playState: 'running' }] : []),
    });
    const { gl, frames } = mountScene();
    page.dispatchEvent(new Event('transitionrun', { bubbles: true }));
    expect(frames.size()).toBe(1);
    frames.flush(0);
    setRect(glass, { left: 80 });
    frames.flush(16);
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 80, 0, 240, 120);
    running = false;
    glass.remove();
    gl.drawArrays.mockClear();
    frames.flush(32);
    expect(document.querySelector(canvasSelector)).toBeNull();
    expect(gl.drawArrays).not.toHaveBeenCalled();
    expect(frames.size()).toBe(0);
  });

  it('ignores color-only theme transitions instead of scheduling edge repaints', () => {
    const { page } = addPage();
    const { frames } = mountScene();
    for (const propertyName of [
      'color',
      'background-color',
      'border-top-color',
      'border-left-color',
      'box-shadow',
      'text-shadow',
      'outline-color',
    ]) {
      for (const type of ['transitionrun', 'transitionend']) {
        page.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { propertyName }));
      }
    }
    expect(frames.size()).toBe(0);
  });

  it.each(['transform', 'width', 'opacity', '--neoverse-color-edge-light'])(
    'tracks %s transitions that can change the rim',
    (propertyName) => {
      const { page } = addPage();
      const { frames } = mountScene();
      const event = new Event('transitionrun', { bubbles: true });
      page.dispatchEvent(Object.assign(event, { propertyName }));
      expect(frames.size()).toBe(1);
    },
  );

  it.each(['transitionrun', 'animationstart'])(
    'ignores a distant opacity fade after %s',
    (type) => {
      addGlass();
      const badge = addBox('span', { left: 800 });
      const fade = mockAnimation(badge, [{ opacity: 0 }, { opacity: 1 }]);
      Object.defineProperty(badge, 'getAnimations', { value: () => [fade] });
      const { gl, frames } = mountScene();
      gl.clear.mockClear();
      const event = new Event(type, { bubbles: true });
      badge.dispatchEvent(Object.assign(event, { propertyName: 'opacity' }));
      frames.flush(16);
      expect(frames.size()).toBe(0);
      expect(gl.clear).not.toHaveBeenCalled();
    },
  );

  it('does not poll a dormant scene for an infinite animation', () => {
    const { page } = addPage();
    page.style.opacity = '0';
    const pulse = mockAnimation(page, [{ opacity: 0 }], { iterations: Number.POSITIVE_INFINITY });
    mockDocumentMethod('getAnimations', () => [pulse]);
    const { gl, frames } = mountScene();
    page.dispatchEvent(new Event('animationstart', { bubbles: true }));
    frames.flush(16);
    expect(frames.size()).toBe(0);
    expect(gl.createProgram).not.toHaveBeenCalled();
  });

  it('settles an overlapping sibling fade without a geometry change', () => {
    const card = addGlass();
    const cover = addBox('aside', { left: 200 });
    mockDocumentMethod('elementsFromPoint', (x) => (x >= 200 ? [cover, card] : [card]));
    const { gl, frames } = mountScene();
    const fade = mockAnimation(cover, [{ opacity: 1 }, { opacity: 0 }]);
    let active = true;
    mockDocumentMethod('getAnimations', () => (active ? [fade] : []));
    const event = new Event('transitionrun', { bubbles: true });
    cover.dispatchEvent(Object.assign(event, { propertyName: 'opacity' }));
    frames.flush(16);
    gl.uniform1f.mockClear();
    cover.style.opacity = '0';
    active = false;
    frames.flush(32);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_occluder_count' }, 0);
    expect(frames.size()).toBe(0);
  });

  it('tracks a CSS transform through an overflowing child and settles when it leaves', () => {
    const card = addGlass();
    const wrapper = addBox('div', { left: 700 });
    const child = addBox('span', { left: 500 }, '', wrapper);
    mockDocumentMethod('elementsFromPoint', (x) =>
      x >= child.getBoundingClientRect().left ? [child, card] : [card],
    );
    const { gl, frames } = mountScene();
    const slide = mockAnimation(wrapper, [{ transform: 'translateX(-300px)' }]);
    let active = true;
    Object.defineProperty(wrapper, 'getAnimations', { value: () => (active ? [slide] : []) });
    const start = new Event('transitionstart', { bubbles: true });
    wrapper.dispatchEvent(Object.assign(start, { propertyName: 'transform' }));
    gl.clear.mockClear();
    frames.flush(16);
    frames.flush(32);
    expect(gl.clear).not.toHaveBeenCalled();
    setRect(child, { left: 200 });
    frames.flush(48);
    const count = { name: 'u_occluder_count' };
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
    gl.uniform1f.mockClear();
    setRect(child, { left: 500 });
    frames.flush(64);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
    gl.clear.mockClear();
    frames.flush(80);
    active = false;
    frames.flush(96);
    expect(gl.clear).not.toHaveBeenCalled();
    expect(frames.size()).toBe(0);
  });

  it('clears a previous cover that leaves before the first CSS animation sample', () => {
    const card = addGlass();
    const cover = addBox('aside', { left: 200 });
    mockDocumentMethod('elementsFromPoint', (x) =>
      x >= cover.getBoundingClientRect().left ? [cover, card] : [card],
    );
    const { gl, frames } = mountScene();
    const count = { name: 'u_occluder_count' };
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
    gl.uniform1f.mockClear();
    const slide = mockAnimation(cover, [{ translate: '400px' }]);
    mockDocumentMethod('getAnimations', () => [slide]);
    cover.dispatchEvent(new Event('animationstart', { bubbles: true }));
    setRect(cover, { left: 600 });
    frames.flush(16);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
  });

  it('clears a cover when a whole CSS transition fits between display samples', () => {
    const card = addGlass();
    const cover = addBox('aside', { left: 200 });
    mockDocumentMethod('elementsFromPoint', (x) =>
      x >= cover.getBoundingClientRect().left ? [cover, card] : [card],
    );
    const { gl, frames } = mountScene();
    gl.uniform1f.mockClear();
    for (const type of ['transitionrun', 'transitionend']) {
      const event = new Event(type, { bubbles: true });
      cover.dispatchEvent(Object.assign(event, { propertyName: 'transform' }));
    }
    setRect(cover, { left: 600 });
    frames.flush(16);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_occluder_count' }, 0);
    expect(frames.size()).toBe(0);
  });

  it('fades glass edges with the surface and its ancestors, including fully hidden pages', () => {
    const page = document.createElement('section');
    const glass = addBox('article', {}, 'material-glass-elevated', page);
    glass.style.opacity = '0.5';
    page.style.opacity = '0.5';
    document.body.append(page);
    const { gl, renderer } = mountScene();
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_opacity' }, 0.125);
    page.style.opacity = '0';
    gl.drawArrays.mockClear();
    renderer.refresh();
    expect(gl.drawArrays).not.toHaveBeenCalled();
  });

  it('does not allocate a canvas when reduced transparency is initially active', () => {
    addGlass();
    installReducedTransparencyMedia(true);
    const { gl } = mountScene();
    expect(document.querySelector(canvasSelector)).toBeNull();
    expect(gl.createProgram).not.toHaveBeenCalled();
    expect(gl.drawArrays).not.toHaveBeenCalled();
  });

  it('releases and restores one shared canvas when reduced transparency changes', () => {
    addGlass();
    const transparency = installReducedTransparencyMedia();
    const { gl, frames, renderer } = mountScene();
    expect(document.querySelectorAll(canvasSelector)).toHaveLength(1);
    expect(transparency.listeners.size).toBe(1);
    window.dispatchEvent(new Event('scroll'));
    expect(frames.size()).toBe(1);
    transparency.setReduced(true);
    expect(frames.size()).toBe(0);
    expect(document.querySelector(canvasSelector)).toBeNull();
    expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);

    transparency.setReduced(false);
    expect(document.querySelectorAll(canvasSelector)).toHaveLength(1);
    expect(document.documentElement.getAttribute(glassRendererAttribute)).toBe('webgl');
    expect(gl.createProgram).toHaveBeenCalledTimes(2);
    expect(transparency.listeners.size).toBe(1);
    renderer.destroy();
    expect(transparency.listeners.size).toBe(0);
    expect(document.querySelector(canvasSelector)).toBeNull();
  });

  it('deduplicates explicit non-forced refreshes without recreating the shader program', () => {
    addBox('article', {}, 'material-glass-elevated');
    const { gl, renderer } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    renderer.refresh(false);
    renderer.refresh(false);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    renderer.refresh(true);
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    expect(gl.createProgram).toHaveBeenCalledTimes(1);
  });

  it('ignores decorative style mutations outside every Glass surface', async () => {
    addGlass();
    const decoration = document.createElement('span');
    document.body.append(decoration);
    const { gl, frames } = mountScene();
    gl.drawArrays.mockClear();
    decoration.style.opacity = '0.5';
    decoration.classList.add('is-typing');
    await flushMutations();
    expect(frames.size()).toBe(0);
    expect(gl.drawArrays).not.toHaveBeenCalled();
  });

  it('updates slider paint and readout without redrawing the enclosing Glass edge', async () => {
    const glass = addGlass();
    const fill = document.createElement('div');
    fill.className = 'ui-slider__fill';
    const readout = document.createElement('span');
    readout.className = 'ui-slider__readout';
    readout.textContent = '20';
    glass.append(fill, readout);
    const { gl, frames } = mountScene();
    gl.drawArrays.mockClear();
    fill.style.setProperty('--ui-slider-fill-span', '0.75');
    readout.textContent = '75';
    await flushMutations();
    expect(frames.size()).toBe(0);
    expect(gl.drawArrays).not.toHaveBeenCalled();
  });

  it('ignores text-only updates in fixed-size readouts but tracks structure and attributes', async () => {
    const glass = addGlass();
    const readout = document.createElement('span');
    readout.setAttribute('data-neoverse-static-readout', '');
    readout.textContent = '60';
    glass.append(readout);
    const { gl } = mountScene();
    // A synchronous frame callback must not block the next independent update.
    vi.mocked(window.requestAnimationFrame).mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    gl.drawArrays.mockClear();
    readout.textContent = '30';
    await flushMutations();
    expect(gl.drawArrays).not.toHaveBeenCalled();
    readout.append(document.createElement('span'));
    await flushMutations();
    expect(gl.drawArrays).toHaveBeenCalled();
    gl.drawArrays.mockClear();
    readout.style.width = '100px';
    await flushMutations();
    expect(gl.drawArrays).toHaveBeenCalled();
  });

  it.each(['class', 'surface style', 'descendant style', 'global theme'])(
    'repaints after a %s mutation',
    async (target) => {
      const glass = addGlass();
      const inner = document.createElement('span');
      glass.append(inner);
      const { gl, frames } = mountScene();
      gl.drawArrays.mockClear();
      try {
        if (target === 'class') glass.classList.add('is-updated');
        else if (target === 'surface style') glass.style.borderRadius = '12px';
        else if (target === 'descendant style') inner.style.opacity = '0.5';
        else document.documentElement.dataset.theme = 'dark';
        await flushMutations();
        frames.flush(1000);
        expect(gl.drawArrays).toHaveBeenCalledTimes(1);
      } finally {
        if (target === 'global theme') delete document.documentElement.dataset.theme;
      }
    },
  );
});
