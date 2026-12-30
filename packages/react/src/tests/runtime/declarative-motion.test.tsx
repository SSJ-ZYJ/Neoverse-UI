import { expect, test } from 'bun:test';
import { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { sharedElementAttrs, UiCollapse, UiReveal, UiStagger } from '../../index.js';
import { immediateFrames, withBrowser } from '../browser.test-support';

test('UiReveal and UiStagger keep content accessible in SSR markup without hiding', () => {
  const html = renderToStaticMarkup(
    <UiReveal as="section" variant="rise" fade={false}>
      <p {...sharedElementAttrs('hero')}>Visible in SSR</p>
      <UiStagger as="ul" trigger="visible" step={50}>
        <li>First</li>
        <li>Second</li>
      </UiStagger>
    </UiReveal>,
  );

  expect(html).toContain('Visible in SSR');
  expect(html).toContain('data-neoverse-page-morph="hero"');
  expect(html).not.toContain('data-neoverse-reveal="pending"');
  expect(html).not.toContain('opacity:0');
});

test('UiCollapse emits closed guards in SSR and toggles visibility at runtime', async () => {
  const collapse = (open: boolean) => (
    <UiCollapse open={open} animate={false}>
      <p>Expandable detail</p>
    </UiCollapse>
  );
  const closed = renderToStaticMarkup(<UiCollapse open={false}>Expandable detail</UiCollapse>);
  expect(closed).toContain('hidden=""');
  expect(closed).toContain('aria-hidden="true"');

  await withBrowser(async ({ browser, container, render }) => {
    await render(collapse(false));
    const panel = container.firstElementChild;
    if (!(panel instanceof browser.HTMLElement)) throw new Error('Missing collapse panel');
    expect(panel.hidden).toBe(true);
    expect(panel.getAttribute('aria-hidden')).toBe('true');
    await render(collapse(true));
    expect(panel.hidden).toBe(false);
    expect(panel.hasAttribute('aria-hidden')).toBe(false);
  }, immediateFrames);
});

test('UiReveal and UiStagger configure attributes on mount and reveal on focusin', () =>
  withBrowser(async ({ browser, container, render }) => {
    await render(
      <UiReveal variant="pop" delay={30}>
        <UiStagger as="ul" variant="rise" step={40}>
          <li>One</li>
          <li>Two</li>
        </UiStagger>
      </UiReveal>,
    );
    const reveal = container.firstElementChild;
    const [first, second] = container.querySelectorAll('li');
    expect(reveal?.getAttribute('data-neoverse-motion')).toBe('pop');
    expect(reveal?.getAttribute('data-neoverse-reveal')).toBe('pending');
    expect(first?.getAttribute('data-neoverse-motion')).toBe('rise');
    expect(second?.style.getPropertyValue('--neoverse-motion-enter-delay')).toBe('40ms');
    await act(() => {
      reveal?.dispatchEvent(new browser.Event('focusin', { bubbles: true }));
    });
    expect(reveal?.getAttribute('data-neoverse-reveal')).toBe('entering');
  }, immediateFrames));
