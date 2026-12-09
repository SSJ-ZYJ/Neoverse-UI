import { UiAppShell, UiButton, UiCard, UiInput } from '@neoverse-ui/react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { attachPresetLayoutMotion } from '../../catalogue/layout/preset-layout-motion';
import { shellCopy as copy } from '../app-shell';
import '../../catalogue/layout/layout-demo.css';

export default function AppShellSection() {
  const id = useId();
  const [stacked, setStacked] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const motion = useRef<ReturnType<typeof attachPresetLayoutMotion>>(null);
  useLayoutEffect(() => {
    if (!preview.current) return;
    const instance = attachPresetLayoutMotion(preview.current, '.ui-app-shell__body');
    motion.current = instance;
    return () => instance.dispose();
  }, []);
  useLayoutEffect(() => motion.current?.reconcile());

  function togglePlacement() {
    motion.current?.capture();
    setStacked((value) => !value);
  }

  return (
    <div ref={preview} className="w-full min-w-0">
      <UiAppShell
        data-layout-preset-panel="preview"
        data-contract-app-shell
        className="layout-demo-shell layout-demo-panel"
        data-react-adapter="UiAppShell"
        gap={3}
        sidebarPlacement={stacked ? 'stack' : 'auto'}
        asidePlacement={stacked ? 'stack' : 'auto'}
        header={
          <div className="layout-demo-toolbar">
            <h3 className="text-title-sm font-title text-primary">{copy.title.en}</h3>
            <UiButton
              variant="secondary"
              data-shell-preset
              aria-pressed={stacked}
              onClick={togglePlacement}
            >
              {copy.stack.en}
            </UiButton>
          </div>
        }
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
      >
        <UiCard id={`${id}-task`} className="grid gap-3">
          <h4 className="text-title-sm font-title text-primary">{copy.task.en}</h4>
          <p className="text-caption text-secondary">{copy.hint.en}</p>
          <UiInput aria-label={copy.label.en} placeholder={copy.label.en} />
        </UiCard>
      </UiAppShell>
    </div>
  );
}
