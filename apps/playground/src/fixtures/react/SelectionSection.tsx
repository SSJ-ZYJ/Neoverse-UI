import { UiButton, UiCombobox, UiCommand, UiMultiSelect } from '@neoverse-ui/react';
import { useState } from 'react';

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

export default function SelectionSection() {
  const [discipline, setDiscipline] = useState<string | number | null>('design');
  const [disciplines, setDisciplines] = useState<Array<string | number>>(['design']);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandSelection, setCommandSelection] = useState('');

  return (
    <section className="grid gap-4" data-selection-fixture>
      <h2 className="text-title-md font-title text-primary">Selection adapters</h2>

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
