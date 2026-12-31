// A 2D affine basis cannot represent perspective or rotations out of the
// surface plane. Do not penalize layers promoted with translateZ(0).
export function hasSpatialTransform(style: CSSStyleDeclaration): boolean {
  if (style.perspective && style.perspective !== 'none') return true;
  const { rotate, transform } = style;
  if (rotate?.includes(' ') && !/^(?:z|0\s+0\s+\S+)\s/i.test(rotate)) return true;
  if (!transform || transform === 'none' || transform.startsWith('matrix(')) return false;
  if (!transform.startsWith('matrix3d(')) {
    return /(?:perspective|rotate[xy]|rotate3d|scale3d)\(/i.test(transform);
  }
  const m = transform.slice(9, -1).split(',').map(Number);
  return (
    m[2] !== 0 ||
    m[3] !== 0 ||
    m[6] !== 0 ||
    m[7] !== 0 ||
    m[8] !== 0 ||
    m[9] !== 0 ||
    m[10] !== 1 ||
    m[11] !== 0 ||
    m[14] !== 0 ||
    m[15] !== 1
  );
}

// Only simple axis-aligned insets can be represented by a scissor. A rounded
// inset, calc(), geometry box or path must follow the browser's painted outline.
export function needsLocalClip(clip: string): boolean {
  return Boolean(
    clip && clip !== 'none' && (!/^inset\([^()]+\)$/.test(clip) || clip.includes('round')),
  );
}
