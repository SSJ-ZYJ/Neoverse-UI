import { chromium, type Page } from '@playwright/test';
import { occluderSelector } from '../../packages/glass-runtime/src/rendering/occlusion';
import { glassSelector } from '../../packages/glass-runtime/src/rendering/style-resolution';

// Run on a remote rendering host against two already served, otherwise identical
// pages. No browser storage, screenshots, DOM text or raw trace leaves the runner.
type Counts = { boxes: number; draws: number; probes: number };
type ProbeWindow = typeof window & { scrollCounts: Counts; scrollSurfaces: WeakSet<Element> };
const trajectory = { start: 200, step: 26, steps: 18 };

function instrument() {
  const scope = window as ProbeWindow;
  scope.scrollSurfaces = new WeakSet();
  scope.scrollCounts = { boxes: 0, draws: 0, probes: 0 };
  const bounds = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () {
    if (scope.scrollSurfaces.has(this)) scope.scrollCounts.boxes++;
    return bounds.call(this);
  };
  const stack = Document.prototype.elementsFromPoint;
  Document.prototype.elementsFromPoint = function (x, y) {
    scope.scrollCounts.probes++;
    return stack.call(this, x, y);
  };
  for (const api of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const draw = api.prototype.drawArrays;
    api.prototype.drawArrays = function (mode, first, count) {
      if (
        this.canvas instanceof HTMLCanvasElement &&
        this.canvas.hasAttribute('data-neoverse-glass-renderer-canvas')
      ) {
        scope.scrollCounts.draws++;
      }
      draw.call(this, mode, first, count);
    };
  }
}

// CDP declares the trace envelope as a string dictionary; Paint embeds a
// structured clip, absent on some Chromium versions and non-content events.
function paintClip(args: unknown): number[] | undefined {
  if (!args || typeof args !== 'object' || !('data' in args)) return;
  const { data } = args;
  if (!data || typeof data !== 'object' || !('clip' in data)) return;
  const { clip } = data;
  if (Array.isArray(clip) && clip.length === 8 && clip.every(Number.isFinite)) return clip;
}

async function measure(page: Page, url: string) {
  await page.addInitScript(instrument);
  await page.goto(url, { waitUntil: 'load' });
  const geometry = await page.evaluate(
    async ({ start, step, steps, selector }) => {
      await document.fonts.ready;
      window.scrollTo({ top: start, behavior: 'instant' });
      // Start outside the preceding scroll burst, not in the middle of activation.
      const idle = Promise.withResolvers<void>();
      setTimeout(idle.resolve, 300);
      await idle.promise;
      const root = document.documentElement;
      if (scrollY !== start || root.scrollHeight - root.clientHeight < start + step * steps)
        throw new Error('Not enough scroll range for the comparison');
      const surfaces = document.querySelectorAll(selector);
      (window as ProbeWindow).scrollSurfaces = new WeakSet(surfaces);
      const table = document.querySelector<HTMLTableElement>(
        '.ui-table[data-neoverse-glass-nesting="inherit"]',
      );
      const card = table?.closest('.ui-card');
      return {
        width: root.clientWidth,
        height: root.clientHeight,
        contentHeight: root.scrollHeight,
        theme: getComputedStyle(root).colorScheme,
        surfaces: surfaces.length,
        rows: table?.tBodies[0]?.rows.length ?? 0,
        cardHeight: card?.getBoundingClientRect().height ?? 0,
        filter: card ? getComputedStyle(card).backdropFilter : null,
        renderer: root.getAttribute('data-neoverse-glass-renderer'),
      };
    },
    { ...trajectory, selector: `${glassSelector}, ${occluderSelector}` },
  );

  const session = await page.context().newCDPSession(page);
  let rasterTasks = 0;
  let paints = 0;
  let clippedPaints = 0;
  let paintedArea = 0;
  let largestPaint = 0;
  session.on('Tracing.dataCollected', ({ value }) => {
    for (const event of value) {
      if (event.name === 'RasterTask') rasterTasks++;
      if (event.name !== 'Paint') continue;
      paints++;
      const clip = paintClip(event.args);
      if (!clip) continue;
      const x = clip.filter((_, i) => i % 2 === 0);
      const y = clip.filter((_, i) => i % 2 === 1);
      const area = (Math.max(...x) - Math.min(...x)) * (Math.max(...y) - Math.min(...y));
      clippedPaints++;
      paintedArea += area;
      largestPaint = Math.max(largestPaint, area);
    }
  });
  const scriptDuration = async () => {
    const { metrics } = await session.send('Performance.getMetrics');
    const script = metrics.find((entry) => entry.name === 'ScriptDuration');
    if (!script) throw new Error('Chromium did not return ScriptDuration');
    return script.value;
  };
  await session.send('Performance.enable');
  await session.send('Tracing.start', {
    categories: 'devtools.timeline,disabled-by-default-devtools.timeline,cc',
    transferMode: 'ReportEvents',
  });
  const before = await scriptDuration();
  const frames = await page.evaluate(async ({ start, step, steps }) => {
    const scope = window as ProbeWindow;
    const card = document
      .querySelector('.ui-table[data-neoverse-glass-nesting="inherit"]')
      ?.closest('.ui-card');
    const next = () => {
      const frame = Promise.withResolvers<number>();
      requestAnimationFrame(frame.resolve);
      return frame.promise;
    };
    const result = [];
    let last = await next();
    for (let i = 1; i <= steps; i++) {
      scope.scrollCounts = { boxes: 0, draws: 0, probes: 0 };
      const top = start + step * i;
      // Register the sample after the renderer's scroll listener has queued its frame.
      const moved = Promise.withResolvers<number>();
      document.addEventListener('scroll', () => requestAnimationFrame(moved.resolve), {
        once: true,
      });
      scrollTo({ top, behavior: 'instant' });
      const now = await moved.promise;
      if (scrollY !== top) throw new Error('Scroll path interrupted');
      result.push({
        top,
        ...scope.scrollCounts,
        ms: now - last,
        filter: card ? getComputedStyle(card).backdropFilter : null,
      });
      last = now;
    }
    return result;
  }, trajectory);
  const scriptMs = ((await scriptDuration()) - before) * 1000;
  const done = Promise.withResolvers<void>();
  session.once('Tracing.tracingComplete', () => done.resolve());
  await session.send('Tracing.end');
  await done.promise;
  await session.detach();
  return {
    geometry,
    frames,
    scriptMs,
    longFrames: frames.filter(({ ms }) => ms > 50).length,
    rasterTasks,
    paints,
    clippedPaints,
    paintedArea,
    largestPaint,
  };
}

const [before, after, width = '1280', scheme = 'light'] = Bun.argv.slice(2);
if (
  !before ||
  !after ||
  !Number.isInteger(Number(width)) ||
  Number(width) < 320 ||
  (scheme !== 'light' && scheme !== 'dark')
) {
  throw new Error(
    'Usage: bun scripts/dev/trace-document-scroll.ts BASELINE_URL CANDIDATE_URL [width] [light|dark]',
  );
}
const browser = await chromium.launch();
try {
  const results = [];
  for (const url of [before, after]) {
    const page = await browser.newPage({
      viewport: { width: Number(width), height: 740 },
      colorScheme: scheme,
    });
    try {
      results.push(await measure(page, url));
    } finally {
      await page.close();
    }
  }
  const [baseline, candidate] = results;
  if (
    !baseline ||
    !candidate ||
    JSON.stringify(baseline.geometry) !== JSON.stringify(candidate.geometry)
  ) {
    throw new Error(`Different scenes: ${JSON.stringify(results.map(({ geometry }) => geometry))}`);
  }
  console.log(
    JSON.stringify({ chromium: browser.version(), trajectory, baseline, candidate }, null, 2),
  );
} finally {
  await browser.close();
}
