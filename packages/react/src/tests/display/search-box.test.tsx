import { expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { UiSearchBox } from '../../index.js';

test('UiSearchBox submits readonly queries and leaves filter submission independent of disabled queries', async () => {
  const browser = new Window();
  try {
    const form = browser.document.createElement('form');
    const submitValues = (disabled: boolean) => {
      form.innerHTML = renderToStaticMarkup(
        <UiSearchBox
          name="query"
          radius="pill"
          value="neoverse"
          readOnly
          disabled={disabled}
          aria-label="Search projects"
          filters={
            <select name="channel" defaultValue="preview" aria-label="Release channel">
              <option value="stable">Stable</option>
              <option value="preview">Preview</option>
            </select>
          }
        />,
      );
      const query = form.querySelector('input[type="search"]');
      expect(form.firstElementChild?.hasAttribute('data-neoverse-size-motion')).toBe(true);
      const plate = form.querySelector('.ui-input-group');
      expect(plate?.hasAttribute('data-neoverse-size-motion')).toBe(true);
      expect(query?.closest('[data-ui-radius="pill"]')).toBe(plate);
      expect(query?.hasAttribute('radius')).toBe(false);
      expect(form.querySelector('select')?.closest('[data-ui-radius]')).toBeNull();
      return Object.fromEntries(new browser.FormData(form));
    };

    expect(submitValues(false)).toEqual({ query: 'neoverse', channel: 'preview' });
    expect(submitValues(true)).toEqual({ channel: 'preview' });
  } finally {
    await browser.close();
  }
});
