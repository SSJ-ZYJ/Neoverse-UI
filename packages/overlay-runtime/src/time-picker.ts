function column(unit: 'hour' | 'minute', count: number) {
  const options = Array.from({ length: count }, (_, value) => ({
    value,
    label: String(value).padStart(2, '0'),
  }));
  // Adjacent cycles supply the rows visible across midnight. Only the middle
  // cycle owns option IDs and participates in the accessibility tree.
  const rows = [-1, 0, 1].flatMap((cycle) =>
    options.map((option) => ({
      ...option,
      index: cycle * count + option.value,
      primary: cycle === 0,
    })),
  );
  return { unit, options, rows };
}

/** The two columns of a 24-hour time picker. */
export const timeColumns = [column('hour', 24), column('minute', 60)] as const;

/** Keep partial edits intact until a four-digit time or an hour separator is entered. */
export function normalizeTimeInput(value: string): string {
  return value.replace(/^(\d\d)(\d\d)$/, '$1:$2').replace(/^(\d):/, '0$1:');
}

/** Parse a local wall time without introducing a date or time zone. */
export function parseTimeInput(value: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  return { hour: Number(value.slice(0, 2)), minute: Number(value.slice(3)) };
}

/** Bind the two scroll-snap listboxes for the lifetime of an open picker. */
export function bindTimeWheels(
  group: HTMLElement,
  select: (unit: (typeof timeColumns)[number]['unit'], value: number) => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  const view = group.ownerDocument.defaultView;
  if (!view) return () => controller.abort();
  const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollColumn = new Map<Element, (direction: number) => void>();
  for (const { unit, options } of timeColumns) {
    const count = options.length;
    const wheel = group.querySelector<HTMLElement>(`[data-time-unit="${unit}"]`);
    if (!wheel) continue;
    let step = 0;
    const wrap = (row: number) => ((row % count) + count) % count;
    const position = () => wheel.scrollTop / step - count;
    // Keep the nearest row in the middle cycle without changing its fractional offset.
    const center = (row: number) => {
      const nearest = Math.round(row);
      wheel.scrollTop = (count + wrap(nearest) + (row - nearest)) * step;
    };
    let glide: { position: number; target: number; time: number; frame: number } | undefined;
    const current = () => glide?.target ?? Math.round(position());
    const stop = () => {
      if (!glide) return;
      view.cancelAnimationFrame(glide.frame);
      glide = undefined;
      delete wheel.dataset.timeGlide;
    };
    const advance = (time: number) => {
      if (!glide) return;
      // Retarget the running glide without restarting its easing on every tick.
      // A 32 ms time constant closes most of a one-row gap in the first 70 ms.
      const elapsed = Math.max(0, time - glide.time);
      glide.time = time;
      const remaining = (glide.target - glide.position) * Math.exp(-elapsed / 32);
      if (reduced.matches || Math.abs(remaining * step) < 0.5) {
        center(glide.target);
        stop();
        return;
      }
      glide.position = glide.target - remaining;
      center(glide.position);
      glide.frame = view.requestAnimationFrame(advance);
    };
    const choose = (row: number, source: 'click' | 'wheel' | 'key' = 'key') => {
      if (!step) return;
      if (source !== 'wheel') wheel.focus({ preventScroll: true });
      if (source === 'key' || reduced.matches) {
        stop();
        center(row);
      } else if (glide && source === 'wheel') {
        glide.target = row;
      } else {
        wheel.dataset.timeGlide = '';
        glide = {
          position: position(),
          target: row,
          time: view.performance.now(),
          frame: glide?.frame ?? view.requestAnimationFrame(advance),
        };
      }
      select(unit, wrap(row));
    };
    // The popover starts hidden. Measure the snap interval once it has a layout.
    const align = () => {
      if (!wheel.clientHeight) return;
      const measured = (wheel.scrollHeight - wheel.clientHeight) / (wheel.childElementCount - 1);
      if (measured === step) return;
      stop();
      step = measured;
      const selected = wheel.querySelector('[aria-selected="true"]');
      if (selected) center(Array.from(wheel.children).indexOf(selected) - count);
    };
    align();
    scrollColumn.set(wheel, (direction) => {
      if (!step) align();
      if (step) choose(current() + direction, 'wheel');
    });
    const observer = new ResizeObserver(align);
    observer.observe(wheel);
    signal.addEventListener('abort', () => {
      observer.disconnect();
      stop();
    });
    wheel.addEventListener(
      'pointerdown',
      (event) => {
        if (event.pointerType !== 'mouse') stop();
      },
      { signal },
    );
    wheel.addEventListener(
      'scroll',
      () => {
        if (!step || !wheel.clientHeight || glide) return;
        const row = position();
        const nearest = Math.round(row);
        if (nearest < 0 || nearest >= count) center(row);
        select(unit, wrap(nearest));
      },
      { signal },
    );
    wheel.addEventListener(
      'click',
      (event) => {
        if (!(event.target instanceof Element)) return;
        const index = Array.from(wheel.children).indexOf(event.target);
        if (!step) align();
        if (index >= 0) choose(index - count, 'click');
      },
      { signal },
    );
    wheel.addEventListener(
      'keydown',
      (event) => {
        // A key can arrive after showPopover but before the first resize notification.
        if (!step) align();
        if (!step) return;
        switch (event.key) {
          case 'ArrowUp':
            choose(current() - 1);
            break;
          case 'ArrowDown':
            choose(current() + 1);
            break;
          case 'Home':
            choose(0);
            break;
          case 'End':
            choose(count - 1);
            break;
          default:
            return;
        }
        event.preventDefault();
      },
      { signal },
    );
  }

  let lastColumn: Element | undefined;
  let lastTime = 0;
  let distance = 0;
  group.addEventListener(
    'wheel',
    (event) => {
      if (
        event.defaultPrevented ||
        !event.cancelable ||
        event.ctrlKey ||
        event.metaKey ||
        !event.deltaY ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
      )
        return;
      // Browsers can keep targeting the first scroller throughout a wheel gesture.
      const hit = group.ownerDocument.elementFromPoint(event.clientX, event.clientY);
      const column = hit?.closest('[data-time-unit]');
      if (!column || !scrollColumn.has(column)) return;
      event.preventDefault();
      event.stopPropagation();

      // Accumulate fine touchpad motion, but never jump several rows for one mouse tick.
      if (
        lastColumn !== column ||
        event.timeStamp - lastTime > 180 ||
        distance * event.deltaY < 0
      ) {
        distance = 0;
      }
      lastColumn = column;
      lastTime = event.timeStamp;
      distance += event.deltaY;
      if (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL && Math.abs(distance) < 16) return;
      scrollColumn.get(column)?.(Math.sign(distance));
      distance = 0;
    },
    { signal, passive: false },
  );
  return () => controller.abort();
}
