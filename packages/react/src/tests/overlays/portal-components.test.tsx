import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { UiAvatar } from '../../components/display/avatar';
import { UiPagination } from '../../components/navigation/pagination';
import { UiTabs } from '../../components/navigation/tabs';

test('React tabs expose labels, tab selection and labelled panels on the server', () => {
  const html = renderToStaticMarkup(
    <UiTabs
      options={[
        { value: 'profile', label: 'Profile' },
        { value: 'events', label: 'Events' },
      ]}
      ariaLabel="Member sections"
      defaultValue="events"
      variant="card"
      radius="2xl"
    >
      {(value) => <p>{value}</p>}
    </UiTabs>,
  );
  expect(html).toContain('class="ui-tabs__rail" data-ui-radius="2xl"');
  expect(html).not.toContain(' radius=');
  expect(html).toContain('role="tablist"');
  expect(html).toContain('role="tabpanel"');
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain('<p>events</p>');
});

test('React tabs link external results before hydration and omit absent panel references', () => {
  const options = [{ value: 'all', label: 'All' }];
  const bare = renderToStaticMarkup(<UiTabs options={options} ariaLabel="Navigation" />);
  expect(bare).not.toContain('aria-controls');
  expect(bare).not.toContain('role="tabpanel"');
  const html = renderToStaticMarkup(
    <>
      <UiTabs
        options={[
          { value: 'all', label: 'All', id: 'scope-all' },
          { value: 'past', label: 'Past', id: 'scope-past' },
        ]}
        ariaLabel="Activities"
        value="past"
        panelId="results"
      />
      <section id="results" role="tabpanel" aria-labelledby="scope-past">
        Past
      </section>
      <UiTabs options={options} ariaLabel="Members">
        Members
      </UiTabs>
    </>,
  );
  expect(html.match(/role="tabpanel"/g)).toHaveLength(2);
  expect(html.match(/aria-controls="results"/g)).toHaveLength(2);
  expect(html).toMatch(/id="scope-past"[^>]*aria-selected="true"/);
  const empty = renderToStaticMarkup(
    <UiTabs options={options} ariaLabel="No results">
      {() => null}
    </UiTabs>,
  );
  expect(empty).not.toContain('role="tabpanel"');
  expect(empty).not.toContain('aria-controls');
});

test('avatars keep the last two characters of short Chinese names', () => {
  const initialsFor = (name: string, fallback?: string) =>
    renderToStaticMarkup(
      fallback ? <UiAvatar name={name} fallback={fallback} /> : <UiAvatar name={name} />,
    );
  expect(initialsFor(' 张晓明 ')).toContain('>晓明</span>');
  expect(initialsFor('欧阳小雨')).toContain('>小雨</span>');
  expect(initialsFor('王静')).toContain('>王静</span>');
  expect(initialsFor('周')).toContain('>周</span>');
  expect(initialsFor('王𠮷安')).toContain('>𠮷安</span>');
  expect(initialsFor('阿不都热合')).toContain('>阿不</span>');
  expect(initialsFor('王 Lin')).toContain('>王L</span>');
  expect(initialsFor('Ada Lovelace')).toContain('>AL</span>');
  expect(initialsFor('Alice')).toContain('>AL</span>');
  expect(initialsFor('张晓明', '张')).toContain('>张</span>');
});

test('avatars name both initials and icon fallbacks', () => {
  const avatar = renderToStaticMarkup(<UiAvatar name="Lin Chen" />);
  expect(avatar).toContain('role="img"');
  expect(avatar).toContain('aria-label="Lin Chen"');
  expect(avatar).toContain('ui-avatar--rounded');
  expect(avatar).toContain('>LC</span>');
  const iconAvatar = renderToStaticMarkup(
    <UiAvatar name="Anonymous" shape="circle" placeholder="icon" />,
  );
  expect(iconAvatar).toContain('ui-avatar--circle');
  expect(iconAvatar).not.toContain('ui-avatar--rounded');
  expect(iconAvatar).toContain('aria-label="Anonymous"');
  expect(iconAvatar).not.toContain('ui-avatar__fallback');
  expect(iconAvatar).toContain('<svg');
});

const pagination = {
  ariaLabel: 'Pages',
  previousLabel: 'Previous',
  nextLabel: 'Next',
  onPageChange: () => undefined,
};

test('numbered pagination marks the current page only when results exist', () => {
  const html = renderToStaticMarkup(
    <UiPagination {...pagination} page={3} radius="none" totalPages={12} />,
  );
  expect(html).toMatch(/^<nav\b[^>]*data-ui-radius="none"/);
  expect(html).not.toContain(' radius=');
  expect(html).toContain('aria-current="page"');
  expect(html).toContain('aria-label="Page 3"');
  expect(html).toContain('aria-label="Next"');
  const empty = renderToStaticMarkup(<UiPagination {...pagination} page={1} totalPages={0} />);
  expect(empty).not.toContain('aria-current="page"');
  expect(empty).not.toContain('aria-label="Page 1"');
});

test('readers see only available directions and a localized status without a total', () => {
  const labels = { ...pagination, previousLabel: 'Back', nextLabel: 'More', pageLabel: 'Batch' };
  const single = renderToStaticMarkup(<UiPagination {...labels} page={1} />);
  expect(single.match(/<button\b[^>]*disabled/g)).toHaveLength(2);
  const nextOnly = renderToStaticMarkup(<UiPagination {...labels} page={7} hasNext />);
  expect(nextOnly).toContain('role="status" aria-current="page">Batch 7</span>');
  expect(nextOnly.match(/<button\b/g)).toHaveLength(2);
  expect(nextOnly).toMatch(/aria-label="Back" disabled/);
  expect(nextOnly).not.toMatch(/aria-label="More" disabled/);
  const previousOnly = renderToStaticMarkup(<UiPagination {...labels} page={8} hasPrevious />);
  expect(previousOnly).not.toMatch(/aria-label="Back" disabled/);
  expect(previousOnly).toMatch(/aria-label="More" disabled/);
});

test('React Pagination formats each numbered page without changing the visible number', () => {
  const html = renderToStaticMarkup(
    <UiPagination
      {...pagination}
      page={3}
      totalPages={12}
      formatPageLabel={(page) => `${page} ページ目`}
    />,
  );
  expect(html).toMatch(/aria-label="3 ページ目" aria-current="page">3<\/button>/);
  expect(html).toMatch(/aria-label="12 ページ目">12<\/button>/);
  expect(html).toContain('aria-label="Next"');
});
