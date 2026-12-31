import { describe, expect, it, onTestFinished, vi } from 'vitest';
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
    const { renderer, gl, frames, hitTest } = scene([overlay, card]);
    setRect(overlay, edgeBox);
    setRect(card, { ...cardBox, top: 96 });
    renderer.refresh(false);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
    expect(distant.getBoundingClientRect).not.toHaveBeenCalled();

    gl.uniform1f.mockClear();
    hitTest.mockClear();
    setRect(overlay, away);
    group.dispatchEvent(new Event('scroll'));
    frames.flush(32);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
    expect(hitTest).toHaveBeenCalledTimes(5);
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

  it('scrolls a long disjoint document list without probing every rim', () => {
    const rows = Array.from({ length: 80 }, (_, index) =>
      addGlass({ top: 20 + index * 8, height: 6 }),
    );
    const footer = addGlass({ left: 400, top: 400 });
    footer.style.position = 'fixed';
    const note = addBox('aside', { left: 280, top: 180, width: 100 });
    const { frames, hitTest, gl } = scene([footer, note, ...rows]);
    const scroll = vi.spyOn(window, 'scrollY', 'get');
    for (const [frame, offset] of [4, 8, 0].entries()) {
      scroll.mockReturnValue(offset);
      for (const [index, row] of rows.entries()) {
        setRect(row, { top: 20 + index * 8 - offset, height: 6 });
      }
      setRect(note, { left: 280, top: 180 - offset, width: 100 });
      vi.mocked(note.getBoundingClientRect).mockClear();
      window.dispatchEvent(new Event('scroll'));
      frames.flush(32 + 16 * frame);
      expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 0, 20 - offset, 240, 6);
      expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 400, 400, 240, 120);
      expect(note.getBoundingClientRect).toHaveBeenCalledTimes(1);
      gl.uniform4f.mockClear();
    }
    expect(hitTest).not.toHaveBeenCalled();
  });

  it('measures the current window through jumps, reversals and a late layout change', async () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(500);
    const scope = document.createElement('section');
    scope.dataset.neoverseGlassOcclusion = 'surfaces';
    document.body.append(scope);
    const scroll = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    let y = 0;
    const rows = Array.from({ length: 120 }, (_, index) => {
      const row = addGlass({}, scope);
      vi.mocked(row.getBoundingClientRect).mockImplementation(
        () => new DOMRect(20, 100 * index - y, 210 + index, 40),
      );
      return row;
    });
    const sticky = addGlass({ left: 510, top: 4, width: 116, height: 36 });
    sticky.style.position = 'sticky';
    const { frames, gl } = scene([]);
    const query = vi.spyOn(document, 'querySelectorAll');
    const step = (offset: number, tick: number) => {
      y = offset;
      scroll.mockReturnValue(offset);
      gl.uniform4f.mockClear();
      window.dispatchEvent(new Event('scroll'));
      frames.flush(tick);
    };
    step(26, 32);
    for (const row of rows) vi.mocked(row.getBoundingClientRect).mockClear();
    query.mockClear();
    for (const [i, offset] of [52, 6840, 10455, 140].entries()) {
      step(offset, 48 + i * 16);
      const first = Math.ceil(offset / 100);
      expect(gl.uniform4f).toHaveBeenCalledWith(
        { name: 'u_rect' },
        20,
        first * 100 - offset,
        first + 210,
        40,
      );
      expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 510, 4, 116, 36);
      expect(
        gl.uniform4f.mock.calls.filter(([slot]) => slot.name === 'u_rect').length,
      ).toBeLessThan(8);
    }
    expect(query.mock.calls.some(([selector]) => selector.includes('material-glass-subtle'))).toBe(
      false,
    );
    expect(
      rows.reduce((n, el) => n + vi.mocked(el.getBoundingClientRect).mock.calls.length, 0),
    ).toBeLessThan(60);
    const far = rows.at(-1);
    if (!far) throw new Error('Missing last row');
    setRect(far, { left: 360, top: 160, width: 77 });
    far.classList.add('moved');
    await flushMutations();
    step(152, 128);
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 360, 160, 77, 120);
  });

  it('retains a fixed projection only while its rim stays uncovered', () => {
    const dock = addGlass({ left: 520, top: 80, width: 114, height: 48 });
    dock.style.position = 'fixed';
    const row = addGlass(cardBox);
    const cover = addBox('aside', { left: 505, top: 310, width: 40, height: 20 });
    const scroll = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    const copy = vi.fn();
    const { gl, frames } = mountScene();
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(12000);
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');
    context.mockImplementation(function (this: HTMLCanvasElement, kind) {
      return kind === '2d' ? ({ canvas: this, drawImage: copy } as never) : (gl as never);
    });
    mockDocumentMethod('elementsFromPoint', (x, y) =>
      [cover, dock, row].filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.left <= x && x < rect.right && rect.top <= y && y < rect.bottom;
      }),
    );
    const tick = (offset: number) => {
      gl.uniform1f.mockClear();
      gl.uniform4f.mockClear();
      copy.mockClear();
      scroll.mockReturnValue(offset);
      setRect(row, { ...cardBox, top: 100 - offset });
      window.dispatchEvent(new Event('scroll'));
      frames.flush(offset * 16);
    };
    tick(1);
    tick(2);
    expect(copy).not.toHaveBeenCalled();
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 110, 98, 200, 120);
    setRect(cover, { left: 505, top: 89, width: 40, height: 20 });
    tick(3);
    expect(copy).toHaveBeenCalledOnce();
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
    setRect(cover, { left: 505, top: 310, width: 40, height: 20 });
    tick(4);
    expect(copy).toHaveBeenCalledOnce();
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
  });

  it('settles to final positions once, even when script scrolling dispatches scrollend every tick', () => {
    const row = addGlass(cardBox);
    const { gl, frames } = scene([]);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    for (let tick = 1; tick <= 4; tick++) {
      setRect(row, { ...cardBox, top: 100 - tick });
      document.dispatchEvent(new Event('scroll'));
      document.dispatchEvent(new Event('scrollend'));
      frames.flush(tick * 32);
      vi.advanceTimersByTime(40);
      expect(frames.size()).toBe(0);
    }
    setRect(row, { ...cardBox, top: 79 });
    gl.uniform4f.mockClear();
    vi.advanceTimersByTime(200);
    frames.flush(300);
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 110, 79, 200, 120);
    expect(frames.size()).toBe(0);
  });

  it('probes only the edge reached by a sticky sibling on nested scroll', () => {
    const port = addBox('div', { width: 360, height: 320 });
    port.style.overflow = 'auto';
    const card = addGlass(cardBox, port);
    const neighbor = addGlass({ ...cardBox, left: 440 });
    const cover = addBox('aside', { ...edgeBox, top: 48, height: 10 }, '', port);
    cover.style.position = 'sticky';
    const { frames, hitTest, gl } = scene([cover, card, neighbor]);
    const scroll = (offset: number, timestamp: number) => {
      gl.uniform1f.mockClear();
      hitTest.mockClear();
      setRect(card, { ...cardBox, top: 100 - offset });
      port.dispatchEvent(new Event('scroll'));
      frames.flush(timestamp);
    };
    scroll(12, 32);
    expect(hitTest).not.toHaveBeenCalled();
    scroll(64, 48);
    expect(hitTest).toHaveBeenCalledWith(120, 53);
    expect(hitTest.mock.calls.every(([x]) => x < 360)).toBe(true);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
    scroll(0, 64);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
    expect(gl.uniform1f).not.toHaveBeenCalledWith(count, 1);
    expect(hitTest).not.toHaveBeenCalled();
  });

  it.each(['document', 'nested'])(
    'rechecks ordinary content on %s scroll under a stationary Glass edge during motion',
    (source) => {
      const card = addGlass(cardBox);
      card.style.position = 'fixed';
      const port = source === 'nested' ? addBox('div', cardBox) : document.body;
      if (source === 'nested') port.style.pointerEvents = 'none';
      const content = addBox('div', away, '', port);
      content.style.pointerEvents = 'auto';
      const { gl, frames, hitTest } = scene([content, card]);
      const animation = mockAnimation(card, [{ opacity: '0.9' }]);
      mockDocumentMethod('getAnimations', () => [animation]);
      card.dispatchEvent(new Event(motionWakeEventName, { bubbles: true }));
      frames.flush(32);
      expect(hitTest).not.toHaveBeenCalled();

      const scroll = vi.spyOn(window, 'scrollY', 'get');
      const move = (offset: number, timestamp: number) => {
        gl.uniform1f.mockClear();
        hitTest.mockClear();
        setRect(content, { ...away, left: away.left - offset });
        if (source === 'document') scroll.mockReturnValue(offset);
        (source === 'document' ? window : port).dispatchEvent(new Event('scroll'));
        frames.flush(timestamp);
      };
      move(320, 48);
      expect(hitTest).toHaveBeenCalled();
      expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
      move(0, 64);
      expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
      expect(hitTest).not.toHaveBeenCalled();
    },
  );

  it.each(['document', 'nested'])(
    'rechecks ordinary content scrolling under a stationary Glass edge (%s)',
    (source) => {
      const card = addGlass(cardBox);
      const port = source === 'nested' ? addBox('div', { width: 0, height: 0 }) : document.body;
      const content = addBox('div', away, '', port);
      const { gl, frames, hitTest } = scene([content, card]);
      const scroll = vi.spyOn(window, 'scrollY', 'get');
      const target = source === 'nested' ? port : window;
      setRect(content, edgeBox);
      if (source === 'document') scroll.mockReturnValue(320);
      target.dispatchEvent(new Event('scroll'));
      frames.flush(32);
      expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
      gl.uniform1f.mockClear();
      hitTest.mockClear();
      setRect(content, away);
      if (source === 'document') scroll.mockReturnValue(0);
      target.dispatchEvent(new Event('scroll'));
      frames.flush(48);
      expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
      expect(hitTest).not.toHaveBeenCalled();
    },
  );

  it('retains the tracked intersection probe as a narrow cover scrolls past a fixed rim', () => {
    const card = addGlass(cardBox);
    card.style.position = 'fixed';
    const box = { ...away, top: 111, height: 10 };
    const cover = addBox('aside', box);
    cover.dataset.neoverseGlassOccluder = '';
    const { gl, hitTest, frames } = scene([cover, card]);
    const scroll = vi.spyOn(window, 'scrollX', 'get').mockReturnValue(320);
    setRect(cover, { ...box, left: 90 });
    window.dispatchEvent(new Event('scroll'));
    frames.flush(32);
    expect(hitTest).toHaveBeenCalledTimes(1);
    expect(hitTest).toHaveBeenCalledWith(120, 116);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 1);
    gl.uniform1f.mockClear();
    hitTest.mockClear();
    setRect(cover, box);
    scroll.mockReturnValue(0);
    window.dispatchEvent(new Event('scroll'));
    frames.flush(48);
    expect(gl.uniform1f).toHaveBeenCalledWith(count, 0);
    expect(hitTest).not.toHaveBeenCalled();
  });
});
