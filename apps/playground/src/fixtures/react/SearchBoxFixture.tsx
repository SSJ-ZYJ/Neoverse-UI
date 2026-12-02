import { UiBadge, UiButton, UiEmptyState, UiSearchBox, UiSelect } from '@neoverse-ui/react';
import { useState } from 'react';
import {
  findSearchProjects,
  initialSearch,
  type SearchMode,
  searchCatalogue,
  searchModes,
} from '../../catalogue/forms/search-box-example';
import { formatLocalized, type Locale, localize } from '../../content/locale';

export default function SearchBoxFixture({
  locale,
  contractMode,
}: {
  locale: Locale;
  contractMode: boolean;
}) {
  const [query, setQuery] = useState(initialSearch.query);
  const [team, setTeam] = useState<string | number>(initialSearch.team);
  const [status, setStatus] = useState<string | number>(initialSearch.status);
  const [mode, setMode] = useState<SearchMode>('default');
  const [submitted, setSubmitted] = useState<string | null>(null);
  const catalogue = searchCatalogue[locale];
  const results = findSearchProjects(locale, query, team, status);

  return (
    <search
      aria-label={localize(catalogue.labels.query, locale)}
      className="w-full max-w-container-sm"
    >
      <form
        className="grid gap-3"
        data-contract-searchbox
        data-contract-state={mode}
        onReset={(event) => {
          event.preventDefault();
          setQuery(initialSearch.query);
          setTeam(initialSearch.team);
          setStatus(initialSearch.status);
        }}
        onSubmit={(event) => {
          event.preventDefault();
          if (contractMode) {
            setSubmitted(String(new FormData(event.currentTarget).get('query') ?? ''));
          }
        }}
      >
        <div className="min-w-0" data-contract-searchbox-controls>
          <UiSearchBox
            value={query}
            onValueChange={setQuery}
            name="query"
            aria-label={localize(catalogue.labels.query, locale)}
            placeholder={localize(catalogue.labels.placeholder, locale)}
            clearLabel={localize(catalogue.labels.clear, locale)}
            filterLabel={localize(catalogue.labels.filters, locale)}
            disabled={mode === 'disabled'}
            readOnly={mode === 'readonly'}
            data-react-adapter="UiSearchBox"
            filters={
              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0">
                  <UiSelect
                    value={team}
                    onValueChange={setTeam}
                    options={catalogue.teams}
                    aria-label={localize(catalogue.labels.team, locale)}
                    data-contract-searchbox-filter="team"
                  />
                </div>
                <div className="min-w-0">
                  <UiSelect
                    value={status}
                    onValueChange={setStatus}
                    options={catalogue.statuses}
                    aria-label={localize(catalogue.labels.status, locale)}
                    data-contract-searchbox-filter="status"
                  />
                </div>
              </div>
            }
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-caption text-secondary" role="status">
            {formatLocalized(catalogue.labels.resultCount, locale, { count: results.length })}
          </p>
          <UiButton type="reset" size="sm" variant="ghost" data-contract-searchbox-reset>
            {localize(catalogue.labels.reset, locale)}
          </UiButton>
        </div>
        {results.length ? (
          <ul className="divide-y divide-subtle">
            {results.map((project) => (
              <li
                key={project.id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 py-2"
                data-contract-searchbox-result={project.id}
              >
                <div className="grid min-w-0">
                  <span className="text-label font-label text-primary">{project.name}</span>
                  <span className="text-caption text-secondary">{project.teamLabel}</span>
                </div>
                <UiBadge variant={project.status === 'active' ? 'success' : 'neutral'}>
                  {project.statusLabel}
                </UiBadge>
              </li>
            ))}
          </ul>
        ) : (
          <UiEmptyState
            variant="compact"
            title={localize(catalogue.labels.empty, locale)}
            description={localize(catalogue.labels.emptyDescription, locale)}
            data-contract-searchbox-empty
          />
        )}
        {contractMode && (
          <>
            <div className="flex flex-wrap gap-2">
              {searchModes.map((option) => (
                <UiButton
                  key={option.value}
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-pressed={mode === option.value}
                  data-contract-searchbox-mode={option.value}
                  onClick={() => setMode(option.value)}
                >
                  {localize(option.label, locale)}
                </UiButton>
              ))}
              <UiButton type="submit" size="sm">
                {localize(catalogue.labels.submit, locale)}
              </UiButton>
            </div>
            {submitted !== null && <output data-contract-searchbox-submitted>{submitted}</output>}
          </>
        )}
      </form>
    </search>
  );
}
