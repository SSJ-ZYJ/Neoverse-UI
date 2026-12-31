import type { GlassGl } from '../gl-program.js';
import type { ContourMask } from '../surface-geometry.js';
import type { CanvasViewport } from './viewport.js';

export type UploadContours = (
  foreground: readonly ContourMask[],
  clips: readonly ContourMask[] | undefined,
  viewport: CanvasViewport,
) => boolean;

/** Each linked program owns exactly as much storage as its mask arrays. */
export function createContourUniforms(
  gl: GlassGl,
  program: WebGLProgram,
  capacity: number,
): UploadContours {
  const rects = new Float32Array(capacity * 4);
  const bases = new Float32Array(capacity * 4);
  const radii = new Float32Array(capacity * 4);
  const rectLocation = gl.getUniformLocation(program, 'u_occluders');
  const basisLocation = gl.getUniformLocation(program, 'u_occluder_basis');
  const radiiLocation = gl.getUniformLocation(program, 'u_occluder_radii');
  const foregroundCount = gl.getUniformLocation(program, 'u_occluder_count');
  const maskCount = gl.getUniformLocation(program, 'u_mask_count');

  // A partial set would paint on top of some covers or outside a clipped
  // corner. Leave the whole rim to DOM compositing instead, including chroma.
  return (foreground, clips, viewport) => {
    const count = foreground.length + (clips?.length ?? 0);
    if (count > capacity) return false;
    for (let i = 0; i < count; i++) {
      const mask = foreground[i] ?? clips?.[i - foreground.length];
      if (!mask || mask.requiresLocalEdge) return false;
      const offset = i * 4;
      rects[offset] = mask.left - viewport.left;
      rects[offset + 1] = mask.top - viewport.top;
      rects[offset + 2] = mask.width;
      rects[offset + 3] = mask.height;
      bases.set(mask.invBasis, offset);
      // Signed GPU radii carry the contour without another uniform array.
      const sign = mask.continuous ? -1 : 1;
      const [tr, br, bl, tl] = mask.radii;
      radii[offset] = sign * tr;
      radii[offset + 1] = sign * br;
      radii[offset + 2] = sign * bl;
      radii[offset + 3] = sign * tl;
    }
    gl.uniform1f(foregroundCount, foreground.length);
    gl.uniform1f(maskCount, count);
    if (count) {
      gl.uniform4fv(rectLocation, rects);
      gl.uniform4fv(basisLocation, bases);
      gl.uniform4fv(radiiLocation, radii);
    }
    return true;
  };
}
