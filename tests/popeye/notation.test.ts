import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { positionPieceCounts } from 'problemist/fairy';
import { FAIRY_ATTRIBUTES, FAIRY_WALKS } from 'problemist/fairy';
import { namedCell, parseNamedCell } from 'problemist/fairy';
import {
  normalizePositionFEN,
  parseFEN,
  positionContext,
  serializePosition,
  validateFEN
} from 'problemist/fairy';
import { compositionCaption } from 'problemist/popeye';
import {
  parsePopeye,
  popeyeStipulation,
  serializePopeye
} from 'problemist/popeye';

import { getPieceKey } from '@/lib/pieces/pieceArtwork';
import { piecePath } from '@/lib/pieces/pieceLoader';
import { compositionCaptionLayout } from '@/lib/popeye/compositionCaption';
import { generatePositionLatex } from '@/modules/latex/fairyLatex';
import {
  createPosition,
  parseBulkInput
} from '@/modules/latex/project/positions';
import { sanitizeProject } from '@/modules/latex/project/projectStorage';
import { generatePositionPreview } from '@/views/latex/utils/fairyPreview';

import { diagramPieces } from '@tests/support/diagramPieces';
import { pieceSetGlyphs } from '@tests/support/previewGlyphs';

describe('Popeye notation', () => {
  const SOURCE = `BeginProblem
Author A. Composer
Stipulation h#2
Condition Circe
Pieces White Ke1 Ge4
Pieces Black Ke8 Ne5
Pieces Neutral PAa4
EndProblem`;

  describe('Popeye composition notation', () => {
    test('the last stipulation takes effect across plain and structured commands', () => {
      for (const [declarations, expected] of [
        [
          'Stipulation #2\nStipulation h#3',
          { keyword: 'stipulation', value: 'h#3' }
        ],
        [
          'Stipulation #2\nSStipulation h#3',
          { keyword: 'sstipulation', value: 'h#3' }
        ],
        [
          'SStipulation h#3\nStipulation #2',
          { keyword: 'stipulation', value: '#2' }
        ]
      ] as const) {
        const source = `BeginProblem\n${declarations}\nCondition Circe\nPieces White Ka1\nEndProblem`;
        const document = parsePopeye(source);
        assert.deepEqual(popeyeStipulation(document.commands), expected);
        assert.deepEqual(
          popeyeStipulation(
            parsePopeye(serializePopeye(document.board, document)).commands
          ),
          expected
        );
      }
      assert.equal(popeyeStipulation([]), undefined);
    });

    test('uses Popeye N for nightrider and S for orthodox knight', () => {
      const board = parseFEN(SOURCE);
      assert.equal(board[4]?.[4], 'w@G');
      assert.equal(board[3]?.[4], 'b@N');
      assert.equal(board[4]?.[0], 'n@PA');
      const knight = parseFEN('BeginProblem Pieces White Sc3 EndProblem');
      assert.equal(knight[5]?.[2], 'N');
      assert.ok(validateFEN(SOURCE));
      assert.deepEqual(parseFEN(normalizePositionFEN(SOURCE)), board);
      assert.match(normalizePositionFEN(SOURCE), /condition Circe/);
    });
    test('every catalogue walk and attribute retains identity across saving', () => {
      for (const color of ['w', 'b', 'n'] as const) {
        for (const walk of FAIRY_WALKS) {
          const cell = namedCell(color, walk.code);
          const board = Array.from({ length: 8 }, () =>
            Array<string>(8).fill('')
          );
          board[3]![3] = cell;
          const source = serializePopeye(board);
          assert.equal(parseFEN(source)[3]?.[3], cell, `${color} ${walk.code}`);
          assert.ok(getPieceKey(cell), walk.code);
          assert.ok(piecePath('cburnett', cell), walk.code);
        }
        for (const attribute of FAIRY_ATTRIBUTES) {
          const cell = namedCell(color, 'G', [attribute]);
          const source = `BeginProblem\nPieces ${{ w: 'White', b: 'Black', n: 'Neutral' }[color]} ${attribute} Ge4\nEndProblem`;
          assert.equal(parseFEN(source)[4]?.[4], cell);
          assert.equal(parseNamedCell(cell)?.attributes[0], attribute);
        }
      }
    });
    test('reads official Forsyth examples, optional rank separators and neutral prefixes', () => {
      assert.ok(validateFEN('BeginProblem\nForsyth 48/5gPp/5K1k\nEndProblem'));
      const mach = parseFEN(
        'BeginProblem\nForsyth 1.PA6/8/1Q2.ma3/8/k1.pa.pa4/8/1P1K\nEndProblem'
      );
      assert.equal(mach[0]?.[1], 'w@PA');
      assert.equal(mach[2]?.[4], 'b@MA');
      assert.equal(mach[6]?.[3], 'K');
      const neutral = parseFEN('BeginProblem\nForsyth =.li63\nEndProblem');
      assert.equal(neutral[0]?.[0], 'n@LI');
    });
    test('Popeye option values are not split into standalone commands', () => {
      const source =
        'BeginProblem\nStipulation #1\nOption HalfDuplex NoCastling h1a1h8a8\nPieces White Kf7 Qg6\nPieces Black Kh8\nEndProblem';
      const document = parsePopeye(source);
      assert.deepEqual(
        document.commands.find((command) => command.keyword === 'option'),
        { keyword: 'option', value: 'HalfDuplex NoCastling h1a1h8a8' }
      );
      assert.match(
        serializePopeye(document.board, document),
        /option HalfDuplex NoCastling h1a1h8a8/
      );
      assert.equal(
        document.commands.some((command) => command.keyword === 'halfduplex'),
        false
      );
    });
    test('the initial board is written before twin and zero-position changes', () => {
      for (const command of ['Twin Move g6 g5', 'ZeroPosition Move g6 g5']) {
        const source = `BeginProblem\nStipulation #1\nPieces White Kf7 Qg6\nPieces Black Kh8\n${command}\nEndProblem`;
        const doc = parsePopeye(source);
        const output = serializePopeye(doc.board, doc);
        assert.ok(
          output.indexOf('Pieces Black Kh8') <
            output.indexOf(command.toLowerCase().split(' ')[0]!)
        );
        assert.deepEqual(parsePopeye(output).board, doc.board);
      }
    });
    test('mixing visual symbols and real walks preserves both and FEN fields', () => {
      const board = parseFEN(SOURCE);
      board[2]![2] = 'nB90';
      const context = {
        ...positionContext(SOURCE),
        fenMetadata: 'b - - 12 34'
      };
      const source = serializePosition(board, context);
      assert.deepEqual(parseFEN(source), board);
      assert.equal(positionContext(source).fenMetadata, 'b - - 12 34');
      assert.match(source, /ChessViewerSymbols c6=nB90/);
      assert.equal(
        positionContext(source).commands?.find(
          (c) => c.keyword === 'stipulation'
        )?.value,
        'h#2'
      );
    });

    test('round trips geometric diagram marks without inventing Popeye piece walks', () => {
      const board = parseFEN(SOURCE);
      board[0]![0] = 'wC';
      board[0]![1] = 'bX90';
      board[0]![2] = 'nS180';
      board[0]![3] = 'nT270';
      board[0]![5] = 'wA90';
      board[0]![6] = 'nD';
      const source = serializePosition(board, positionContext(SOURCE));
      assert.equal(validateFEN(source), true);
      assert.deepEqual(parseFEN(source), board);
      assert.match(
        source,
        /Remark ChessViewerSymbols a8=wC b8=bX90 c8=nS180 d8=nT270 f8=wA90 g8=nD/
      );
      assert.deepEqual(parsePopeye(source).board, parsePopeye(SOURCE).board);
      assert.equal(
        positionContext(source).commands?.some((command) =>
          /imitator/i.test(command.value)
        ),
        false
      );
      assert.equal(
        validateFEN(
          'BeginProblem\nPieces White Ka1\nRemark ChessViewerSymbols a1=wC\nEndProblem'
        ),
        false
      );
      assert.equal(
        validateFEN(
          'BeginProblem\nRemark ChessViewerSymbols a1=wZ\nEndProblem'
        ),
        false
      );
    });

    test('diagram-only asterisk and dame cannot replace a Popeye piece', () => {
      for (const marker of ['wA', 'nD']) {
        const source = `BeginProblem\nPieces White Ka1\nRemark ChessViewerSymbols a1=${marker}\nEndProblem`;
        assert.equal(validateFEN(source), false, marker);
        assert.throws(
          () => parseFEN(source),
          /diagram marker cannot replace a piece/,
          marker
        );
      }
    });

    test('an Orphan uses a circle glyph while retaining its real walk and piece count', () => {
      const source = 'BeginProblem\nPieces White Oa1\nEndProblem';
      const board = parseFEN(source);
      assert.equal(board[7]?.[0], 'w@O');
      assert.equal(getPieceKey('w@O'), 'wC');
      assert.deepEqual(positionPieceCounts(board), {
        white: 1,
        black: 0,
        neutral: 0
      });
      assert.match(serializePopeye(board), /Pieces White Oa1/);
      assert.doesNotMatch(serializePopeye(board), /ChessViewerSymbols/);
    });
    test('rejects malformed and overlapping input instead of silently losing it', () => {
      for (const source of [
        'BeginProblem\nBeginProblem\nEndProblem',
        'BeginProblem\nEndProblem\nPieces White Ka1\nEndProblem',
        'BeginProblem\nPieces White Ge9\nEndProblem',
        'BeginProblem\nPieces White Unknowna1\nEndProblem',
        'BeginProblem\nPieces White Ga1 Black Na1\nEndProblem',
        'BeginProblem\nForsyth 65\nEndProblem',
        'BeginProblem\nPieces White G\nEndProblem'
      ])
        assert.equal(validateFEN(source), false, source);
    });
    test('keeps metadata and twins as text and outputs a composition legend', () => {
      const source = SOURCE.replace(
        'EndProblem',
        'Twin b) move e4 e3\nEndProblem'
      );
      assert.equal(parsePopeye(source).commands.at(-1)?.value, 'b) move e4 e3');
      const lines = compositionCaption(source);
      assert.ok(lines.some((line) => line.includes('Grasshopper (G): e4')));
      assert.ok(lines.some((line) => line.includes('Circe')));
      assert.ok(lines.some((line) => line.includes('Twin: b) move')));
      assert.ok(lines.includes('h#2 (2+2+1)'));
      const layout = compositionCaptionLayout(source, 800);
      assert.ok(layout.height > 0);
      assert.ok(layout.lines.every((line) => line.length <= 54));
    });
    test('parses a maximum-length remark in linear time', () => {
      const head = 'BeginProblem\nRemark ';
      const tail = '\nPieces White Ke1 Black Ke8\nEndProblem';
      const source = `${head}${'x'.repeat(32_000)}${tail}`;
      const started = performance.now();
      const { board } = parsePopeye(source);
      assert.deepEqual([board[0]?.[4], board[7]?.[4]], ['k', 'K']);
      assert.ok(performance.now() - started < 1000);
    });

    test('LaTeX remark adds only what the diagram fields do not already print', () => {
      const output = generatePositionLatex({
        positions: [{ fen: SOURCE, condition: 'Circe', stipulation: 'h#2' }],
        latexPackage: 'diagram'
      });
      assert.equal((output.match(/Circe/g) ?? []).length, 1);
      assert.match(output, /\\condition\{Circe\}/);
      assert.doesNotMatch(output, /\\remark\{[^}]*h\\#2/);
      assert.match(output, /\\remark\{[^}]*Grasshopper \(G\): e4/);
    });
    test('LaTeX draws a walk without a glyph as a free turned piece named in the remark', () => {
      const source = SOURCE.replace('Ge4', 'Ge4 NAf4');
      const pieces = diagramPieces(source);
      assert.match(pieces, /wDUe4/);
      assert.match(pieces, /sSUe5/);
      assert.match(pieces, /w[KDTLSB][RUL]f4/);
      assert.doesNotMatch(pieces, /fieldtext/);
      const output = generatePositionLatex({
        positions: [{ fen: source }],
        latexPackage: 'diagram'
      });
      assert.match(output, /\\pieces/);
      assert.match(output, /Circe/);
      assert.match(output, /Grasshopper/);
      assert.match(output, /Nao \(NA\): f4/);
      assert.doesNotMatch(output, /\\fen\[/);
      const svg = generatePositionPreview(
        { fen: source },
        pieceSetGlyphs('cburnett')
      );
      assert.doesNotMatch(svg, />NA<\/text>/);
      assert.equal(
        svg.match(/rotate\((?:90|180|270) 22\.5 22\.5\)/g)?.length,
        4
      );
    });
    test('studio preserves full compositions through multiline import and persistence', () => {
      const source = SOURCE.replace(
        'EndProblem',
        `Remark ${'Long text '.repeat(90)}\nEndProblem`
      );
      const positions = parseBulkInput(`${source}\n${SOURCE}`);
      assert.equal(positions.length, 2);
      assert.equal(positions[0]?.author, 'A. Composer');
      assert.equal(positions[0]?.stipulation, 'h#2');
      assert.equal(positions[0]?.remark, '');
      assert.match(positions[0].fen, /remark (Long text ){89}Long text/i);
      assert.doesNotMatch(positions[0].fen, /author|stipulation/i);
      assert.match(positions[0].fen, /condition Circe/i);
      assert.equal(positions[1]?.author, 'A. Composer');
      const position = createPosition(source);
      assert.equal(
        sanitizeProject({ positions: [position], selectedId: position.id })
          .positions[0]?.fen,
        source
      );
    });
  });
});
