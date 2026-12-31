import { bindElementScrollbars } from '@neoverse-ui/overlay-runtime';
import {
  UiAction,
  UiBreadcrumb,
  UiButton,
  UiCard,
  UiDisclosure,
  UiDock,
  UiField,
  UiPagination,
  UiPresence,
  UiSegmentedControl,
  UiSurface,
  UiTable,
} from '@neoverse-ui/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { appCopy, type Locale, localize, packageBatch } from '../../content/playground-content';
import type { ThemeMode } from '../../runtime/playground-types';
import { createThemeOptions, type FixtureCopy } from './fixture-copy';

const longTable = new URLSearchParams(location.search).has('long-table');
const DataPanel = longTable ? UiCard : UiSurface;

export default function DataAndNavigationSection({
  locale,
  copy,
  themeMode,
  onThemeChange,
  count,
  onIncrement,
}: {
  locale: Locale;
  copy: FixtureCopy;
  themeMode: ThemeMode;
  onThemeChange: (value: string | number) => void;
  count: number;
  onIncrement: () => void;
}) {
  const dockStrip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (dockStrip.current) return bindElementScrollbars(dockStrip.current, 'horizontal');
  }, []);
  const [presenceVisible, setPresenceVisible] = useState(true);
  const [compactDock, setCompactDock] = useState(false);
  const [showTrailing, setShowTrailing] = useState(true);
  const [breadcrumbCurrent, setBreadcrumbCurrent] = useState(2);
  const [packagePage, setPackagePage] = useState(1);
  const [showRuntime, setShowRuntime] = useState(true);
  const batch = packageBatch(locale, packagePage, longTable);

  const breadcrumbItems = [
    {
      id: 'home',
      label: copy.home,
      href: '#react-navigation-home',
      current: breadcrumbCurrent === 0,
    },
    {
      id: 'docs',
      label: copy.docs,
      href: '#react-navigation-docs',
      current: breadcrumbCurrent === 1,
    },
    { id: 'chapter', label: copy.currentPage, current: breadcrumbCurrent === 2 },
  ];

  const themeOptions = createThemeOptions(locale).map((option) => ({
    value: option.value,
    label: option.label,
    icon: (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={option.path} />
      </svg>
    ),
  }));

  return (
    <>
      <DataPanel
        surface={longTable ? 'auto' : 'glass-subtle'}
        className="grid gap-4 rounded-card p-4"
      >
        <h2 className="text-subtitle font-heading tracking-heading text-primary">{copy.data}</h2>

        <UiTable caption={copy.table} glassNesting="inherit" data-react-adapter="UiTable">
          <thead>
            <tr>
              <th scope="col">{copy.component}</th>
              <th scope="col">{copy.state}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>React runtime</td>
              <td>
                <span className="me-2">{copy.ready}</span>
                <UiButton
                  size="sm"
                  variant="secondary"
                  data-react-presence-toggle
                  onClick={() => setPresenceVisible((value) => !value)}
                >
                  {presenceVisible ? copy.presenceHide : copy.presenceShow}
                </UiButton>
              </td>
            </tr>
          </tbody>
        </UiTable>

        <UiTable
          stacked
          glassNesting={longTable ? 'inherit' : 'local'}
          aria-label={batch.title}
          data-contract-rows=""
        >
          <thead>
            <tr>
              <th scope="col">{batch.packageLabel}</th>
              {showRuntime && <th scope="col">{batch.runtimeLabel}</th>}
              <th scope="col">{batch.statusLabel}</th>
              <th scope="col">{batch.actionLabel}</th>
            </tr>
          </thead>
          <tbody>
            {batch.names.map((name) => (
              <tr key={name}>
                <td data-label={batch.packageLabel}>{name}</td>
                {showRuntime && <td data-label={batch.runtimeLabel}>{batch.runtime}</td>}
                <td data-label={batch.statusLabel}>{batch.ready}</td>
                <td data-table-action="" data-label={batch.actionLabel}>
                  <UiButton
                    size="sm"
                    variant="secondary"
                    aria-pressed={showRuntime}
                    onClick={() => setShowRuntime((visible) => !visible)}
                  >
                    {batch.toggle}
                  </UiButton>
                </td>
              </tr>
            ))}
          </tbody>
        </UiTable>
        <UiPagination
          page={packagePage}
          ariaLabel={batch.title}
          previousLabel={batch.previous}
          nextLabel={batch.next}
          hasPrevious={batch.hasPrevious}
          hasNext={batch.hasNext}
          formatPageLabel={batch.formatPageLabel}
          onPageChange={setPackagePage}
          data-contract-cursor=""
        />

        <UiDisclosure summary={copy.disclosure} data-react-adapter="UiDisclosure">
          <p className="text-body-sm text-secondary">{copy.disclosureBody}</p>
        </UiDisclosure>

        <div className="flex flex-wrap items-center gap-2">
          <UiPresence
            as="article"
            show={presenceVisible}
            variant="pop"
            origin="start"
            className="rounded-control px-3 py-2 text-body-sm text-primary"
            data-react-adapter="UiPresence"
          >
            {copy.presence}
          </UiPresence>
        </div>
      </DataPanel>

      <UiSurface
        surface="glass-subtle"
        className="grid min-w-0 gap-4 rounded-card p-4"
        data-react-navigation-fixture
      >
        <h2 className="text-subtitle font-heading tracking-heading text-primary">
          {copy.navigation}
        </h2>
        <UiBreadcrumb
          items={breadcrumbItems}
          ariaLabel={copy.breadcrumb}
          data-react-adapter="UiBreadcrumb"
          data-navigation="default"
        />
        <UiBreadcrumb
          items={breadcrumbItems}
          ariaLabel={copy.breadcrumb}
          renderSeparator={({ index }) => (index === 1 ? '/' : '›')}
          data-navigation="custom"
          renderItem={({ item, index, current }) => (
            <a
              href={item.href ?? '#react-navigation-chapter'}
              aria-current={current ? 'page' : undefined}
              data-breadcrumb-index={index}
            >
              {item.label}
            </a>
          )}
        />
        <div ref={dockStrip} className="flex min-w-0 flex-wrap items-center gap-2 overflow-x-auto">
          <UiDock
            aria-label={copy.dock}
            scale="md"
            compact={compactDock}
            edgeMode="local"
            className="max-w-none flex-none"
            data-react-adapter="UiDock"
            trailing={
              showTrailing ? (
                <UiButton size="sm" surface="none" onClick={onIncrement}>
                  {copy.count} {count}
                </UiButton>
              ) : null
            }
          >
            <UiAction href="#react-navigation-home" size="sm" surface="none" variant="ghost">
              {copy.home}
            </UiAction>
            <UiAction href="#react-navigation-docs" size="sm" surface="none" variant="ghost">
              {copy.docs}
            </UiAction>
          </UiDock>
          <UiDock as="section" scale="md" surface="none" data-dock-section>
            <UiAction href="#react-navigation-home" size="sm" surface="none" variant="ghost">
              {copy.home}
            </UiAction>
          </UiDock>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <UiButton
            size="sm"
            data-dock-compact-toggle
            onClick={() => setCompactDock((value) => !value)}
          >
            {copy.compact}
          </UiButton>
          <UiButton
            size="sm"
            data-dock-trailing-toggle
            onClick={() => setShowTrailing((value) => !value)}
          >
            {copy.trailing}
          </UiButton>
          <UiButton
            size="sm"
            data-breadcrumb-toggle
            onClick={() => setBreadcrumbCurrent((value) => (value + 1) % 3)}
          >
            {copy.nextPage}
          </UiButton>
        </div>
      </UiSurface>

      <UiSurface surface="glass-subtle" className="grid min-w-0 gap-3 rounded-card p-4">
        <UiField label={localize(appCopy.theme.label, locale)} className="w-fit">
          <UiSegmentedControl
            variant="icon"
            value={themeMode}
            options={themeOptions}
            ariaLabel={localize(appCopy.theme.label, locale)}
            onValueChange={onThemeChange}
            data-react-theme-control
          />
        </UiField>
        <UiSegmentedControl
          data-segmented-example="icon-label"
          variant="icon-label"
          defaultValue="dark"
          stretch
          ariaLabel={localize(appCopy.theme.example, locale)}
          options={themeOptions.filter(({ value }) => value !== 'system')}
          onOptionSelect={(value, button) => {
            button.dataset.segmentedOrigin = value;
          }}
        />
      </UiSurface>
    </>
  );
}
