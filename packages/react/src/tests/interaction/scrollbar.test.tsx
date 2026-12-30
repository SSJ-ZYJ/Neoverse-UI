import { expect, test } from 'bun:test';
import { act } from 'react';
import { renderToString } from 'react-dom/server';
import { UiScrollbar } from '../../components/surfaces/scrollbar';
import { withBrowser } from '../browser.test-support';

test('document scrollbar stays visible while hovered or dragged and hides afterwards', () =>
  withBrowser(async ({ browser, container, hydrate, render }) => {
    const html = browser.document.documentElement;
    Object.defineProperty(browser, 'innerHeight', { value: 800 });
    Object.defineProperty(html, 'scrollHeight', { configurable: true, value: 1600 });
    Object.defineProperty(html, 'clientHeight', { value: 800 });
    const fixture = <UiScrollbar autoHideMs={40} hideNative={false} />;
    container.innerHTML = renderToString(fixture);
    await hydrate(fixture);
    const waitForHide = () => Bun.sleep(100);
    const track = container.querySelector('.ui-scrollbar');
    const thumb = container.querySelector('.ui-scrollbar__thumb');
    if (!track || !thumb) throw new Error('Scrollbar elements are missing');
    Object.defineProperty(thumb, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ top: 0, bottom: 400, height: 400 }),
    });

    await act(async () => {
      track.dispatchEvent(new browser.PointerEvent('pointerenter', { pointerType: 'mouse' }));
      await waitForHide();
    });
    expect(track.getAttribute('data-visible')).toBe('true');
    await act(async () => {
      track.dispatchEvent(new browser.PointerEvent('pointerleave', { pointerType: 'mouse' }));
      await waitForHide();
    });
    expect(track.getAttribute('data-visible')).toBe('false');

    await act(async () => {
      Object.defineProperty(html, 'scrollHeight', { value: 3200 });
      browser.dispatchEvent(new browser.Event('popstate'));
      const { promise, resolve } = Promise.withResolvers<void>();
      browser.requestAnimationFrame(() => resolve());
      await promise;
    });
    expect(track.getAttribute('data-visible')).toBe('true');
    expect(thumb.getAttribute('style')).toMatch(/height:\s*25%/);

    await act(async () => {
      browser.dispatchEvent(new browser.Event('scroll'));
      for (const pointerId of [1, 2]) {
        thumb.dispatchEvent(
          new browser.PointerEvent('pointerdown', { button: 0, clientY: 20, pointerId }),
        );
      }
      thumb.dispatchEvent(new browser.PointerEvent('pointerup', { pointerId: 2 }));
      await waitForHide();
    });
    expect(track.className).toContain('ui-scrollbar--dragging');
    expect(track.getAttribute('data-visible')).toBe('true');
    await act(async () => {
      thumb.dispatchEvent(new browser.PointerEvent('pointerup', { pointerId: 1 }));
      await waitForHide();
    });
    expect(track.getAttribute('data-visible')).toBe('false');
    await render(<UiScrollbar />);
    expect(html.classList.contains('ui-scrollbar-target')).toBe(true);
    await render(<UiScrollbar nativeOnly />);
    expect(track.hasAttribute('hidden')).toBe(true);
    expect(html.classList.contains('ui-scrollbar-target')).toBe(false);
    await render(<UiScrollbar />);
    expect(track.hasAttribute('hidden')).toBe(false);
    expect(html.classList.contains('ui-scrollbar-target')).toBe(true);
    const viewport = document.createElement('section');
    document.body.append(viewport);
    await render(<UiScrollbar target={viewport} />);
    expect(html.classList.contains('ui-scrollbar-target')).toBe(false);
    expect(viewport.classList.contains('ui-scrollbar-target')).toBe(true);
    await render(<UiScrollbar target={null} />);
    expect(viewport.classList.contains('ui-scrollbar-target')).toBe(false);
    expect(html.classList.contains('ui-scrollbar-target')).toBe(false);
    expect(track.hasAttribute('hidden')).toBe(true);
  }));
