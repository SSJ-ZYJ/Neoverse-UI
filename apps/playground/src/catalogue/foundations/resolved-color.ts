/** Format a resolved RGB color for display beside its swatch */
export function formatResolvedColor(value: string): string {
  const match = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/.exec(value);
  if (match === null) return value;

  const alpha = match[4];
  if (alpha !== undefined && Number(alpha) === 0) return 'transparent';

  if (alpha === undefined || Number(alpha) >= 1) {
    const toHex = (channel: string | undefined) => Number(channel).toString(16).padStart(2, '0');
    return `#${toHex(match[1])}${toHex(match[2])}${toHex(match[3])}`;
  }

  const roundedAlpha = Math.round(Number(alpha) * 100) / 100;
  return `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${roundedAlpha})`;
}
