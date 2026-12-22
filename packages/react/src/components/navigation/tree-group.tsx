import { animateDisclosure, type DisclosureAnimation } from '@neoverse-ui/motion';
import { focusElement } from '@neoverse-ui/overlay-runtime';
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface TreeGroupProps {
  expanded: boolean;
  children: () => ReactNode;
}

/** Mount a branch on demand and keep it through its exit or reversal */
export function TreeGroup({ expanded, children }: TreeGroupProps) {
  const group = useRef<HTMLDivElement>(null);
  const [retained, setRetained] = useState(expanded);
  const active = useRef<DisclosureAnimation | undefined>(undefined);

  useIsomorphicLayoutEffect(() => {
    const element = group.current;
    // Initially expanded branches already have their natural height.
    if (!element || (expanded && !element.hidden && !active.current)) return;
    if (!expanded && element.contains(element.ownerDocument.activeElement)) {
      focusElement(element.parentElement);
    }

    const run = animateDisclosure(element, expanded);
    active.current = run;
    if (expanded) setRetained(true);
    void run.finished.then(() => {
      if (active.current !== run) return;
      active.current = undefined;
      if (element.hidden) setRetained(false);
    });
  }, [expanded]);

  useIsomorphicLayoutEffect(
    () => () => {
      active.current?.cancel();
      active.current = undefined;
    },
    [],
  );

  if (!expanded && !retained) return null;
  return (
    // biome-ignore lint/a11y/useSemanticElements: WAI-ARIA TreeView nested branches use role="group", not form <fieldset>.
    <div ref={group} className="ui-tree__group" role="group" hidden={!retained}>
      {children()}
    </div>
  );
}
