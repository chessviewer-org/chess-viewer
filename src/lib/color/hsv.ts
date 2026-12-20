export interface Hsv {
  h: number;
  s: number;
  v: number;
}

export interface RgbChannels {
  r: number;
  g: number;
  b: number;
}

export function rgbToHsv(r: number, g: number, b: number): Hsv {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const d = max - Math.min(rn, gn, bn);
  const s = max === 0 ? 0 : d / max;
  if (d === 0) return { h: 0, s, v: max };
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h / 6, s, v: max };
}

export function hsvToRgb(h: number, s: number, v: number): RgbChannels {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  const sectors: readonly (readonly [number, number, number])[] = [
    [v, t, p],
    [q, v, p],
    [p, v, t],
    [p, q, v],
    [t, p, v],
    [v, p, q]
  ];
  const [r, g, b] = sectors[((i % 6) + 6) % 6]!;
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
}
