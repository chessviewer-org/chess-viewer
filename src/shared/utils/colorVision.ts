import { readPreference } from './preferenceStorage';

export type ColorVisionPreference =
  | 'none'
  | 'deuteranopia'
  | 'protanopia'
  | 'tritanopia';

const DEFAULT_COLOR_VISION: ColorVisionPreference = 'none';

export const COLOR_VISION_STORAGE_KEY = 'cv_color_vision';
export const COLOR_VISION_CHANGE_EVENT = 'cv-color-vision-change';

export function isColorVisionPreference(
  value: unknown
): value is ColorVisionPreference {
  return (
    value === 'none' ||
    value === 'deuteranopia' ||
    value === 'protanopia' ||
    value === 'tritanopia'
  );
}

export function readColorVisionPreference(): ColorVisionPreference {
  return readPreference(
    COLOR_VISION_STORAGE_KEY,
    isColorVisionPreference,
    DEFAULT_COLOR_VISION
  );
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFS_ID = 'cv-cvd-defs';

const CVD_MATRICES: Record<Exclude<ColorVisionPreference, 'none'>, string> = {
  deuteranopia: [
    '0.29901 0.58699 0.11400 0',
    '0.29901 0.58699 0.11400 0',
    '0.00000 0.19333 0.80667 0',
    '0 0 0 1 0'
  ].join(' '),

  protanopia: [
    '0.10889 0.89111 0.00000 0',
    '0.10889 0.89111 0.00000 0',
    '0.00000 0.25238 0.74762 0',
    '0 0 0 1 0'
  ].join(' '),

  tritanopia: [
    '0.96720 0.03280 0.00000 0',
    '0.02138 0.97862 0.00000 0',
    '0.02138 0.52552 0.45310 0',
    '0 0 0 1 0'
  ].join(' ')
};

function ensureSvgDefs(): SVGDefsElement {
  const defsEl = document.querySelector<SVGDefsElement>(`#${DEFS_ID}`);
  if (defsEl) return defsEl;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText =
    'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';

  const defs = document.createElementNS(SVG_NS, 'defs');
  defs.id = DEFS_ID;
  svg.appendChild(defs);
  document.body.prepend(svg);
  return defs;
}

function ensureCvdFilter(
  defs: SVGDefsElement,
  type: Exclude<ColorVisionPreference, 'none'>
): void {
  const filterId = `cv-cvd-${type}`;
  if (document.getElementById(filterId)) return;

  const filter = document.createElementNS(SVG_NS, 'filter');
  filter.id = filterId;

  const matrix = document.createElementNS(SVG_NS, 'feColorMatrix');
  matrix.setAttribute('type', 'matrix');
  matrix.setAttribute('values', CVD_MATRICES[type]);
  filter.appendChild(matrix);
  defs.appendChild(filter);
}

export function applyColorVision(preference: ColorVisionPreference): void {
  const root = document.documentElement;

  if (preference === 'none') {
    root.style.removeProperty('filter');
    return;
  }

  const defs = ensureSvgDefs();
  ensureCvdFilter(defs, preference);
  root.style.filter = `url(#cv-cvd-${preference})`;
}
