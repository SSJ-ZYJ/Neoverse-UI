import { UiButton, UiStack } from '@neoverse-ui/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { attachPresetLayoutMotion } from '../preset-layout-motion';
import { type LayoutPreset, sampleSchema } from './fixture';
import { parseLayoutSchema } from './parse';
import { renderSchemaReact } from './react-registry';

export default function ReactSchemaFixture() {
  const [preset, setPreset] = useState<LayoutPreset>('columns');
  const preview = useRef<HTMLDivElement>(null);
  const motion = useRef<ReturnType<typeof attachPresetLayoutMotion>>(null);
  useLayoutEffect(() => {
    if (!preview.current) return;
    const instance = attachPresetLayoutMotion(preview.current, '[data-schema-node="chapters"]');
    motion.current = instance;
    return () => instance.dispose();
  }, []);
  useLayoutEffect(() => motion.current?.reconcile());

  function togglePreset() {
    motion.current?.capture();
    setPreset((value) => (value === 'columns' ? 'stacked' : 'columns'));
  }
  const [bookmarks, setBookmarks] = useState(0);
  const actions = new Map([['bookmark', () => setBookmarks((count) => count + 1)]]);
  const layout = parseLayoutSchema(sampleSchema(preset, false), actions);

  return (
    <UiStack data-contract-layout-schema gap={4}>
      <div className="flex flex-wrap items-center gap-3">
        <UiButton
          variant="secondary"
          data-schema-preset
          aria-pressed={preset === 'stacked'}
          onClick={togglePreset}
        >
          Use one column
        </UiButton>
        <p role="status" data-schema-status>
          Bookmarks: {bookmarks}
        </p>
      </div>
      <div ref={preview} className="min-w-0">
        <div data-layout-preset-panel="preview" className="min-w-0">
          {renderSchemaReact(layout.root, actions)}
        </div>
      </div>
    </UiStack>
  );
}
