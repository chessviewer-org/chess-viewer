export interface PieceVector {
  viewBox: string;
  content: string;
}

const INHERITED_ATTRIBUTES =
  /\s(?:fill|fill-rule|clip-rule|shape-rendering)\s*=\s*"[^"]*"/g;

const PX_PER_UNIT: Record<string, number> = {
  mm: 96 / 25.4,
  cm: 96 / 2.54,
  pt: 96 / 72,
  in: 96
};

function dimToPx(value = ''): number {
  const match = /^([0-9.]+)\s*(mm|cm|pt|in)?/i.exec(value.trim());
  if (!match) return 0;
  const [, amount = '', unit = ''] = match;
  return parseFloat(amount) * (PX_PER_UNIT[unit.toLowerCase()] ?? 1);
}

export function buildPieceVector(svgText: string): PieceVector | null {
  const cleaned = svgText
    .replaceAll(/<\?xml[^>]*\?>/gi, '')
    .replaceAll(/<!DOCTYPE[^>]*>/gi, '');
  const openMatch = /<svg\b[^>]*>/i.exec(cleaned);
  if (!openMatch) return null;
  const openTag = openMatch[0];

  let viewBox: string | null = null;
  const vbMatch = /viewBox\s*=\s*"([^"]+)"/i.exec(openTag);
  if (vbMatch?.[1]) {
    viewBox = vbMatch[1].trim();
  } else {
    const widthPx = dimToPx(/\bwidth\s*=\s*"([^"]*)"/i.exec(openTag)?.[1]);
    const heightPx = dimToPx(/\bheight\s*=\s*"([^"]*)"/i.exec(openTag)?.[1]);
    if (widthPx > 0 && heightPx > 0) {
      viewBox = `0 0 ${Math.round(widthPx * 100) / 100} ${Math.round(heightPx * 100) / 100}`;
    }
  }
  if (!viewBox) return null;

  const closeIdx = cleaned.toLowerCase().lastIndexOf('</svg>');
  if (closeIdx < openMatch.index + openTag.length) return null;
  const content = cleaned
    .slice(openMatch.index + openTag.length, closeIdx)
    .trim();
  if (!content) return null;
  const inherited = openTag.match(INHERITED_ATTRIBUTES)?.join('');
  return {
    viewBox,
    content: inherited ? `<g${inherited}>${content}</g>` : content
  };
}

function namespaceSelectors(css: string, prefix: string): string {
  return css.replaceAll(/[^{}]+(?=\{)/g, (selector) =>
    selector.replaceAll(/\.(?=[A-Za-z_-])/g, `.${prefix}`)
  );
}

export function namespacePieceIds(vector: PieceVector, prefix: string): string {
  let content = vector.content;
  content = content.replaceAll(
    /(^|[^A-Za-z0-9_:-])id\s*=\s*"([^"]+)"/g,
    (_m, before: string, id: string) => `${before}id="${prefix}${id}"`
  );
  content = content.replaceAll(
    /url\(\s*['"]?#([^)\s'"]+)['"]?\s*\)/g,
    (_m, id: string) => `url(#${prefix}${id})`
  );
  content = content.replaceAll(
    /href\s*=\s*"#([^"]+)"/g,
    (_m, id: string) => `href="#${prefix}${id}"`
  );
  content = content.replaceAll(
    /(^|[^A-Za-z0-9_:-])class\s*=\s*"([^"]+)"/g,
    (_m, before: string, names: string) =>
      `${before}class="${names.replaceAll(/[^\s]+/g, (name) => prefix + name)}"`
  );
  return content.replaceAll(
    /(<style\b[^>]*>)([^<]*)/g,
    (_m, tag: string, css: string) => tag + namespaceSelectors(css, prefix)
  );
}

const rounded = (value: number) => Number(value.toFixed(6));

export function fitPiece(
  { viewBox }: PieceVector,
  x: number,
  y: number,
  size: number
): string {
  const [minX = 0, minY = 0, width = 0, height = 0] = viewBox
    .split(/[\s,]+/)
    .map(Number);
  const scale = Math.min(size / width, size / height);
  const left = x + (size - width * scale) / 2 - minX * scale;
  const top = y + (size - height * scale) / 2 - minY * scale;
  return `translate(${rounded(left)} ${rounded(top)}) scale(${rounded(scale)})`;
}
