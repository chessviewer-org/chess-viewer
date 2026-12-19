import {
  boardToFEN as standardPlacement,
  escapeLatex,
  generateLatexDocument,
  indicesToSquare,
  type LatexDocumentConfig,
  type LatexPosition
} from '@chessviewer-org/chess-viewer';

import type { CellCode } from '@/lib/chess/boardCells';
import { baseCells, parseCellCode } from '@/lib/chess/boardCells';
import { parseNamedCell } from '@/lib/chess/fairyCells';
import type { CompositionSymbolType } from '@/lib/chess/fairyPieces';
import { isFairyFEN, parseFEN, positionContext } from '@/lib/chess/fenParser';
import { standInBoard } from '@/lib/pieces/standInGlyphs';
import {
  compositionPieces,
  compositionSummary
} from '@/lib/popeye/compositionCaption';
import { isCompositionSymbol } from '@/lib/popeye/compositionSymbols';

const DIAGRAM_TYPES = {
  K: 'K',
  Q: 'D',
  R: 'T',
  B: 'L',
  N: 'S',
  P: 'B'
} as const;
const DIAGRAM_TURNS = { 0: '', 90: 'R', 180: 'U', 270: 'L' } as const;

const MARKER_POINTS: Record<
  Exclude<CompositionSymbolType, 'C' | 'D'>,
  string
> = {
  X: '(12,8)(22.5,18.5)(33,8)(37,12)(26.5,22.5)(37,33)(33,37)(22.5,26.5)(12,37)(8,33)(18.5,22.5)(8,12)',
  S: '(11,11)(34,11)(34,34)(11,34)',
  T: '(22.5,37)(36.5,11)(8.5,11)',
  A: '(22.5,6.5)(26.5,15.5)(36.5,14.5)(30.5,22.5)(36.5,30.5)(26.5,29.5)(22.5,38.5)(18.5,29.5)(8.5,30.5)(14.5,22.5)(8.5,14.5)(18.5,15.5)'
};
const MARKER_HALVES: Record<CompositionSymbolType, string> = {
  C: '\\moveto(22.5,11)\\circlearc{22.5}{22.5}{11.5}{-90}{90}\\closepath\\fillpath',
  X: '\\polygon*(22.5,18.5)(33,8)(37,12)(26.5,22.5)(37,33)(33,37)(22.5,26.5)',
  S: '\\polygon*(22.5,11)(34,11)(34,34)(22.5,34)',
  T: '\\polygon*(22.5,37)(36.5,11)(22.5,11)',
  A: '\\polygon*(22.5,6.5)(26.5,15.5)(36.5,14.5)(30.5,22.5)(36.5,30.5)(26.5,29.5)(22.5,38.5)',
  D: '\\moveto(22.5,6.5)\\circlearc{22.5}{22.5}{16}{-90}{90}\\closepath\\fillpath'
};

/** Use drawn geometry: diagram.sty's X and S denote different fairy walks. */
function diagramMarker(
  code: CellCode & { type: CompositionSymbolType }
): string {
  const { type } = code;
  const circular = type === 'C' || type === 'D';
  const diameter = type === 'C' ? 23 : 32;
  const fill = circular
    ? `\\put(22.5,22.5){\\circle*{${diameter}}}`
    : `\\polygon*${MARKER_POINTS[type]}`;
  const outline = circular
    ? `\\put(22.5,22.5){\\circle{${diameter}}}`
    : `\\polygon${MARKER_POINTS[type]}`;
  const innerRing =
    type === 'D'
      ? '\\color{white}\\linethickness{.14em}\\put(22.5,22.5){\\circle{22}}\\color{black}\\linethickness{.06em}\\put(22.5,22.5){\\circle{22}}'
      : '';
  const picture = `\\begingroup\\setlength{\\unitlength}{.04em}\\begin{picture}(45,45)\\color{${code.color === 'b' ? 'black' : 'white'}}${fill}${code.color === 'n' ? `\\color{black}${MARKER_HALVES[code.type]}` : ''}\\color{black}\\linethickness{.06em}${outline}${innerRing}\\end{picture}\\endgroup`;
  return code.rotation
    ? `\\rotatebox[origin=c]{-${code.rotation}}{${picture}}`
    : picture;
}

/** diagram.sty's documented \pieces syntax supports neutral and rotated glyphs.
 * https://ctan.org/pkg/chess-problem-diagrams
 */
export function fairyDiagramPieces(fen: string): string {
  const entries: string[] = [];
  const fields: string[] = [];
  const counts = { w: 0, b: 0, n: 0 };
  standInBoard(parseFEN(fen)).forEach((rank, row) =>
    rank.forEach((cell, col) => {
      if (!cell) return;
      const code = parseCellCode(cell) ?? {
        color: cell === cell.toUpperCase() ? 'w' : 'b',
        type: cell.toUpperCase() as keyof typeof DIAGRAM_TYPES,
        rotation: 0
      };
      const named = parseNamedCell(cell);
      if (!isCompositionSymbol(code.type) || named) counts[code.color]++;
      if (isCompositionSymbol(code.type)) {
        fields.push(
          `{${diagramMarker({ ...code, type: code.type })}}${indicesToSquare(row, col)}`
        );
        return;
      }
      if (named && !named.definition.glyph) {
        fields.push(
          `{${named.color}${named.walk}}${indicesToSquare(row, col)}`
        );
        return;
      }
      const color = code.color === 'b' ? 's' : code.color;
      entries.push(
        `${color}${DIAGRAM_TYPES[code.type]}${DIAGRAM_TURNS[code.rotation]}${indicesToSquare(row, col)}`
      );
    })
  );
  const commands = [];
  // diagram.sty expects a piece token whenever \pieces is present.
  if (entries.length > 0)
    commands.push(
      `\\pieces[${counts.w}+${counts.b}+${counts.n}]{${entries.join(', ')}}`
    );
  if (fields.length > 0) commands.push(`\\fieldtext{${fields.join(', ')}}`);
  return commands.join('\n');
}

function fairyRemark(position: LatexPosition): string[] {
  const summary = compositionSummary(position.fen);
  return [
    position.remark ?? '',
    ...(summary?.credits ?? []),
    ...(position.condition ? [] : (summary?.conditions ?? [])),
    ...(position.twins ? [] : (summary?.twins ?? [])),
    ...(summary?.remarks ?? []),
    ...compositionPieces(position.fen).map(
      ({ label, squares }) => `${label}: ${squares.join('; ')}`
    )
  ].filter(Boolean);
}

function safeTextBreaks(source: string): string {
  return source.replaceAll(
    /\\\\(?=[ \t]+\[)/g,
    (lineBreak) => lineBreak + '{}'
  );
}

export function generatePositionLatex(config: LatexDocumentConfig): string {
  if (!config.positions.some((position) => isFairyFEN(position.fen)))
    return safeTextBreaks(generateLatexDocument(config));
  if (config.latexPackage !== 'diagram')
    throw new Error('Fairy positions require the diagram LaTeX package.');
  const positions = config.positions.map((position) => ({
    ...position,
    fen: [
      standardPlacement(baseCells(parseFEN(position.fen))),
      positionContext(position.fen).fenMetadata
    ].join(' ')
  }));
  let template = generateLatexDocument({ ...config, positions });
  const hasMarkers = config.positions.some((position) =>
    parseFEN(position.fen).some((rank) =>
      rank.some((cell) => {
        const code = parseCellCode(cell);
        return code && isCompositionSymbol(code.type);
      })
    )
  );
  if (hasMarkers) {
    const setup = ['pict2e', 'color', 'graphicx']
      .filter((name) => !template.includes(`\\usepackage{${name}}`))
      .map((name) => `\\usepackage{${name}}`)
      .join('\n');
    template = template.replace(
      /(\\usepackage(?:\[[^\]]*\])?\{diagram\})/,
      `$1\n${setup}`
    );
  }
  let index = 0;
  return safeTextBreaks(
    template.replaceAll(/\\fen\[[^\]]*\]\{[^}]*\}/g, (command) => {
      const original = config.positions[index++];
      return original && isFairyFEN(original.fen)
        ? [
            fairyDiagramPieces(original.fen),
            ...(fairyRemark(original).length > 0
              ? [`\\remark{${escapeLatex(fairyRemark(original).join('; '))}}`]
              : [])
          ].join('\n')
        : command;
    })
  );
}
