/**
 * Measures WCAG contrast from the rendered document, not from token strings.
 * Border targets compare the top edge with the immediately surrounding surface.
 * Fill targets compare the plate with its track; paired text reads a sibling
 * indicator's paint when the label itself has no background.
 * Uniform backdrop colors include the brightness and contrast of the sampling
 * surface and the uniform button feedback tint. Spatial blur and other
 * background images are not measured here.
 *
 * The function runs inside the page, so it carries its own canvas-based color
 * parsing: the engine serializes colors as `rgb()`, `rgba()`, `color(srgb ...)`
 * or a named value depending on the declaration, and canvas normalizes all of
 * them to 8-bit RGBA.
 */
export type ContrastSample = {
  selector: string;
  text: string;
  ratio: number;
  foreground: string;
  background: string;
  fontSize: string;
  fontWeight: string;
};

type ContrastTarget =
  | string
  | { border: string }
  | { fill: string }
  | { placeholder: string }
  | { text: string; plate: string };

type Rgb = [number, number, number];
type Rgba = [number, number, number, number];

export function measureContrast(targets: readonly ContrastTarget[]): ContrastSample[] {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) throw new Error('A 2D canvas context is required');

  const parse = (value: string): Rgba => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = '#000000';
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    return [red ?? 0, green ?? 0, blue ?? 0, (alpha ?? 255) / 255];
  };

  const composite = (
    foreground: readonly number[],
    background: readonly number[],
  ): [number, number, number] => {
    const alpha = foreground[3] ?? 1;
    return [0, 1, 2].map((index) =>
      Math.round((foreground[index] ?? 0) * alpha + (background[index] ?? 0) * (1 - alpha)),
    ) as [number, number, number];
  };

  const luminance = (color: readonly number[]): number => {
    const [red, green, blue] = color.slice(0, 3).map((channel) => {
      const value = (channel ?? 0) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };

  const ratio = (first: readonly number[], second: readonly number[]): number => {
    const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a) as [
      number,
      number,
    ];
    return (lighter + 0.05) / (darker + 0.05);
  };

  const tone = (color: Rgb, filter: string) => {
    for (const [, kind, amount, percent] of filter.matchAll(
      /(brightness|contrast)\(([\d.]+)(%)?\)/g,
    )) {
      const scale = Number(amount) / (percent ? 100 : 1);
      const pivot = kind === 'contrast' ? 127.5 : 0;
      color = color.map((value) =>
        Math.max(0, Math.min(255, (value - pivot) * scale + pivot)),
      ) as Rgb;
    }
    return color;
  };

  const backdrop = (element: Element | null): Rgb => {
    const layers: { color: Rgba; filter: string }[] = [];
    let node: Element | null = element;
    while (node !== null) {
      const style = getComputedStyle(node);
      const color = parse(style.backgroundColor);
      if (node.classList.contains('ui-button') && style.backgroundImage !== 'none') {
        const tint = style.getPropertyValue('--neoverse-button-tone-color');
        if (tint) layers.push({ color: parse(tint), filter: '' });
      }
      layers.push({
        color,
        filter:
          style.getPropertyValue('backdrop-filter') ||
          style.getPropertyValue('-webkit-backdrop-filter'),
      });
      if (color[3] >= 0.999) break;
      node = node.parentElement;
    }
    let base: [number, number, number] = [255, 255, 255];
    for (const { color, filter } of layers.reverse()) base = composite(color, tone(base, filter));
    return base;
  };

  const samples: ContrastSample[] = [];
  for (const target of targets) {
    const selector =
      typeof target === 'string'
        ? target
        : 'border' in target
          ? target.border
          : 'fill' in target
            ? target.fill
            : 'placeholder' in target
              ? target.placeholder
              : target.text;
    for (const element of document.querySelectorAll(selector)) {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (rect.width === 0 || rect.height === 0 || style.visibility === 'hidden') continue;
      let background: [number, number, number];
      let paint = style.color;
      let underlay: [number, number, number];
      if (typeof target === 'string' || 'placeholder' in target) {
        if (typeof target !== 'string') paint = getComputedStyle(element, '::placeholder').color;
        background = backdrop(element);
        underlay = background;
      } else if ('plate' in target) {
        const plate = document.querySelector(target.plate);
        if (!plate) throw new Error(`Missing text contrast plate: ${target.plate}`);
        background = backdrop(plate);
        underlay = background;
      } else {
        background = backdrop(element.parentElement);
        if ('fill' in target) {
          const foreground = backdrop(element);
          paint = `rgb(${foreground.join(' ')})`;
          underlay = background;
        } else {
          paint = style.borderTopColor;
          underlay = backdrop(element);
        }
      }
      const foreground = composite(parse(paint), underlay);
      samples.push({
        selector,
        text: (element.textContent ?? '').trim().slice(0, 40),
        ratio: Number(ratio(foreground, background).toFixed(2)),
        foreground: paint,
        background: `rgb(${background.join(' ')})`,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
      });
    }
  }
  return samples;
}
