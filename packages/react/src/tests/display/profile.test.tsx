import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { UiDetailList } from '../../components/display/detail-list';
import { UiProfileCard } from '../../components/display/profile-card';

test('readers can distinguish profiles with identical names while portraits load', () => {
  const html = renderToStaticMarkup(
    <>
      <UiProfileCard name="Ada Lee" src="/portrait.png" subtitle="@ada" />
      <UiProfileCard name="Ada Lee" subtitle="@lee" />
    </>,
  );
  const labels = [...html.matchAll(/<section[^>]* aria-labelledby="([^"]+)"/g)].map(
    (match) => match[1],
  );
  expect(new Set(labels).size).toBe(2);
  for (const id of labels) expect(html).toContain(`<h2 id="${id}"`);
  expect(html).toContain('src="/portrait.png"');
  expect(html).toContain('>AL</span>');
  expect(html).toMatch(/<span[^>]*aria-hidden="true"><span[^>]*role="img"/);
  expect(html).not.toContain('ui-profile-card__actions');
  expect(html).not.toContain('ui-profile-card__status');
});

test('readers see a zero status but no blank rows for conditional profile content', () => {
  const html = renderToStaticMarkup(
    <UiProfileCard name="Sam" aria-label="Editor" subtitle="" status={0} actions={[false, null]} />,
  );
  expect(html).toContain('aria-label="Editor"');
  expect(html).not.toContain('aria-labelledby=');
  expect(html).toContain('>0</div>');
  expect(html).not.toContain('<p');
  expect(html).not.toContain('ui-profile-card__actions');
});

test('visitors can follow the profile action without turning the identity into a link', () => {
  const html = renderToStaticMarkup(
    <UiProfileCard
      name="Sam"
      description="Writer"
      status={<span role="status">Available</span>}
      actions={<a href="/edit">Edit</a>}
    />,
  );
  expect(html).toMatch(/<section[^>]*>.*<h2[^>]*>Sam<\/h2>/);
  expect(html).toContain('<span role="status">Available</span>');
  expect(html).toContain('>Writer</p>');
  expect(html.match(/<a\b/g)).toHaveLength(1);
  expect(html).toContain('<a href="/edit">Edit</a>');
});

test('readers keep native term groups and independent links for long identifiers', () => {
  const identifier = '9ce4'.repeat(30);
  const html = renderToStaticMarkup(
    <UiDetailList variant="grid" inset aria-label="Identifiers">
      <div>
        <dt>Key</dt>
        <dd>
          <code>{identifier}</code>
          <a href="/key">Inspect</a>
        </dd>
      </div>
      <div>
        <dt>Revision</dt>
        <dd>{0}</dd>
      </div>
    </UiDetailList>,
  );
  expect(html).toMatch(/^<dl[^>]*aria-label="Identifiers"[^>]*><div><dt>Key<\/dt>/);
  expect(html).toContain(`<dd><code>${identifier}</code><a href="/key">Inspect</a></dd>`);
  expect(html).toContain('<div><dt>Revision</dt><dd>0</dd></div></dl>');
});
