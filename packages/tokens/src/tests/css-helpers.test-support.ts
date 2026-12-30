type ShadowLayer = [boolean, number, number, number, number];

const splitShadowLayers = (value: string): string[] => {
  const layers: string[] = [];
  let start = 0;
  let parentheses = 0;

  for (let index = 0; index < value.length; index += 1) {
    if (value[index] === '(') {
      parentheses += 1;
    } else if (value[index] === ')') {
      parentheses -= 1;
    } else if (value[index] === ',' && parentheses === 0) {
      layers.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }

  layers.push(value.slice(start).trim());
  return layers;
};

export const parseShadowLayers = (value: string): ShadowLayer[] =>
  splitShadowLayers(value).map((layer) => {
    const match =
      /^(inset\s+)?(-?[\d.]+(?:px|rem)?)\s+(-?[\d.]+(?:px|rem)?)\s+([\d.]+(?:px|rem)?)(?:\s+(-?[\d.]+(?:px|rem)?))?/.exec(
        layer,
      );

    if (match === null) {
      throw new Error(`Unable to parse shadow layer: ${layer}`);
    }

    const offsetX = match[2];
    const offsetY = match[3];
    const blur = match[4];
    const spread = match[5] ?? '0';

    if (offsetX === undefined || offsetY === undefined || blur === undefined) {
      throw new Error(`Incomplete shadow layer: ${layer}`);
    }

    const toPx = (token: string): number =>
      Number.parseFloat(token) * (token.endsWith('rem') ? 16 : 1);

    return [match[1] !== undefined, toPx(offsetX), toPx(offsetY), toPx(blur), toPx(spread)];
  });

export const shadowReach = (layer: ShadowLayer | undefined): number => {
  if (!layer) throw new Error('Missing shadow layer');
  const [, x, y, blur, spread] = layer;
  return Math.abs(x) + Math.abs(y) + blur + spread;
};

const readCss = async (url: URL) => (await Bun.file(url).text()).replace(/\r\n?/g, '\n');

export const readTokenCss = (file: string) => readCss(new URL(`../${file}`, import.meta.url));

export const readDarkTokenCss = async () =>
  (await Promise.all(['themes/dark.css', 'themes/dark-glass.css'].map(readTokenCss))).join('\n');

export const readBuiltTokenCss = () => readCss(new URL('../../dist/tokens.css', import.meta.url));
