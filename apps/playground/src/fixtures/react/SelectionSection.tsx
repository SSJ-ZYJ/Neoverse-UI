import { UiButton, UiCombobox, UiCommand, UiMultiSelect, UiTabs } from '@neoverse-ui/react';
import { useId, useMemo, useState } from 'react';
import { activityTabOptions, type Locale } from '../../content/playground-content';

const options = [
  { value: 'design', label: 'Design', description: 'Visual systems' },
  { value: 'motion', label: 'Motion', description: 'Timing and easing' },
  { value: 'engineering', label: 'Engineering', description: 'Implementation' },
];

const commands = [
  { id: 'settings', label: 'Open settings', group: 'Navigate', shortcut: 'G S' },
  { id: 'theme', label: 'Toggle theme', group: 'Appearance', shortcut: 'T T' },
  { id: 'docs', label: 'Search docs', group: 'Navigate', shortcut: '/' },
];

export default function SelectionSection({ locale }: { locale: Locale }) {
  const activityPanel = useId();
  const [scope, setScope] = useState('all');
  const activities = useMemo(
    () => activityTabOptions(locale, activityPanel),
    [locale, activityPanel],
  );
  const [discipline, setDiscipline] = useState<string | number | null>('design');
  const [disciplines, setDisciplines] = useState<Array<string | number>>(['design']);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandSelection, setCommandSelection] = useState('');

  return (
    <section className="grid gap-4" data-selection-fixture>
      <h2 className="text-title-md font-title text-primary">Selection adapters</h2>
      <div className="grid min-w-0 w-full max-w-96 gap-2" data-contract-activity-tabs>
        <UiTabs
          variant="pill"
          stretch
          panelId={activityPanel}
          ariaLabel={locale === 'zh' ? '活动' : 'Activities'}
          value={scope}
          onValueChange={setScope}
          options={activities}
        />
        <section
          id={activityPanel}
          role="tabpanel"
          aria-labelledby={`${activityPanel}-${scope}`}
          className="text-body-sm text-secondary"
        >
          {activities.find((option) => option.value === scope)?.summary}
        </section>
      </div>

      <div data-react-adapter="UiCombobox">
        <UiCombobox
          options={options}
          value={discipline}
          ariaLabel="Discipline"
          onValueChange={setDiscipline}
        />
      </div>

      <div data-react-adapter="UiMultiSelect">
        <UiMultiSelect
          options={options}
          value={disciplines}
          name="disciplines"
          ariaLabel="Disciplines"
          onValueChange={setDisciplines}
        />
        <UiButton type="button" variant="ghost" onClick={() => setDisciplines(['design'])}>
          Reset disciplines
        </UiButton>
      </div>

      <div data-react-adapter="UiCommand" className="grid justify-items-start gap-3">
        <UiButton
          type="button"
          variant="secondary"
          data-contract-command-trigger
          onClick={() => setCommandOpen(true)}
        >
          Open command palette
        </UiButton>
        {commandSelection ? <p data-contract-command-selection>{commandSelection}</p> : null}
        <UiCommand
          open={commandOpen}
          items={commands}
          onOpenChange={setCommandOpen}
          onSelect={(item) => setCommandSelection(item.label)}
        />
      </div>
    </section>
  );
}
