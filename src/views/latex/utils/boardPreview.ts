import {
  type Arrow,
  BOARD_THEMES,
  type SquareHighlight,
  squareToIndices
} from '@chessviewer-org/chess-viewer';

import { usableFen } from '@/modules/latex/project/fenCheck';
import {
  type BoardPreviewPosition,
  type PositionWarnings,
  type StudioPosition
} from '@/modules/latex/project/projectModel';

import { generatePositionPreview as generateDiagram } from './fairyPreview';
import type { PreviewGlyphs } from './previewPieces';

const ARROW_TOKEN = /^([a-h][1-8])[-–>]?([a-h][1-8])$/;
const SQUARE_SEPARATOR = /[\s,;]+/;

/** Keep metadata out of the memoized board's props and image generation. */
export function boardPreviewPosition({
  fen,
  flipped,
  squares,
  rings,
  arrows,
  squareColor,
  ringColor,
  arrowColor
}: BoardPreviewPosition): BoardPreviewPosition {
  return {
    fen,
    flipped,
    squares,
    rings,
    arrows,
    squareColor,
    ringColor,
    arrowColor
  };
}

export function parseSquareList(text: string): {
  squares: string[];
  invalid: string[];
} {
  const squares: string[] = [];
  const invalid: string[] = [];
  for (const token of text.toLowerCase().split(SQUARE_SEPARATOR)) {
    if (!token) continue;
    if (squareToIndices(token) === null) invalid.push(token);
    else if (!squares.includes(token)) squares.push(token);
  }
  return { squares, invalid };
}

export function parseArrowList(text: string): {
  arrows: Array<{ from: string; to: string }>;
  invalid: string[];
} {
  const arrows: Array<{ from: string; to: string }> = [];
  const invalid: string[] = [];
  for (const token of text.toLowerCase().split(SQUARE_SEPARATOR)) {
    if (!token) continue;
    const match = ARROW_TOKEN.exec(token);
    const from = match?.[1];
    const to = match?.[2];
    if (!from || !to || from === to) invalid.push(token);
    else arrows.push({ from, to });
  }
  return { arrows, invalid };
}

export function positionWarnings(
  position: Pick<StudioPosition, 'squares' | 'rings' | 'arrows'>
): PositionWarnings {
  return {
    squares: parseSquareList(position.squares).invalid,
    rings: parseSquareList(position.rings).invalid,
    arrows: parseArrowList(position.arrows).invalid
  };
}

export function positionAnnotations(position: BoardPreviewPosition): {
  highlights: SquareHighlight[];
  arrows: Arrow[];
} {
  const fills = parseSquareList(position.squares).squares.map(
    (square): SquareHighlight => ({
      square,
      color: position.squareColor,
      style: 'fill'
    })
  );
  const rings = parseSquareList(position.rings).squares.map(
    (square): SquareHighlight => ({
      square,
      color: position.ringColor,
      style: 'ring'
    })
  );
  const arrows = parseArrowList(position.arrows).arrows.map(
    ({ from, to }): Arrow => ({ from, to, color: position.arrowColor })
  );
  return { highlights: [...fills, ...rings], arrows };
}

const THUMB_DARK = '#d9d9d9';
const PRINT_THEME = BOARD_THEMES['print']!;

export function previewDataUri(
  position: BoardPreviewPosition,
  options: {
    size: number;
    showAnnotations: boolean;
    thumbnail?: boolean;
  },
  glyphs: PreviewGlyphs
): string | null {
  const fen = usableFen(position.fen);
  if (fen === null) return null;
  const { thumbnail } = options;
  const svg = generateDiagram(
    {
      fen,
      size: options.size,
      flipped: position.flipped,
      lightSquare: PRINT_THEME.light,
      darkSquare: thumbnail ? THUMB_DARK : PRINT_THEME.dark,
      squarePattern: thumbnail ? 'solid' : 'hatched',
      annotations: options.showAnnotations
        ? positionAnnotations(position)
        : { highlights: [], arrows: [] }
    },
    glyphs
  );
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
