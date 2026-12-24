import { computed, type MaybeRefOrGetter, shallowRef, toValue } from 'vue';

/** Show the latest requested destination until its action settles; keep routing caller-owned */
export function useDockSelection<T extends string | number>(active: MaybeRefOrGetter<T>) {
  const request = shallowRef<{ destination: T }>();
  const pending = computed(() => request.value?.destination);
  const selected = computed(() => pending.value ?? toValue(active));

  async function navigate<Result>(destination: T, action: () => Result) {
    // Two overlapping requests can target the same destination.
    const current = { destination };
    request.value = current;
    try {
      return await action();
    } finally {
      if (request.value === current) request.value = undefined;
    }
  }

  return { selected, pending, navigate };
}
