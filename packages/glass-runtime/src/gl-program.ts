import { getGlassFragmentShader, glassVertexShader } from './shader.js';
import { maxContourMasks } from './surface-geometry.js';

export type GlassGl = WebGLRenderingContext | WebGL2RenderingContext;

// One vec4, six vec3s, a vec2 and eleven floats pack into nine vectors.
// Linking still checks how the driver packs those non-array uniforms.
const fixedFragmentVectors = 9;
const vectorsPerMask = 3;

/** Reserve high precision for subpixel distances and fit whole contour masks in WebGL1 */
export const getGlassMaskCapacity = (gl: WebGLRenderingContext): number => {
  const vectors: number = gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) ?? 0;
  const capacity = Math.floor((vectors - fixedFragmentVectors) / vectorsPerMask);
  if (capacity < 1) return 0;
  const highp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  return (highp?.precision ?? 0) >= 16 ? Math.min(capacity, maxContourMasks) : 0;
};

const createShader = (gl: GlassGl, type: number, source: string): WebGLShader | undefined => {
  const shader = gl.createShader(type);
  if (shader === null) {
    return undefined;
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return undefined;
  }

  return shader;
};

/** Compile the edge program with the same mask capacity as its uniform buffers */
export const createProgram = (gl: GlassGl, maskCapacity: number): WebGLProgram | undefined => {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, glassVertexShader);
  if (vertexShader === undefined) return undefined;
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, getGlassFragmentShader(maskCapacity));
  if (fragmentShader === undefined) {
    gl.deleteShader(vertexShader);
    return undefined;
  }

  const program = gl.createProgram();
  if (program === null) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return undefined;
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return undefined;
  }

  return program;
};
