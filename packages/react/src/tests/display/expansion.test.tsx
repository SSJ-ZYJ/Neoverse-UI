import { expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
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

function markup() {
  return renderToStaticMarkup(
    <div>
      <UiDivider variant="strong" label="Section" />
      <UiDivider orientation="vertical" />
      <UiDivider decorative />
      <UiSpinner label="Loading projects" color="teal" labelColor="navy" duration={1250} />
      <UiProgress value={64} label="Build" showValue ariaLabel="Build progress" />
      <UiProgress variant="circular" indeterminate ariaLabel="Preparing" />
      <UiTag selected interactive removable removeLabel="Remove Design">
        Design
      </UiTag>
      <UiInputGroup prefix={<span>https://</span>} suffix={<span>.dev</span>} ariaLabel="Address">
        <UiInput defaultValue="neoverse" aria-label="Project name" />
      </UiInputGroup>
      <UiSlider
        value={[20, 60]}
        min={0}
        max={100}
        step={10}
        showTicks
        showValue
        label="Range"
        ariaLabel="Visible range"
      />
      <UiNumberInput value={4} min={0} max={10} precision={1} ariaLabel="Seats" />
      <UiOTPInput value="123" length={6} separator="-" groupSize={3} ariaLabel="Code" />
    </div>,
  );
}

test('expansion adapters render their shared semantics on the server', () => {
  const html = markup();
  expect(html).toContain('role="separator"');
  expect(html).toContain('aria-orientation="vertical"');
  expect(html).toContain('ui-divider--label');
  expect(html).toContain('role="status"');
  expect(html).toContain('Loading projects');
  expect(html).toContain('color:teal');
  expect(html).toContain('color:navy');
  expect(html).toContain('--neoverse-spinner-duration:1250ms');
  expect(html).toContain('role="progressbar"');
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

test('expansion adapters commit selection, removal, and range input in the browser', async () => {
  const browser = new Window();
  const globals = {
    window: browser,
    document: browser.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const [name, value] of Object.entries(globals)) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  }
  const container = browser.document.createElement('div');
  browser.document.body.append(container);
  const root = createRoot(container as unknown as Element);
  const ranges: Array<number | [number, number]> = [];
  const selected: boolean[] = [];
  const removed: true[] = [];

  try {
    await act(async () => {
      root.render(
        <div>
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
        </div>,
      );
    });

    const action = browser.document.querySelector('.ui-tag__action');
    await act(async () => {
      action?.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
    expect(selected).toEqual([false]);

    const remove = browser.document.querySelector('.ui-tag__remove');
    await act(async () => {
      remove?.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
    expect(removed).toEqual([true]);

    const handles = browser.document.querySelectorAll('input[type="range"]');
    const start = handles[0];
    if (start) {
      (start as unknown as { value: string }).value = '80';
      await act(async () => {
        start.dispatchEvent(new browser.Event('input', { bubbles: true }));
      });
    }
    expect(ranges.at(-1)).toEqual([60, 60]);
  } finally {
    await act(async () => root.unmount());
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});
