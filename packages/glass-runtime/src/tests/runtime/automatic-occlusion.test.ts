import { describe, expect, it, vi } from 'vitest';
import { motionWakeEventName } from '../../motion-tracking';
import {
  addBox,
  addGlass,
  flushMutations,
  mockAnimation,
  mockDocumentMethod,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const cardBox = { left: 110, top: 100, width: 200, height: 120 };
const edgeBox = { left: 90, top: 140, width: 40, height: 40 };
const away = { ...edgeBox, left: 410 };
const count = { name: 'u_occluder_count' };

function scene(stack: Element[]) {
  const hitTest = vi.fn((x: number, y: number) =>
    stack.filter((element) => {
      const rect = element.getBoundingClientRect();
      return x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;
    }),
  );
  mockDocumentMethod('elementsFromPoint', hitTest);
  const { gl, frames, renderer } = mountScene();
  frames.flush(16);
  hitTest.mockClear();
  gl.uniform1f.mockClear();
  return { gl, frames, renderer, hitTest };
}

describe('Automatic Glass occlusion', () => {
  registerGlassRendererSuiteHooks();

  it('moves a disjoint card and Dock without probing them or a stationary neighbor', () => {
    const card = addGlass(cardBox);
    const neighbor = addGlass({ ...cardBox, left: 360 });
    const dock = addGlass({ left: 200, top: 490, height: 48 });
    const footer = addBox('footer', { left: 130, top: 580, height: 28 });
    footer.style.position = 'fixed';
    const { gl, renderer, hitTest } = scene([footer, dock, neighbor, card]);
    for (const offset of [2, 5, 8]) {
      setRect(card, { ...cardBox, top: 100 - offset });
      setRect(dock, { left: 200 - offset, top: 490, width: 240 + 2 * offset, height: 48 });
      renderer.refresh(false);
    }
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 192, 490, 256, 48);
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 110, 92, 200, 120);
    expect(hitTest).not.toHaveBeenCalled();
  });

  it('keeps an unmarked overlay in sync as it moves and restacks without moving the card', async () => {
    const card = addGlass(cardBox);
    const overlay = addBox('aside', away);
    const stack = [overlay, card];
    const { gl, frames } = scene(stack);
    setRect(overlay, edgeBox);
    overlay.style.transform = 'translateX(-320px)';
    await flushMutations();
    frames.flush(32);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
    gl.uniform1f.mockClear();
    stack.reverse();
    overlay.classList.add('underlay');
    await flushMutations();
    frames.flush(48);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
    gl.uniform1f.mockClear();
    stack.reverse();
    overlay.style.zIndex = '20';
    await flushMutations();
    frames.flush(64);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
  });

  it('follows a newly animated sibling across a stationary edge and clears its final mask', () => {
    const card = addGlass(cardBox);
    const wrapper = addBox('div', away);
    const badge = addBox('span', away, '', wrapper);
    const { gl, frames } = scene([badge, card]);
    let active = true;
    const animation = mockAnimation(wrapper, [{ transform: 'translateX(-320px)' }]);
    mockDocumentMethod('getAnimations', () => (active ? [animation] : []));
    wrapper.dispatchEvent(new Event(motionWakeEventName, { bubbles: true }));
    frames.flush(32);
    gl.uniform1f.mockClear();
    setRect(badge, edgeBox);
    frames.flush(48);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
    gl.uniform1f.mockClear();
    setRect(badge, away);
    active = false;
    frames.flush(64);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
  });

  it('reuses distant branches only until another sibling starts moving', () => {
    const card = addGlass(cardBox);
    const footer = addBox('footer', away);
    const menu = addBox('div', away, '', footer);
    const { frames, gl, hitTest } = scene([menu, card]);
    const animations = [mockAnimation(card, [{ translate: '0px -6px' }])];
    mockDocumentMethod('getAnimations', () => animations);
    card.dispatchEvent(new Event(motionWakeEventName, { bubbles: true }));
    frames.flush(32);
    vi.mocked(menu.getBoundingClientRect).mockClear();
    setRect(card, { ...cardBox, top: 96 });
    frames.flush(48);
    expect(menu.getBoundingClientRect).not.toHaveBeenCalled();
    expect(hitTest).not.toHaveBeenCalled();

    animations.push(mockAnimation(menu, [{ translate: '-320px' }]));
    setRect(menu, edgeBox);
    frames.flush(64);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
    gl.uniform1f.mockClear();
    animations.pop();
    setRect(menu, away);
    frames.flush(80);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
  });

  it('falls back to the browser for a complex branch without walking all its leaves', () => {
    const card = addGlass(cardBox);
    const group = document.createElement('div');
    document.body.append(group);
    for (let i = 0; i < 120; i++) group.append(document.createElement('span'));
    const distant = addBox('span', away, '', group);
    const overlay = addBox('aside', away, '', group);
    const { renderer, gl } = scene([overlay, card]);
    setRect(overlay, edgeBox);
    setRect(card, { ...cardBox, top: 96 });
    renderer.refresh(false);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
    expect(distant.getBoundingClientRect).not.toHaveBeenCalled();
  });

  it('checks paint order for a narrow ordinary overlay between the fixed probes', async () => {
    const card = addGlass(cardBox);
    const cover = addBox('aside', { ...edgeBox, top: 111, height: 10 });
    const stack = [cover, card];
    const { gl, frames, hitTest } = scene(stack);
    stack.reverse();
    cover.dataset.layer = 'behind';
    await flushMutations();
    frames.flush(32);
    expect(hitTest).toHaveBeenCalledWith(120, 116);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
    gl.uniform1f.mockClear();
    stack.reverse();
    cover.dataset.layer = 'front';
    await flushMutations();
    frames.flush(48);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
  });

  it('rechecks ordinary content scrolling under a stationary Glass edge', () => {
    const card = addGlass(cardBox);
    const content = addBox('div', away);
    const { gl, frames } = scene([content, card]);
    setRect(content, edgeBox);
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(320);
    window.dispatchEvent(new Event('scroll'));
    frames.flush(32);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
  });
});
