import { expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { UiDistribution } from '../../index.js';

test('readers get a named count list and a precise ring even for a single rare result', () => {
  const { document } = new Window();
  const html = renderToStaticMarkup(
    <UiDistribution
      label="Total"
      aria-label="Results"
      items={[
        { id: 'common', label: 'Common', value: 10000 },
        { id: 'empty', label: 'Empty', value: 0 },
        { id: 'rare', label: 'Rare', value: 1, tone: 'warning' },
      ]}
    />,
  );
  document.body.innerHTML = html;
  expect(document.querySelector('dl')?.getAttribute('aria-label')).toBe('Results');
  expect(Array.from(document.querySelectorAll('dt'), (term) => term.textContent)).toEqual([
    'Total',
    'Common',
    'Empty',
    'Rare',
  ]);
  expect(Array.from(document.querySelectorAll('dd'), (count) => count.textContent)).toEqual([
    '10001',
    '10000',
    '0',
    '1',
  ]);
  const segment = document.querySelector('svg[aria-hidden="true"] circle[data-tone="warning"]');
  expect(html).toContain('pathLength="10001"');
  expect(segment?.getAttribute('stroke-dasharray')).toBe('1 10001');
  expect(segment?.getAttribute('stroke-dashoffset')).toBe('-10000');
});

test('readers see zero and an unsegmented ring when there are no results', () => {
  const { document } = new Window();
  document.body.innerHTML = renderToStaticMarkup(<UiDistribution label="Results" items={[]} />);
  expect(document.querySelector('dd')?.textContent).toBe('0');
  expect(document.querySelectorAll('svg circle')).toHaveLength(1);
  expect(document.querySelector('circle[stroke-dasharray]')).toBeNull();
});

test('readers compare independent counts without an extra total or duplicate announcements', () => {
  const { document } = new Window();
  document.body.innerHTML = renderToStaticMarkup(
    <UiDistribution
      label="Interests"
      variant="bars"
      items={[
        { id: 'first', label: 'First', value: 3 },
        { id: 'second', label: 'Second', value: 6 },
        { id: 'last', label: 'Last', value: 0 },
      ]}
    />,
  );
  expect(document.querySelector('dl')?.getAttribute('aria-label')).toBe('Interests');
  expect(Array.from(document.querySelectorAll('dd'), (count) => count.textContent)).toEqual([
    '3',
    '6',
    '0',
  ]);
  const bars = document.querySelectorAll('[role="progressbar"][aria-hidden="true"]');
  expect(Array.from(bars, (bar) => bar.getAttribute('aria-valuemax'))).toEqual(['6', '6', '6']);
  expect(Array.from(bars, (bar) => bar.getAttribute('aria-valuenow'))).toEqual(['3', '6', '0']);
});
