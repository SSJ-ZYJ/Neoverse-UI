import { type Mock, vi } from 'vitest';

type Location = { name: string };
const record: () => Mock<(...args: unknown[]) => void> = vi.fn;

/** Create a WebGL stub that records renderer calls */
export const createFakeGl = () => {
  const parameters: Record<number, number | number[]> = {};
  const loseContext = vi.fn<() => void>();
  const gl = {
    ARRAY_BUFFER: 0x8892,
    BLEND: 0x0be2,
    COLOR_BUFFER_BIT: 0x4000,
    COMPILE_STATUS: 0x8b81,
    FRAGMENT_SHADER: 0x8b30,
    FLOAT: 0x1406,
    HIGH_FLOAT: 0x8df2,
    LINK_STATUS: 0x8b82,
    MAX_FRAGMENT_UNIFORM_VECTORS: 0x8dfd,
    MAX_RENDERBUFFER_SIZE: 0x84e8,
    MAX_VIEWPORT_DIMS: 0x0d3a,
    SRC_ALPHA: 0x0302,
    ONE: 1,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    TEXTURE0: 0x84c0,
    TEXTURE_2D: 0x0de1,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    LINEAR: 0x2601,
    CLAMP_TO_EDGE: 0x812f,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    activeTexture: record(),
    bindTexture: record(),
    createTexture: vi.fn(() => ({})),
    deleteTexture: record(),
    texParameteri: record(),
    texImage2D: record(),
    uniform1i: record(),
    SCISSOR_TEST: 0x0c11,
    STATIC_DRAW: 0x88e4,
    TRIANGLE_STRIP: 0x0005,
    VERTEX_SHADER: 0x8b31,
    attachShader: record(),
    bindBuffer: record(),
    blendFunc: record(),
    blendFuncSeparate: record(),
    bufferData: record(),
    clear: record(),
    clearColor: record(),
    compileShader: record(),
    createBuffer: vi.fn((): object | null => ({})),
    createProgram: vi.fn((): object | null => ({})),
    createShader: vi.fn((): object | null => ({})),
    deleteBuffer: record(),
    deleteProgram: record(),
    deleteShader: record(),
    drawArrays: record(),
    disable: record(),
    enable: record(),
    enableVertexAttribArray: record(),
    getAttribLocation: vi.fn(() => 0),
    getExtension: vi.fn((name: string) => (name === 'WEBGL_lose_context' ? { loseContext } : null)),
    getParameter: vi.fn((name: number) => parameters[name]),
    getProgramParameter: vi.fn(() => true),
    getShaderParameter: vi.fn(() => true),
    getShaderPrecisionFormat: vi.fn<WebGLRenderingContext['getShaderPrecisionFormat']>(() => ({
      rangeMin: 127,
      rangeMax: 127,
      precision: 23,
    })),
    getUniformLocation: vi.fn((_: unknown, name: string) => ({ name })),
    isContextLost: vi.fn(() => false),
    linkProgram: record(),
    loseContext,
    parameters,
    shaderSource: record(),
    scissor: vi.fn<WebGLRenderingContext['scissor']>(),
    uniform1f: vi.fn<(location: Location, value: number) => void>(),
    uniform2f: vi.fn<(location: Location, x: number, y: number) => void>(),
    uniform3f: vi.fn<(location: Location, x: number, y: number, z: number) => void>(),
    uniform4f: vi.fn<(location: Location, x: number, y: number, z: number, w: number) => void>(),
    uniform4fv: vi.fn<(location: Location, values: Float32Array) => void>(),
    uniform1fv: record(),
    useProgram: record(),
    vertexAttribPointer: record(),
    viewport: record(),
  };
  parameters[gl.MAX_FRAGMENT_UNIFORM_VECTORS] = 224;
  parameters[gl.MAX_VIEWPORT_DIMS] = [16384, 16384];
  parameters[gl.MAX_RENDERBUFFER_SIZE] = 16384;
  return gl;
};

type FakeGl = ReturnType<typeof createFakeGl>;

/** Override canvas context selection for a renderer test */
export const installCanvasContext = (contexts: { webgl2?: FakeGl; webgl?: FakeGl } = {}): void => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((kind) => {
    if (kind === 'webgl2') {
      return (contexts.webgl2 ?? null) as never;
    }
    if (kind === 'webgl') {
      return (contexts.webgl ?? null) as never;
    }
    return null as never;
  });
};
