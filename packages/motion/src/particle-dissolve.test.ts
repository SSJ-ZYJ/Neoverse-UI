import { afterEach, beforeEach, expect, test } from 'bun:test';
import { closeMotionDom, motionDom, pendingFrames } from './motion.test-support.js';
import {
  createParticleDissolve,
  type ParticleDissolveMode,
  particleDissolvePresets,
  prewarmParticleDissolve,
  supportsParticleCapture,
  supportsParticleDissolve,
} from './particles/particle-dissolve.js';

const uniforms = [
  'uContent',
  'uRes',
  'uGrid',
  'uAnchor',
  'uDensity',
  'uSpread',
  'uGravity',
  'uSwirl',
  'uProgress',
  'uSize',
  'uDpr',
  'uTime',
  'uDark',
];

class GlState {
  contextLost = false;
  drawCalls = 0;
  programs = 0;
  textures = 0;
  readonly values = new Map<string, number>();
}

const glByCanvas = new Map<HTMLCanvasElement, GlState>();
let frames: Map<number, FrameRequestCallback>;
let capture: 'unsupported' | 'enabled' | 'failure';
let webgl: 'enabled' | 'missing' | 'throws';
let captures = 0;
let fills = 0;

// These methods configure GPU state but have no output in the CPU-only recorder.
const configure = () => undefined;

function webglContext(canvas: HTMLCanvasElement) {
  if (webgl === 'throws') throw new Error('WebGL is unavailable');
  if (webgl === 'missing') return null;
  const state = new GlState();
  glByCanvas.set(canvas, state);
  return {
    LINK_STATUS: 1,
    ACTIVE_UNIFORMS: 2,
    activeTexture: configure,
    attachShader: configure,
    bindTexture: configure,
    bindVertexArray: configure,
    blendFuncSeparate: configure,
    clear: configure,
    clearColor: configure,
    compileShader: configure,
    createProgram() {
      state.programs++;
      return {};
    },
    createShader: () => ({}),
    createTexture() {
      state.textures++;
      return {};
    },
    createVertexArray: () => ({}),
    deleteProgram: configure,
    deleteShader: configure,
    deleteTexture: configure,
    deleteVertexArray: configure,
    drawArrays() {
      state.drawCalls++;
    },
    enable: configure,
    flush: configure,
    getActiveUniform: (_program: unknown, index: number) => ({ name: uniforms[index] }),
    getExtension: (name: string) =>
      name === 'WEBGL_lose_context'
        ? {
            loseContext() {
              state.contextLost = true;
            },
          }
        : null,
    getProgramParameter(_program: unknown, parameter: number) {
      return parameter === this.LINK_STATUS ? true : uniforms.length;
    },
    getShaderParameter: () => true,
    getUniformLocation: (_program: unknown, name: string) => name,
    isContextLost: () => state.contextLost,
    linkProgram: configure,
    shaderSource: configure,
    texImage2D: configure,
    texParameteri: configure,
    uniform1f(location: string, value: number) {
      state.values.set(location, value);
    },
    uniform1i: configure,
    uniform2f: configure,
    useProgram: configure,
    viewport: configure,
  };
}

function captureImage() {
  captures++;
  if (capture === 'failure') throw new Error('capture failed');
}

function dustContext() {
  return {
    beginPath: configure,
    clip: configure,
    fill() {
      fills++;
    },
    fillRect() {
      fills++;
    },
    fillText: configure,
    rect: configure,
    restore: configure,
    save: configure,
    scale: configure,
    drawElementImage: capture === 'unsupported' ? undefined : captureImage,
  };
}

beforeEach(() => {
  const { win, replace } = motionDom();
  replace(globalThis, 'Node', win.Node);
  capture = 'unsupported';
  webgl = 'enabled';
  captures = 0;
  fills = 0;
  frames = pendingFrames(win);
  const canvas = win.HTMLCanvasElement.prototype;
  replace(canvas, 'getContext', function (this: HTMLCanvasElement, kind: string) {
    if (kind === '2d') return dustContext();
    return kind === 'webgl2' ? webglContext(this) : null;
  });
  replace(canvas, 'requestPaint', function (this: { onpaint?: () => void }) {
    queueMicrotask(() => this.onpaint?.());
  });
});

afterEach(() => {
  // A renderer belongs to its window. A later test cannot borrow this context.
  for (const gl of glByCanvas.values()) gl.contextLost = true;
  glByCanvas.clear();
  frames.clear();
  closeMotionDom();
});

function createSource() {
  const source = document.body.appendChild(document.createElement('div'));
  source.style.backgroundColor = 'rgb(10, 20, 30)';
  source.style.color = 'rgb(240, 240, 240)';
  source.textContent = 'Leaving panel';
  source.getBoundingClientRect = () => new window.DOMRect(20, 30, 240, 120);
  return source;
}

function dissolve(source: HTMLElement, mode: ParticleDissolveMode, durationMs = 100) {
  const handle = createParticleDissolve({ source, mode, durationMs });
  if (!handle) throw new Error(`Expected a playable ${mode} dissolve`);
  return handle;
}

function runNextFrame(now: number) {
  const frame = frames.entries().next().value;
  if (!frame) throw new Error('No animation frame was scheduled');
  const [id, callback] = frame;
  frames.delete(id);
  callback(now);
}

test('high quality samples more densely and spreads dust farther than medium', () => {
  const { high, medium } = particleDissolvePresets;
  expect(high.density).toBeLessThan(medium.density);
  expect(high.spread).toBeGreaterThan(medium.spread);
  expect(high.gravity).toBeLessThan(medium.gravity);
  expect(medium.gravity).toBeLessThan(0);
});

test('WebGL2 and HTML-in-Canvas capture are detected independently', () => {
  expect(supportsParticleDissolve()).toBe(true);
  expect(supportsParticleCapture()).toBe(false);
  capture = 'enabled';
  expect(supportsParticleCapture()).toBe(true);
  webgl = 'missing';
  expect(supportsParticleDissolve()).toBe(false);
  webgl = 'throws';
  expect(supportsParticleDissolve()).toBe(false);
  expect(supportsParticleCapture()).toBe(true);
  capture = 'unsupported';
  expect(supportsParticleCapture()).toBe(false);
});

test.each(['no document', 'detached', 'reduced motion', 'no WebGL2'])(
  'returns null: %s',
  (reason) => {
    const source = createSource();
    if (reason === 'no document') Reflect.deleteProperty(globalThis, 'document');
    if (reason === 'detached') source.remove();
    if (reason === 'reduced motion') {
      Object.defineProperty(window, 'matchMedia', { value: () => ({ matches: true }) });
    }
    if (reason === 'no WebGL2') webgl = 'missing';
    expect(createParticleDissolve({ source })).toBeNull();
  },
);

test('synthetic dust paints measurable surfaces and runs a playable WebGL lifecycle', async () => {
  const source = createSource();
  const child = source.appendChild(document.createElement('span'));
  child.textContent = 'Mass';
  child.style.backgroundColor = 'rgb(200, 100, 50)';
  child.getBoundingClientRect = () => new window.DOMRect(40, 60, 80, 20);
  const handle = dissolve(source, 'synthetic');
  expect(fills).toBeGreaterThan(1);
  expect(handle.debug()).toEqual({
    destroyed: false,
    drawCalls: 0,
    durationMs: 100,
    playing: false,
    progress: 0,
    textureReady: true,
  });
  const gl = glByCanvas.get(handle.canvas);
  expect(gl?.textures).toBe(1);
  expect(gl?.programs).toBe(1);
  handle.play();
  expect(frames.size).toBe(1);
  runNextFrame(performance.now() + 50);
  expect(handle.debug().drawCalls).toBe(1);
  expect(handle.debug().progress).toBeCloseTo(0.5, 1);
  expect(gl?.drawCalls).toBe(1);
  expect(gl?.values.get('uProgress')).toBeCloseTo(0.5, 1);
  expect(gl?.values.get('uDark')).toBe(0);
  await expect(handle.firstFrame).resolves.toBe(true);
  runNextFrame(performance.now() + 500);
  expect(handle.debug()).toMatchObject({ drawCalls: 2, progress: 1 });
  await expect(handle.settled).resolves.toBe(true);
  handle.play();
  expect(frames.size).toBe(0);
  handle.destroy();
  expect(handle.debug().destroyed).toBe(true);
  expect(handle.canvas.isConnected).toBe(false);
  handle.destroy();
});

test('capture waits for paint, strips excluded nodes and pins the clone geometry', async () => {
  capture = 'enabled';
  const source = createSource();
  source.append(document.createElement('video'));
  const handle = dissolve(source, 'capture', 80);
  expect(handle.debug().textureReady).toBe(false);
  const clone = document.querySelector<HTMLElement>(
    '.nv-particle-source > [data-neoverse-particle-capture]',
  );
  expect(clone?.getAttribute('data-neoverse-particle-capture')).toBe('');
  expect(clone?.getAttribute('drawable')).toBe('');
  expect(clone?.getAttribute('aria-hidden')).toBe('true');
  expect(clone?.style.width).toBe('240px');
  expect(clone?.querySelector('video')).toBeNull();
  handle.play();
  await Promise.resolve();
  expect(handle.debug().textureReady).toBe(true);
  expect(captures).toBe(1);
  expect(frames.size).toBe(1);
  runNextFrame(performance.now() + 81);
  await expect(handle.firstFrame).resolves.toBe(true);
  await expect(handle.settled).resolves.toBe(true);
  handle.destroy();
});

test('capture fails closed without the capture pair and on paint failure', async () => {
  const source = createSource();
  expect(createParticleDissolve({ source, mode: 'capture' })).toBeNull();
  capture = 'failure';
  const handle = dissolve(source, 'capture');
  handle.play();
  await Promise.resolve();
  expect(handle.debug().textureReady).toBe(false);
  await expect(handle.firstFrame).resolves.toBe(false);
  await expect(handle.settled).resolves.toBe(false);
  expect(frames.size).toBe(0);
  handle.destroy();
});

test('destroy before paint cancels pending capture and resolves both signals false', async () => {
  capture = 'enabled';
  const handle = dissolve(createSource(), 'capture');
  handle.destroy();
  expect(handle.debug()).toMatchObject({ destroyed: true, textureReady: false });
  await expect(handle.firstFrame).resolves.toBe(false);
  await expect(handle.settled).resolves.toBe(false);
  expect(captures).toBe(0);
});

test('sequential dissolves share a renderer while simultaneous ones use separate canvases', () => {
  const source = createSource();
  const first = dissolve(source, 'synthetic');
  const second = dissolve(source, 'synthetic');
  expect(second.canvas).not.toBe(first.canvas);
  second.destroy();
  first.destroy();
  const reused = dissolve(source, 'synthetic');
  expect(reused.canvas).toBe(first.canvas);
  reused.destroy();
});

test('prewarm reuses the idle renderer and recreates it after WebGL context loss', () => {
  prewarmParticleDissolve();
  const idle = [...glByCanvas].find(([, gl]) => !gl.contextLost);
  if (!idle) throw new Error('Prewarming did not create a usable WebGL context');
  const [canvas, gl] = idle;
  const source = createSource();
  const first = dissolve(source, 'synthetic');
  expect(first.canvas).toBe(canvas);
  first.destroy();
  gl.contextLost = true;
  const second = dissolve(source, 'synthetic');
  expect(second.canvas).not.toBe(first.canvas);
  second.destroy();
});
