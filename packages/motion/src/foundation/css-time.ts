const cssDuration = /^(\+?(?:\d*\.)?\d+(?:e[+-]?\d+)?)(ms|s)$/i;

/** Convert a nonnegative CSS duration in `ms` or `s` to milliseconds, or `NaN` if invalid */
export function cssTimeToMilliseconds(value: string): number {
  const match = cssDuration.exec(value.trim());
  if (!match) return Number.NaN;
  const milliseconds = Number(match[1]) * (match[2]?.length === 1 ? 1000 : 1);
  return Number.isFinite(milliseconds) ? milliseconds : Number.NaN;
}
