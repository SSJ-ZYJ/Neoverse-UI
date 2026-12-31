export type Color = [number, number, number];

const clamp = (value: number): number => Math.min(Math.max(value, 0), 1);

const component = (value: string, scale = 1, percentage = 1): number => {
  if (value === 'none') return 0;
  if (!/^[+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?%?$/.test(value)) return Number.NaN;
  const number = Number.parseFloat(value);
  return value.endsWith('%') ? (number / 100) * percentage : number / scale;
};

const hueDegrees = (value: string): number => {
  if (value.endsWith('%')) return Number.NaN;
  const unit = /(?:deg|grad|rad|turn)$/.exec(value)?.[0];
  if (!unit) return component(value);
  const number = value.slice(0, -unit.length);
  if (number.endsWith('%') || number === 'none') return Number.NaN;
  const degrees =
    unit === 'turn' ? 360 : unit === 'rad' ? 180 / Math.PI : unit === 'grad' ? 0.9 : 1;
  return component(number) * degrees;
};

const hsl = (hue: number, saturation: number, lightness: number): Color => {
  const amplitude = saturation * Math.min(lightness, 1 - lightness);
  const sector = (((hue % 360) + 360) % 360) / 30;
  const channel = (offset: number) => {
    const k = (offset + sector) % 12;
    return lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)];
};

// CSS Color 4: Display P3 and sRGB share a transfer curve, not primaries.
// Convert both wide-gamut spaces in linear light before clipping to the shader gamut.
const linear = (value: number): number =>
  Math.abs(value) <= 0.04045
    ? value / 12.92
    : Math.sign(value) * ((Math.abs(value) + 0.055) / 1.055) ** 2.4;

const srgb = (value: number): number =>
  value >= 1 ? 1 : value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;

const displayP3 = (red: number, green: number, blue: number): Color => {
  const r = linear(red);
  const g = linear(green);
  const b = linear(blue);
  return [
    srgb(1.22494018 * r - 0.22494018 * g),
    srgb(-0.04205695 * r + 1.04205695 * g),
    srgb(-0.01963755 * r - 0.07863605 * g + 1.0982736 * b),
  ];
};

const oklch = (lightness: number, chroma: number, hue: number): Color => {
  const angle = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(angle);
  const b = chroma * Math.sin(angle);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    srgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    srgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    srgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
};

// Shader uniforms carry visible RGB contribution. Premultiply once, after conversion.
export const parseColor = (value: string): Color | undefined => {
  const normalized = value.trim().toLowerCase();
  if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(normalized)) {
    const size = normalized.length <= 5 ? 1 : 2;
    const channel = (index: number) =>
      Number.parseInt(normalized.slice(1 + index * size, 1 + (index + 1) * size), 16) /
      (size === 1 ? 15 : 255);
    const alpha = normalized.length === 1 + 4 * size ? channel(3) : 1;
    return [channel(0) * alpha, channel(1) * alpha, channel(2) * alpha];
  }

  const match = /^(?:(rgba?|hsla?|oklch)\(|color\(\s*(srgb|display-p3)\s+)([^()]*)\)$/.exec(
    normalized,
  );
  if (!match?.[3]) return undefined;
  const space = match[1] ?? match[2];
  const body = match[3].trim();
  const legacy = body.includes(',');
  if (legacy && (!match[1] || space === 'oklch' || body.includes('none'))) return undefined;
  const [channels, opacity, extra] = body.split('/');
  if (extra !== undefined || !channels || (legacy && opacity !== undefined)) return undefined;
  const parts = legacy ? channels.split(/\s*,\s*/) : channels.trim().split(/\s+/);
  const [x, y, z, fourth] = parts;
  if (!x || !y || !z || parts.length > (legacy ? 4 : 3)) return undefined;
  if (legacy) {
    const percent = space === 'hsl' || space === 'hsla' || x.endsWith('%');
    if (percent !== y.endsWith('%') || percent !== z.endsWith('%')) return undefined;
  }
  const alphaToken = fourth ?? opacity?.trim();
  const alpha = alphaToken === undefined ? 1 : clamp(component(alphaToken));
  let rgb: Color;
  if (space === 'oklch') {
    rgb = oklch(clamp(component(x)), Math.max(0, component(y, 1, 0.4)), hueDegrees(z));
  } else if (space === 'hsl' || space === 'hsla') {
    rgb = hsl(hueDegrees(x), clamp(component(y, 100)), clamp(component(z, 100)));
  } else if (space === 'display-p3') {
    rgb = displayP3(component(x), component(y), component(z));
  } else {
    const scale = space === 'srgb' ? 1 : 255;
    rgb = [component(x, scale), component(y, scale), component(z, scale)];
  }
  if (!Number.isFinite(alpha) || !rgb.every(Number.isFinite)) return undefined;
  return [clamp(rgb[0]) * alpha, clamp(rgb[1]) * alpha, clamp(rgb[2]) * alpha];
};
