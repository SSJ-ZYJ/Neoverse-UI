import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';

import { UiEmptyState } from '../../components/display/empty-state.js';
import { UiPresence } from '../../components/motion/presence.js';

test('UiPresence renders the shared Motion attributes and entrance class', () => {
  const markup = renderToStaticMarkup(
    <UiPresence as="span" className="consumer-presence" origin="top" show variant="pop">
      Presence content
    </UiPresence>,
  );

  expect(markup).toContain('data-neoverse-motion="pop"');
  expect(markup).toContain('data-neoverse-motion-origin="top"');
  expect(markup).toContain('class="nv-appear consumer-presence"');
  expect(markup).toContain('>Presence content</span>');
  expect(markup).not.toContain('nv-vanish');
});

test('foreground presence keeps the surface separate from empty-state content', () => {
  const markup = renderToStaticMarkup(
    <UiPresence show contentReveal failsafeMs={400}>
      <UiEmptyState title="Nothing here" action={<button type="button">Retry</button>} />
    </UiPresence>,
  );
  expect(markup).toContain('data-neoverse-motion-content=""');
  expect(markup).toContain('data-neoverse-content-reveal=""><h3');
  expect(markup).toContain('data-neoverse-content-reveal=""><button');
  expect(markup).not.toContain('failsafeMs');
});

test('UiPresence stays unmounted when initially hidden', () => {
  const markup = renderToStaticMarkup(
    <UiPresence show={false} variant="veil">
      Hidden content
    </UiPresence>,
  );

  expect(markup).toBe('');
});
