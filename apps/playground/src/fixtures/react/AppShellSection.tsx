import { UiAppShell, UiCard, UiInput } from '@neoverse-ui/react';
import { useId } from 'react';
import { shellCopy as copy } from '../app-shell';

export default function AppShellSection() {
  const id = useId();
  return (
    <UiAppShell
      data-contract-app-shell
      data-react-adapter="UiAppShell"
      gap={3}
      header={<h3 className="text-title-sm font-title text-primary">{copy.title.en}</h3>}
      sidebar={
        <UiCard className="grid gap-2">
          <h4 className="text-label font-label text-primary">{copy.navigation.en}</h4>
          <a href={`#${id}-task`} className="text-body-sm text-accent-primary">
            {copy.overview.en}
          </a>
        </UiCard>
      }
      aside={
        <UiCard className="grid gap-2">
          <h4 className="text-label font-label text-primary">{copy.aside.en}</h4>
          <p className="text-body-sm text-secondary">{copy.milestone.en}</p>
        </UiCard>
      }
      footer={<p className="text-caption text-secondary">{copy.footer.en}</p>}
    >
      <UiCard id={`${id}-task`} className="grid gap-3">
        <h4 className="text-title-sm font-title text-primary">{copy.task.en}</h4>
        <p className="text-caption text-secondary">{copy.hint.en}</p>
        <UiInput aria-label={copy.label.en} />
      </UiCard>
    </UiAppShell>
  );
}
