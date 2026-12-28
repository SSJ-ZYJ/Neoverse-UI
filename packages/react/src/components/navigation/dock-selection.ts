import { useCallback, useState } from 'react';

/** Show the latest requested destination until its action settles; keep routing caller-owned */
export function useDockSelection<T extends string | number>(active: T) {
  const [request, setRequest] = useState<{ destination: T }>();
  const pending = request?.destination;

  const navigate = useCallback(async <Result>(destination: T, action: () => Result) => {
    // Compare request identity, not destination, even when React batches several completions.
    const current = { destination };
    setRequest(current);
    try {
      return await action();
    } finally {
      setRequest((latest) => (latest === current ? undefined : latest));
    }
  }, []);

  return { selected: pending ?? active, pending, navigate };
}
