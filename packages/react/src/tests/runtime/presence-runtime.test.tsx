import { expect, test } from 'bun:test';
import { presenceVanishClassName } from '@neoverse-ui/motion';
import type { Element, Window } from 'happy-dom';
import { act } from 'react';
import { UiPresence } from '../../components/motion/presence.js';
import { immediateFrames, withBrowser } from '../browser.test-support';

function presence(show: boolean) {
  return (
    <UiPresence show={show} as="span" variant="pop" origin="top">
      <span>Content</span>
    </UiPresence>
  );
}

function withPresence(
  run: (fixture: {
    browser: Window;
    mounted: Element;
    current: () => Element | null;
    show: (visible: boolean) => Promise<void>;
  }) => Promise<void>,
) {
  return withBrowser(async ({ browser, container, render }) => {
    const show = (visible: boolean) => render(presence(visible));
    await show(true);
    const current = () => container.firstElementChild;
    const mounted = current();
    if (!mounted) throw new Error('Missing presence region');
    await run({ browser, mounted, current, show });
  }, immediateFrames);
}

function cssAnimation(animationName: string) {
  return Object.assign(new EventTarget(), { animationName, playState: 'running' });
}

function registerAnimations(node: Element, animations: () => EventTarget[]) {
  Object.defineProperty(node, 'getAnimations', {
    value: () => (node.classList.contains(presenceVanishClassName) ? animations() : []),
  });
}

test('UiPresence stays visible until its registered exit finishes', () =>
  withPresence(async ({ browser, mounted, current, show }) => {
    const exit = cssAnimation(presenceVanishClassName);
    const unrelated = cssAnimation('spinner');
    registerAnimations(mounted, () => [unrelated, exit]);
    await show(false);
    expect(current()).toBe(mounted);
    expect(mounted.className).toContain('nv-vanish');
    expect(mounted.hasAttribute('inert')).toBe(true);

    await act(() => {
      const end = new browser.Event('animationend', { bubbles: true });
      Object.defineProperty(end, 'animationName', { value: presenceVanishClassName });
      mounted.firstElementChild?.dispatchEvent(end);
      unrelated.dispatchEvent(new Event('finish'));
    });
    expect(current()).toBe(mounted);
    await act(() => {
      exit.dispatchEvent(new Event('finish'));
    });
    expect(current()).toBeNull();
  }));

test('a re-open during the exit cancels the departure without remounting', () =>
  withPresence(async ({ mounted, current, show }) => {
    const interrupted = Promise.withResolvers<void>();
    const firstExit = Object.assign(cssAnimation(presenceVanishClassName), {
      finished: interrupted.promise,
    });
    const secondExit = cssAnimation(presenceVanishClassName);
    let exit: EventTarget = firstExit;
    registerAnimations(mounted, () => [exit]);

    await show(false);
    expect(current()?.className).toContain('nv-vanish');
    await show(true);
    expect(current()).toBe(mounted);
    expect(mounted.className).not.toContain('nv-vanish');
    expect(mounted.hasAttribute('inert')).toBe(false);
    expect(mounted.className).toContain('nv-appear');

    exit = secondExit;
    await show(false);
    await act(async () => {
      firstExit.dispatchEvent(new Event('cancel'));
      interrupted.reject(new Error('Interrupted exit'));
    });
    expect(current()).toBe(mounted);
    expect(mounted.hasAttribute('inert')).toBe(true);
    await act(() => {
      secondExit.dispatchEvent(new Event('cancel'));
    });
    expect(current()).toBeNull();
  }));

test('a hidden document retires the inert branch even without an animation event', () =>
  withPresence(async ({ browser, mounted, current, show }) => {
    registerAnimations(mounted, () => [cssAnimation(presenceVanishClassName)]);
    await show(false);
    expect(mounted.hasAttribute('inert')).toBe(true);
    await act(() => {
      Object.defineProperty(browser.document, 'hidden', { value: true });
      browser.document.dispatchEvent(new browser.Event('visibilitychange'));
    });
    expect(current()).toBeNull();
  }));

test('an unrelated registered animation does not leave the hidden region mounted', () =>
  withPresence(async ({ mounted, current, show }) => {
    registerAnimations(mounted, () => [cssAnimation('spinner')]);
    await show(false);
    expect(current()).toBeNull();
  }));

test('without motion CSS, UiPresence mounts on show and removes the region on hide', () =>
  withBrowser(async ({ container, render }) => {
    await render(presence(false));
    expect(container.firstElementChild).toBeNull();
    await render(presence(true));
    expect(container.firstElementChild?.className).toContain('nv-appear');
    await render(presence(false));
    expect(container.firstElementChild).toBeNull();
  }, immediateFrames));
