import { expect, test } from 'bun:test';
import { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  UiDivider,
  UiInput,
  UiInputGroup,
  UiNumberInput,
  UiOTPInput,
  UiProgress,
  UiSlider,
  UiSpinner,
  UiTag,
} from '../../index.js';
import { withBrowser } from '../browser.test-support';

test('expansion adapters render their shared semantics on the server', () => {
  const html = renderToStaticMarkup(
    <div>
      <UiDivider variant="strong" label="Section" />
      <UiDivider orientation="vertical" />
      <UiDivider decorative />
      <UiSpinner label="Loading projects" color="teal" labelColor="navy" duration={1250} />
      <UiProgress value={64} label="Build" showValue ariaLabel="Build progress" />
      <UiTag selected interactive removable removeLabel="Remove Design">
        Design
      </UiTag>
      <UiInputGroup prefix={<span>https://</span>} suffix={<span>.dev</span>} ariaLabel="Address">
        <UiInput defaultValue="neoverse" aria-label="Project name" />
      </UiInputGroup>
      <UiSlider value={[20, 60]} ariaLabel="Visible range" />
      <UiNumberInput value={4} ariaLabel="Seats" />
      <UiOTPInput value="123" length={6} separator="-" groupSize={3} ariaLabel="Code" />
    </div>,
  );
  expect(html).toMatch(/<div[^>]*data-neoverse-size-motion=""[^>]*role="separator"/);
  expect(html).toContain('aria-orientation="vertical"');
  expect(html).toContain('>Section</span>');
  expect(html).toMatch(/<div[^>]*ui-divider[^>]*aria-hidden="true"/);
  expect(html).toContain('role="status"');
  expect(html).toContain('Loading projects');
  expect(html).toContain('color:teal');
  expect(html).toContain('color:navy');
  expect(html).toContain('--neoverse-spinner-duration:1250ms');
  expect(html).toMatch(/<div[^>]*data-neoverse-size-motion=""[^>]*role="progressbar"/);
  expect(html).toContain('aria-valuenow="64"');
  expect(html).toContain('aria-valuetext="64%"');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain('aria-label="Remove Design"');
  expect(html).toMatch(/<fieldset[^>]* aria-label="Address"/);
  expect(html).toContain('ui-input-group__addon--prefix');
  expect(html).toContain('ui-input-group__addon--suffix');
  expect(html.match(/type="range"/g)).toHaveLength(2);
  expect(html).toContain('aria-label="Visible range Minimum"');
  expect(html).toContain('aria-label="Visible range Maximum"');
  expect(html).toContain('role="spinbutton"');
  expect(html).toContain('aria-valuenow="4"');
  expect(html).toMatch(/autocomplete="one-time-code"/i);
  expect(html.match(/ui-otp__separator/g)).toHaveLength(1);
});

test('UiNumberInput exposes raw drafts without announcing stale or rejected numbers', () => {
  const render = (draft: string) =>
    renderToStaticMarkup(
      <UiNumberInput
        value={30}
        draft={draft}
        min={8}
        max={120}
        validateDraft={(raw) => /^\d+$/.test(raw)}
      />,
    );
  for (const raw of ['', '0', '7', '8.5', '1e2', '121', '30.']) {
    const html = render(raw);
    expect(html).toContain(`value="${raw}"`);
    expect(html).toContain('aria-invalid="true"');
    expect(html).not.toContain('aria-valuenow');
  }
  for (const raw of ['8', '014', '120']) {
    const html = render(raw);
    expect(html).toContain(`value="${raw}"`);
    expect(html).toContain(`aria-valuenow="${Number(raw)}"`);
    expect(html).not.toContain('aria-invalid="true"');
  }

  const decimal = renderToStaticMarkup(
    <UiNumberInput draft="1e1" validateDraft={(_raw, value) => value % 2 === 0} />,
  );
  expect(decimal).toContain('aria-valuenow="10"');
  expect(decimal).toContain('value="1e1"');
});

test('UiSpinner announces a text alternative once without exposing the animated glyph', () => {
  const html = renderToStaticMarkup(<UiSpinner variant="dots" ariaLabel="Refreshing" />);
  expect(html).toContain('role="status"');
  expect(html).toMatch(/<svg[^>]* aria-hidden="true"/);
  expect(html.match(/<circle\b/g)).toHaveLength(3);
  expect(html.match(/Refreshing/g)).toHaveLength(1);
});

test('expansion adapters keep indeterminate progress free of a current value', () => {
  const html = renderToStaticMarkup(<UiProgress indeterminate ariaLabel="Preparing" />);
  expect(html).toContain('aria-label="Preparing"');
  expect(html).not.toContain('aria-valuenow');
  expect(html).toContain('ui-progress--indeterminate');
});

test('expansion adapters commit selection, removal, and range input in the browser', () =>
  withBrowser(async ({ browser, container, render }) => {
    const ranges: Array<number | [number, number]> = [];
    const selected: boolean[] = [];
    const removed: true[] = [];
    await render(
      <>
        <UiTag
          selected
          interactive
          removable
          removeLabel="Remove tag"
          onSelectedChange={(value) => selected.push(value)}
          onRemove={() => removed.push(true)}
        >
          Design
        </UiTag>
        <UiSlider value={[20, 60]} step={10} onValueChange={(value) => ranges.push(value)} />
      </>,
    );
    const [action, remove] = container.querySelectorAll('button');
    await act(() => action?.click());
    expect(selected).toEqual([false]);
    await act(() => remove?.click());
    expect(removed).toEqual([true]);

    const start = container.querySelector('input');
    if (!start) throw new Error('Missing range input');
    start.value = '80';
    await act(() => {
      start.dispatchEvent(new browser.Event('input', { bubbles: true }));
    });
    expect(ranges.at(-1)).toEqual([60, 60]);
  }));
