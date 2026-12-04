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
      return Object.fromEntries(new browser.FormData(form));
    };

    expect(submitValues(false)).toEqual({ query: 'neoverse', channel: 'preview' });
    expect(submitValues(true)).toEqual({ channel: 'preview' });
  } finally {
    await browser.close();
  }
});
