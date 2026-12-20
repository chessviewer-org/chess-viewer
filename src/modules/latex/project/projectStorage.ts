import { isValidHexColor } from 'problemist';
import { MAX_POSITION_LENGTH } from 'problemist/fairy';
import {
  LATEX_BOARD_SIZES,
  LATEX_CAPTION_STYLES,
  LATEX_COLUMN_RANGE,
  LATEX_DOCUMENT_CLASSES,
  LATEX_FONT_SIZES,
  LATEX_MARGIN_RANGE_MM,
  LATEX_MAX_POSITIONS,
  LATEX_PACKAGES,
  LATEX_PAPER_SIZES,
  type LatexCaptionStyle
} from 'problemist/latex';

import { safeJSONParse } from '@/lib/utils/json';

import { createDefaultProject, newPositionId, newProjectId } from './positions';
import {
  DEFAULT_ARROW_COLOR,
  DEFAULT_RING_COLOR,
  DEFAULT_SETTINGS,
  DEFAULT_SQUARE_COLOR,
  LATEX_PROJECT_VERSION,
  LATEX_STORAGE_KEY,
  type LatexProject,
  LONG_TEXT_LIMIT,
  type StudioPosition,
  type StudioSettings,
  TEXT_LIMIT,
  TITLE_LIMIT
} from './projectModel';

const UNSAFE_TEXT = new RegExp(
  '[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F-\\u009F]' +
    '|[\\uD800-\\uDBFF](?![\\uDC00-\\uDFFF])|(?<![\\uD800-\\uDBFF])[\\uDC00-\\uDFFF]',
  'g'
);

function clampText(value: unknown, limit: number, fallback = ''): string {
  return typeof value === 'string'
    ? value.slice(0, limit).replaceAll(UNSAFE_TEXT, '')
    : fallback;
}

function oneOf<T extends string | number>(
  list: readonly T[],
  value: unknown,
  fallback: T
): T {
  return list.includes(value as T) ? (value as T) : fallback;
}

function clampInteger(
  value: unknown,
  range: { min: number; max: number },
  fallback: number
): number {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= range.min &&
    value <= range.max
    ? value
    : fallback;
}

function colorOr(value: unknown, fallback: string): string {
  return isValidHexColor(value) ? value : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizePosition(raw: unknown): StudioPosition | null {
  if (!isRecord(raw) || typeof raw['fen'] !== 'string') return null;
  const flag = (key: string) => raw[key] === true;
  const text = (key: string, limit = TEXT_LIMIT) => clampText(raw[key], limit);
  return {
    id: clampText(raw['id'], 40) || newPositionId(),
    fen: text('fen', MAX_POSITION_LENGTH),
    flipped: flag('flipped'),
    caption: text('caption'),
    author: text('author'),
    source: text('source'),
    award: text('award'),
    stipulation: text('stipulation'),
    remark: text('remark'),
    dedication: text('dedication'),
    after: text('after'),
    version: text('version'),
    condition: text('condition'),
    twins: text('twins'),
    solution: text('solution', LONG_TEXT_LIMIT),
    squares: text('squares'),
    rings: text('rings'),
    arrows: text('arrows'),
    squareColor: colorOr(raw['squareColor'], DEFAULT_SQUARE_COLOR),
    ringColor: colorOr(raw['ringColor'], DEFAULT_RING_COLOR),
    arrowColor: colorOr(raw['arrowColor'], DEFAULT_ARROW_COLOR),
    white: text('white'),
    black: text('black'),
    event: text('event'),
    date: text('date'),
    captionStyle: LATEX_CAPTION_STYLES.includes(
      raw['captionStyle'] as LatexCaptionStyle
    )
      ? (raw['captionStyle'] as LatexCaptionStyle)
      : null
  };
}

function sanitizeSettings(raw: unknown): StudioSettings {
  const source = isRecord(raw) ? raw : {};
  const flag = (key: string, fallback: boolean) =>
    typeof source[key] === 'boolean' ? source[key] : fallback;
  const defaults = DEFAULT_SETTINGS;
  return {
    latexPackage: oneOf(
      LATEX_PACKAGES,
      source['latexPackage'],
      defaults.latexPackage
    ),
    mode: oneOf(
      ['snippet', 'document', 'standalone'] as const,
      source['mode'],
      defaults.mode
    ),
    boardSize: oneOf(
      LATEX_BOARD_SIZES,
      source['boardSize'],
      defaults.boardSize
    ),
    showCoords: flag('showCoords', defaults.showCoords),
    showMover: flag('showMover', defaults.showMover),
    columns: clampInteger(
      source['columns'],
      LATEX_COLUMN_RANGE,
      defaults.columns
    ),
    documentClass: oneOf(
      LATEX_DOCUMENT_CLASSES,
      source['documentClass'],
      defaults.documentClass
    ),
    paper: oneOf(LATEX_PAPER_SIZES, source['paper'], defaults.paper),
    fontSize: oneOf(LATEX_FONT_SIZES, source['fontSize'], defaults.fontSize),
    marginMm: clampInteger(
      source['marginMm'],
      LATEX_MARGIN_RANGE_MM,
      defaults.marginMm
    ),
    title: clampText(source['title'], TITLE_LIMIT),
    documentAuthor: clampText(source['documentAuthor'], TITLE_LIMIT),
    numbering: flag('numbering', defaults.numbering),
    pieceCount: flag('pieceCount', defaults.pieceCount),
    solutions: flag('solutions', defaults.solutions),
    captionStyle: oneOf(
      LATEX_CAPTION_STYLES,
      source['captionStyle'],
      defaults.captionStyle
    )
  };
}

export function sanitizeProject(raw: unknown): LatexProject {
  if (!isRecord(raw)) return createDefaultProject();
  const entries = Array.isArray(raw['positions']) ? raw['positions'] : [];

  const seen = new Set<string>();
  const positions: StudioPosition[] = [];
  for (const entry of entries.slice(0, LATEX_MAX_POSITIONS)) {
    const position = sanitizePosition(entry);
    if (!position) continue;
    if (seen.has(position.id)) position.id = newPositionId();
    seen.add(position.id);
    positions.push(position);
  }

  const selectedId = positions.some((p) => p.id === raw['selectedId'])
    ? (raw['selectedId'] as string)
    : (positions[0]?.id ?? '');

  return {
    id: clampText(raw['id'], 60) || newProjectId(),
    version: LATEX_PROJECT_VERSION,
    positions,
    selectedId,
    settings: sanitizeSettings(raw['settings'])
  };
}

export function loadProject(): LatexProject {
  try {
    const stored = window.localStorage.getItem(LATEX_STORAGE_KEY);
    if (stored === null) return createDefaultProject();
    const raw = safeJSONParse<unknown>(stored, null);
    const sanitized = sanitizeProject(raw);
    if (isRecord(raw) && raw['id'] === sanitized.id) return sanitized;
    saveProject(sanitized);
    return sanitized;
  } catch {
    return createDefaultProject();
  }
}

function writeCache(value: string): boolean {
  try {
    window.localStorage.setItem(LATEX_STORAGE_KEY, value);
    return true;
  } catch {
    return false;
  }
}

export function saveProject(project: LatexProject): boolean {
  return (
    writeCache(JSON.stringify(project)) ||
    writeCache(
      JSON.stringify({ id: project.id, version: LATEX_PROJECT_VERSION })
    )
  );
}
