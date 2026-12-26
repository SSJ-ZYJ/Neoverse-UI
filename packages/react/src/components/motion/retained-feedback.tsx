import { type ReactNode, useState } from 'react';
import { useUiPresence } from './presence.js';

interface FeedbackProps<T> {
  className: string;
  show: boolean;
  value: T;
  children: (value: T, visible: boolean) => ReactNode;
}

/** Retain only the outgoing copy. Accessible associations follow the live value. */
export function RetainedFeedback<T>({ className, show, value, children }: FeedbackProps<T>) {
  const { mounted, leaving, ref } = useUiPresence(show);
  const [copy, setCopy] = useState(() => value);
  if (!leaving && !Object.is(copy, value)) setCopy(() => value);

  return (
    <div className={className} data-open={show || undefined}>
      {mounted ? (
        <div
          ref={ref}
          className={leaving ? 'nv-vanish' : 'nv-appear'}
          data-neoverse-motion="fade"
          aria-hidden={leaving || undefined}
          inert={leaving}
        >
          {children(copy, show)}
        </div>
      ) : null}
    </div>
  );
}
