import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  createEmptyBoard,
  MAX_FEN_LENGTH,
  STARTING_FEN
} from '@chessviewer-org/chess-viewer';

import {
  boardsEqual,
  moveBoardCell,
  positionContextsEqual,
  setBoardCell
} from '@/components/interactions/Board/boardUpdates';
import {
  type PieceSelection,
  resolveBoardClick
} from '@/components/interactions/Board/clickSelection';
import { paletteShortcut } from '@/components/interactions/PiecePalette/paletteShortcuts';
import { generatePositionPreview } from '@/pages/LatexPage/utils/fairyPreview';
import {
  FAIRY_COLORS,
  FAIRY_PIECE_TYPES,
  FAIRY_ROTATIONS,
  fairyCode
} from '@/shared/constants';
import { type ChessBoard, type PieceSymbol } from '@/shared/types';
import {
  baseCells,
  boardToFEN,
  cellName,
  cellToFenPiece,
  isFairyCell,
  parseCellCode,
  positionPieceCounts,
  symbolCell
} from '@/shared/utils/boardCells';
import { namedCell, parseNamedCell } from '@/shared/utils/fairyCells';
import {
  fairyDiagramPieces,
  generatePositionLatex
} from '@/shared/utils/fairyLatex';
import {
  isFairyFEN,
  MAX_FFEN_LENGTH,
  MAX_POSITION_LENGTH,
  normalizePositionFEN,
  parseFEN,
  positionContext,
  serializePosition,
  validateFEN,
  validateFENDetailed
} from '@/shared/utils/fenParser';
import { getPieceKey, piecePath } from '@/shared/utils/pieceUtils';

import { pieceSetGlyphs } from './support/previewGlyphs';

describe('board cells', () => {
  const EMPTY: PieceSymbol[][] = Array.from({ length: 8 }, () =>
    Array<PieceSymbol>(8).fill('')
  );

  function boardWith(entries: Record<string, string>): ChessBoard {
    const board = EMPTY.map((row) => [...row]) as ChessBoard;
    for (const [square, cell] of Object.entries(entries)) {
      const col = square.charCodeAt(0) - 97;
      const row = 8 - Number(square[1]);
      const target = board[row];
      if (target) target[col] = cell;
    }
    return board;
  }

  describe('parseCellCode', () => {
    test('recognises base, rotated and neutral codes', () => {
      assert.deepEqual(parseCellCode('wK'), {
        color: 'w',
        type: 'K',
        rotation: 0
      });
      assert.deepEqual(parseCellCode('bP270'), {
        color: 'b',
        type: 'P',
        rotation: 270
      });
      assert.deepEqual(parseCellCode('nQ90'), {
        color: 'n',
        type: 'Q',
        rotation: 90
      });
    });

    test('rejects FEN letters, empty cells and malformed codes', () => {
      for (const cell of ['K', 'p', '', 'wZ', 'wK45', 'xK90', 'K90']) {
        assert.equal(parseCellCode(cell), null, `${cell} should not parse`);
      }
    });
  });

  describe('isFairyCell', () => {
    test('treats neutral and rotated cells as fairy', () => {
      assert.equal(isFairyCell('nK'), true);
      assert.equal(isFairyCell('wK90'), true);
      assert.equal(isFairyCell('bR180'), true);
    });

    test('keeps standard pieces and empty cells out of the fairy set', () => {
      for (const cell of ['wK', 'bP', 'K', 'k', '']) {
        assert.equal(isFairyCell(cell), false, `${cell} should not be fairy`);
      }
    });

    test('recognises unrotated FFEN diagram symbols without treating them as men', () => {
      for (const code of ['wC', 'bX', 'nS', 'wT270']) {
        assert.equal(isFairyCell(code), true);
        assert.equal(cellToFenPiece(code), '');
        assert.equal(getPieceKey(code), code);
      }
      const board = boardWith({
        a8: 'wC',
        b8: 'bX',
        c8: 'nS',
        d8: 'wT270',
        e8: 'K',
        f8: 'p'
      });
      assert.deepEqual(positionPieceCounts(board), {
        white: 1,
        black: 1,
        neutral: 0
      });
      assert.equal(boardToFEN(baseCells(board)), '4Kp2/8/8/8/8/8/8/8');
      assert.equal(cellName('nT90'), 'neutral triangle (90°)');
    });
  });

  describe('cellToFenPiece', () => {
    test('maps fairy colours to FEN letters and keeps the piece type', () => {
      assert.equal(cellToFenPiece('wK'), 'K');
      assert.equal(cellToFenPiece('bN90'), 'n');
      assert.equal(cellToFenPiece('nR180'), 'R');
      assert.equal(cellToFenPiece('wP270'), 'P');
    });

    test('passes FEN letters and empty cells through unchanged', () => {
      assert.equal(cellToFenPiece('Q'), 'Q');
      assert.equal(cellToFenPiece('p'), 'p');
      assert.equal(cellToFenPiece(''), '');
    });
  });

  describe('baseCells', () => {
    test('strips fairy decoration from every cell', () => {
      const cells = baseCells(boardWith({ a8: 'nK', h1: 'wB90', e4: 'p' }));
      assert.equal(cells[0]?.[0], 'K');
      assert.equal(cells[7]?.[7], 'B');
      assert.equal(cells[4]?.[4], 'p');
    });
  });

  describe('boardToFEN', () => {
    test('serialises decorated boards as Fairy FEN placements', () => {
      const board = boardWith({ a8: 'nQ', h1: 'wR270' });
      assert.equal(boardToFEN(board), '-Q7/8/8/8/8/8/8/7*3R');
    });

    test('an empty decorated board is the standard empty placement', () => {
      const empty = Array.from({ length: 8 }, () => Array<string>(8).fill(''));
      assert.equal(boardToFEN(empty as ChessBoard), '8/8/8/8/8/8/8/8');
    });
  });

  describe('cellName', () => {
    test('names colour, piece and rotation for fairy cells', () => {
      assert.equal(cellName('wK'), 'white king');
      assert.equal(cellName('nQ90'), 'neutral queen (90°)');
      assert.equal(cellName('bP270'), 'black pawn (270°)');
    });

    test('names standard FEN cells through the library helper', () => {
      assert.equal(cellName('K'), 'white king');
      assert.equal(cellName('p'), 'black pawn');
      assert.equal(cellName(''), '');
    });
  });

  describe('getPieceKey', () => {
    test('returns fairy codes untouched as image keys', () => {
      assert.equal(getPieceKey('nQ'), 'nQ');
      assert.equal(getPieceKey('wK180'), 'wK180');
      assert.equal(getPieceKey('wK'), 'wK');
      assert.equal(getPieceKey('bP'), 'bP');
    });

    test('builds standard image keys from FEN letters', () => {
      assert.equal(getPieceKey('K'), 'wK');
      assert.equal(getPieceKey('q'), 'bQ');
      assert.equal(getPieceKey(''), null);
    });
  });

  describe('piecePath', () => {
    test('routes fairy keys to the fairypiece directory', () => {
      assert.equal(piecePath('cburnett', 'nQ'), '/fairypiece/cburnett/nQ.svg');
      assert.equal(
        piecePath('cburnett', 'wK90'),
        '/fairypiece/cburnett/wK90.svg'
      );
    });

    test('keeps the twelve base pieces in their own set directory', () => {
      for (const key of ['wK', 'wP', 'bQ', 'bN', 'K', 'k']) {
        assert.equal(
          piecePath('cburnett', key),
          `/piece/cburnett/${key}.svg`,
          `${key} should stay in the set directory`
        );
      }
    });
  });

  describe('fairy piece glyphs', () => {
    test('rotated and neutral pieces use generated files, markers draw inline', () => {
      const glyphs = FAIRY_COLORS.flatMap((color) =>
        FAIRY_PIECE_TYPES.flatMap((type) =>
          FAIRY_ROTATIONS.map((rotation) => fairyCode(color, type, rotation))
        )
      ).filter((key) => !/^[wb][KQRBNP]$/.test(key));
      assert.equal(glyphs.length, 132);
      for (const key of glyphs) {
        if (/^[wbn][CXSTAD]/.test(key)) {
          assert.match(piecePath('cburnett', key), /^data:image\/svg\+xml/);
          assert.equal(piecePath('cburnett', key), piecePath('merida', key));
        } else
          assert.equal(
            piecePath('cburnett', key),
            `/fairypiece/cburnett/${key}.svg`
          );
      }
    });
  });
});

describe('board click selection', () => {
  test('an occupied square selects its source without changing the position', () => {
    const board = parseFEN(STARTING_FEN);
    const snapshot = structuredClone(board);
    assert.deepEqual(resolveBoardClick(board, null, 6, 4), {
      selection: { source: 'board', square: [6, 4] }
    });
    assert.deepEqual(board, snapshot);
    assert.deepEqual(resolveBoardClick(board, null, 4, 4), { selection: null });
  });

  test('clicking the selected board piece again cancels without a move', () => {
    const board = parseFEN(STARTING_FEN);
    const { selection } = resolveBoardClick(board, null, 6, 4);
    assert.deepEqual(resolveBoardClick(board, selection, 6, 4), {
      selection: null
    });
  });

  test('the destination moves the original piece once and clears selection', () => {
    const board = parseFEN(STARTING_FEN);
    const { selection } = resolveBoardClick(board, null, 6, 4);
    assert.deepEqual(resolveBoardClick(board, selection, 4, 4), {
      selection: null,
      drop: { piece: 'P', from: [6, 4] }
    });
    const moved = moveBoardCell(board, 6, 4, 4, 4);
    assert.equal(moved[6]?.[4], '');
    assert.equal(moved[4]?.[4], 'P');
    assert.equal(moved.filter((rank, row) => rank !== board[row]).length, 2);
    assert.deepEqual(resolveBoardClick(moved, null, 5, 4), { selection: null });
  });

  test('the editor can replace either colour without applying chess move legality', () => {
    const board = parseFEN(STARTING_FEN);
    const selection: PieceSelection = { source: 'board', square: [7, 1] };
    for (const [row, col] of [
      [1, 4],
      [7, 4]
    ] as const) {
      assert.deepEqual(resolveBoardClick(board, selection, row, col), {
        selection: null,
        drop: { piece: 'N', from: [7, 1] }
      });
    }
  });

  test('palette mode replaces an occupied square instead of selecting or moving it', () => {
    const board = parseFEN(STARTING_FEN);
    const selection: PieceSelection = { source: 'palette', piece: 'Q' };
    const result = resolveBoardClick(board, selection, 1, 4);
    assert.equal(result.selection, selection);
    assert.deepEqual(result.drop, { piece: 'Q', from: null });
    assert.deepEqual(resolveBoardClick(board, result.selection, 4, 4), {
      selection,
      drop: { piece: 'Q', from: null }
    });
    assert.equal(board[1]?.[4], 'p');
    assert.equal(board[7]?.[3], 'Q');
  });

  test('placing the same palette piece is a no-op that retains placement mode', () => {
    const board = parseFEN(STARTING_FEN);
    const selection: PieceSelection = { source: 'palette', piece: 'P' };
    const result = resolveBoardClick(board, selection, 6, 4);
    assert.equal(result.selection, selection);
    assert.equal(result.drop, undefined);
  });

  test('rotated, neutral and named fairy pieces keep their full identity', () => {
    for (const piece of ['nB180', 'wN270', namedCell('n', 'G', ['Royal'])]) {
      const board = setBoardCell(createEmptyBoard(), 3, 2, piece);
      const { selection } = resolveBoardClick(board, null, 3, 2);
      assert.deepEqual(resolveBoardClick(board, selection, 5, 7), {
        selection: null,
        drop: { piece, from: [3, 2] }
      });
    }
  });

  test('an invalid target does not discard an active selection', () => {
    const board = parseFEN(STARTING_FEN);
    const selection: PieceSelection = { source: 'board', square: [6, 4] };
    for (const row of [-1, 8, NaN, 0.5]) {
      const result = resolveBoardClick(board, selection, row, 4);
      assert.equal(result.selection, selection);
      assert.equal(result.drop, undefined);
    }
  });

  test('a removed source cannot create a ghost copy on the next click', () => {
    const board = createEmptyBoard();
    assert.deepEqual(
      resolveBoardClick(board, { source: 'board', square: [6, 4] }, 4, 4),
      { selection: null }
    );
  });
});

describe('board updates', () => {
  test('placing and removing a piece preserve the source and seven unaffected ranks', () => {
    const board = parseFEN(STARTING_FEN);
    board.forEach(Object.freeze);
    Object.freeze(board);
    const placed = setBoardCell(board, 4, 4, 'nQ270');
    assert.equal(board[4]![4], '');
    assert.equal(placed[4]![4], 'nQ270');
    assert.notEqual(placed[4], board[4]);
    for (let row = 0; row < 8; row++)
      if (row !== 4) assert.equal(placed[row], board[row]);

    const removed = setBoardCell(placed, 4, 4, '');
    assert.equal(placed[4]![4], 'nQ270');
    assert.ok(boardsEqual(removed, board));
  });

  test('moving between ranks copies two ranks and leaves undo snapshots untouched', () => {
    const board = parseFEN(STARTING_FEN);
    board.forEach(Object.freeze);
    Object.freeze(board);
    const moved = moveBoardCell(board, 6, 4, 4, 4);
    assert.equal(moved[6]![4], '');
    assert.equal(moved[4]![4], 'P');
    assert.equal(board[6]![4], 'P');
    assert.equal(board[4]![4], '');
    assert.equal(moved.filter((rank, row) => rank !== board[row]).length, 2);
    assert.equal(
      serializePosition(moved, positionContext(STARTING_FEN)),
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1'
    );
  });

  test('a same-rank capture copies one rank without mutating either source cell', () => {
    const board = setBoardCell(
      setBoardCell(createEmptyBoard(), 3, 0, 'R'),
      3,
      7,
      'q'
    );
    board.forEach(Object.freeze);
    Object.freeze(board);
    const moved = moveBoardCell(board, 3, 0, 3, 7);
    assert.equal(moved[3]![0], '');
    assert.equal(moved[3]![7], 'R');
    assert.equal(board[3]![0], 'R');
    assert.equal(board[3]![7], 'q');
    assert.equal(moved.filter((rank, row) => rank !== board[row]).length, 1);
  });

  test('unchanged actions and invalid destinations preserve board identity', () => {
    const board = parseFEN(STARTING_FEN);
    assert.equal(setBoardCell(board, 6, 4, 'P'), board);
    assert.equal(moveBoardCell(board, 6, 4, 6, 4), board);
    assert.equal(moveBoardCell(board, 4, 4, 3, 4), board);
    for (const invalid of [-1, 8, 1.5, NaN, Infinity]) {
      assert.equal(setBoardCell(board, invalid, 0, 'nK'), board);
      assert.equal(setBoardCell(board, 0, invalid, 'nK'), board);
      assert.equal(moveBoardCell(board, 6, 4, invalid, 4), board);
      assert.equal(moveBoardCell(board, 6, 4, 4, invalid), board);
      assert.equal(moveBoardCell(board, invalid, 4, 4, 4), board);
    }
  });

  test('neutral and rotated symbols retain their FFEN spelling after a move', () => {
    const board = parseFEN('8/8/8/3-*2B4/8/8/8/8 b - - 3 7');
    const moved = moveBoardCell(board, 3, 3, 4, 5);
    assert.equal(moved[4]![5], 'nB180');
    assert.equal(
      serializePosition(
        moved,
        positionContext('8/8/8/3-*2B4/8/8/8/8 b - - 3 7')
      ),
      '8/8/8/8/5-*2B2/8/8/8 b - - 3 7'
    );
  });

  test('named fairy walks and attributes survive capture and Popeye serialization', () => {
    const cell = namedCell('n', 'G', ['Royal']);
    const board = setBoardCell(
      setBoardCell(createEmptyBoard(), 2, 3, cell),
      5,
      6,
      'p'
    );
    const moved = moveBoardCell(board, 2, 3, 5, 6);
    const metadata = {
      fenMetadata: 'b - - 0 1',
      commands: [{ keyword: 'stipulation', value: 'h#2' }]
    };
    const source = serializePosition(moved, metadata);
    const restored = parseFEN(source);
    assert.equal(restored[2]![3], '');
    assert.equal(restored[5]![6], cell);
    assert.deepEqual(parseNamedCell(restored[5]![6]!)?.attributes, ['Royal']);
    assert.deepEqual(positionContext(source), { ...metadata, language: 'en' });
  });

  test('typed board comparison recognises equivalent imports and decorated cell changes', () => {
    const board = parseFEN(STARTING_FEN);
    assert.ok(boardsEqual(board, parseFEN(STARTING_FEN)));
    assert.ok(boardsEqual(board, board));
    assert.equal(boardsEqual(board, setBoardCell(board, 7, 4, 'nK')), false);
    assert.equal(boardsEqual(board, setBoardCell(board, 7, 4, 'wK90')), false);
  });

  test('position comparison preserves metadata and Popeye command order and presence', () => {
    const a = {
      fenMetadata: 'w - - 0 1',
      commands: [
        { keyword: 'Stipulation', value: '#2' },
        { keyword: 'Condition', value: 'Circe' }
      ]
    };
    assert.ok(positionContextsEqual(a, structuredClone(a)));
    assert.equal(
      positionContextsEqual(a, { ...a, fenMetadata: 'b - - 0 1' }),
      false
    );
    assert.equal(
      positionContextsEqual(a, { ...a, commands: [...a.commands].reverse() }),
      false
    );
    assert.equal(
      positionContextsEqual(a, {
        ...a,
        commands: [{ keyword: 'Stipulation', value: '#3' }]
      }),
      false
    );
    assert.equal(
      positionContextsEqual(
        { fenMetadata: a.fenMetadata },
        { fenMetadata: a.fenMetadata, commands: [] }
      ),
      false
    );
  });
});

describe('palette shortcuts', () => {
  test('piece shortcuts retain colour and Fairy orientation, without enabling markers in Standard', () => {
    assert.equal(cellName(paletteShortcut('5', 'p', false)!), 'black knight');
    assert.equal(paletteShortcut('7', null, false), null);
    assert.equal(
      paletteShortcut('0', symbolCell('n', 'N', 90), true),
      symbolCell('n', 'T', 90)
    );
    assert.equal(paletteShortcut('f', null, true), null);
  });

  test('colour cycling is reversible and keeps named walk and attributes', () => {
    const piece = namedCell('w', 'N', ['Royal']);
    const black = paletteShortcut('c', piece, true)!;
    assert.deepEqual(parseNamedCell(black), {
      ...parseNamedCell(piece),
      color: 'b'
    });
    assert.equal(paletteShortcut('c', black, true, true), piece);
    assert.equal(paletteShortcut('c', 'p', false), 'P');
  });

  test('rotation wraps in both directions and does not substitute a named walk', () => {
    assert.equal(
      paletteShortcut('r', symbolCell('n', 'Q', 270), true),
      symbolCell('n', 'Q', 0)
    );
    assert.equal(
      paletteShortcut('r', 'Q', true, true),
      symbolCell('w', 'Q', 270)
    );
    assert.equal(paletteShortcut('r', namedCell('w', 'N'), true), null);
    assert.equal(paletteShortcut('r', 'Q', false), null);
  });
});

describe('Fairy FEN', () => {
  const emptyBoard = () =>
    Array.from({ length: 8 }, () => Array<string>(8).fill(''));

  const FFEN = '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/8 b - - 12 34';

  describe('Fairy FEN (Joost de Heer syntax)', () => {
    test('implements the published neutral and clockwise rotation examples', () => {
      const board = parseFEN(FFEN);
      assert.equal(board[0]?.[0], 'nB');
      assert.equal(board[1]?.[1], 'wB90');
      assert.equal(board[2]?.[2], 'nR180');
      assert.equal(board[3]?.[3], 'bQ270');
      assert.equal(
        `${boardToFEN(board)} b - - 12 34`,
        '-B7/1*1B6/2-*2R5/3*3q4/8/8/8/8 b - - 12 34'
      );
    });

    test('all 108 distinct palette glyphs round trip, including geometric markers', () => {
      const glyphs = new Set(
        FAIRY_COLORS.flatMap((color) =>
          FAIRY_PIECE_TYPES.flatMap((type) =>
            FAIRY_ROTATIONS.map((rotation) => symbolCell(color, type, rotation))
          )
        )
      );
      assert.equal(glyphs.size, 108);
      for (const variant of glyphs) {
        const board = emptyBoard();
        board[4]![3] = variant;
        const placement = boardToFEN(board);
        const decoded = parseFEN(placement);
        assert.equal(decoded[4]?.[3], variant, placement);
        assert.equal(boardToFEN(decoded), placement, variant);
        assert.equal(validateFEN(`${placement} w - - 0 1`), true, variant);
      }
    });

    test('turned circles, crosses and squares read as upright markers', () => {
      const board = parseFEN('*1C*2x-*3S*1T4/8/8/8/8/8/8/8 w - - 0 1');
      assert.deepEqual(board[0]!.slice(0, 4), ['wC', 'bX', 'nS', 'wT90']);
    });

    test('accepts published composition examples without inventing piece codes', () => {
      // G161, Petko Petkov, feenschach 1993; Janko's FFEN specification.
      const published =
        '4n3/1-*2q2b-qp-*2n/4p-*2qp1/2*2q1pkp-r/4pP*2q1/1p2P2p/1-*2q6/*2q2KB3';
      assert.equal(validateFEN(published), true);
      assert.deepEqual(
        parseFEN(boardToFEN(parseFEN(published))),
        parseFEN(published)
      );
    });

    test('neutral letter case is insignificant, and zero turns are canonicalised', () => {
      assert.deepEqual(
        parseFEN('-q7/8/8/8/8/8/8/8'),
        parseFEN('-Q7/8/8/8/8/8/8/8')
      );
      assert.equal(
        boardToFEN(parseFEN('*0Q7/8/8/8/8/8/8/8')),
        'Q7/8/8/8/8/8/8/8'
      );
    });

    test('uses published FFEN C/X/S/T marker codes, preserving colour and turns', () => {
      const fen = 'CxSt4/8/8/8/8/8/8/8 b - - 12 34';
      assert.equal(isFairyFEN(fen), true);
      assert.equal(validateFEN(fen), true);
      assert.deepEqual(parseFEN(fen)[0], [
        'wC',
        'bX',
        'wS',
        'bT',
        '',
        '',
        '',
        ''
      ]);
      assert.equal(normalizePositionFEN(fen), fen);
      assert.equal(
        normalizePositionFEN('-*0c7/8/8/8/8/8/8/8'),
        '-C7/8/8/8/8/8/8/8 w - - 0 1'
      );
    });

    test('recognises the FEN Tool asterisk and dame in each colour without counting them as chessmen', () => {
      const fen = 'Aa-aDd-dKk/8/8/8/8/8/8/8 b - - 12 34';
      const board = parseFEN(fen);
      assert.equal(isFairyFEN(fen), true);
      assert.equal(validateFEN(fen), true);
      assert.deepEqual(board[0], [
        'wA',
        'bA',
        'nA',
        'wD',
        'bD',
        'nD',
        'K',
        'k'
      ]);
      assert.deepEqual(positionPieceCounts(board), {
        white: 1,
        black: 1,
        neutral: 0
      });
      assert.equal(boardToFEN(baseCells(board)), '6Kk/8/8/8/8/8/8/8');
      assert.equal(
        normalizePositionFEN(fen),
        'Aa-ADd-DKk/8/8/8/8/8/8/8 b - - 12 34'
      );
      assert.equal(cellName(board[0]![0]!), 'white asterisk');
      assert.equal(cellName(board[0]![4]!), 'black dame');
      const turned = '*1A*2a-*3a*1D*2d-*3d2/8/8/8/8/8/8/8';
      assert.equal(
        normalizePositionFEN(turned),
        '*1A*2a-*3ADd-D2/8/8/8/8/8/8/8 w - - 0 1'
      );
    });

    test('accepts a full FFEN board at the length limit and rejects an extra character', () => {
      const placement = Array(8).fill('-*3A'.repeat(8)).join('/');
      const fen = `${placement} w - - 1234567 1234567`;
      assert.equal(fen.length, MAX_FFEN_LENGTH);
      assert.equal(validateFEN(fen), true);
      const board = parseFEN(fen);
      assert.deepEqual(
        board,
        Array.from({ length: 8 }, () => Array(8).fill('nA270'))
      );
      assert.equal(boardToFEN(board), placement);
      assert.equal(validateFENDetailed(`${fen}0`).isValid, false);
      assert.throws(() => parseFEN(`${fen}0`), /too long/);
    });

    test('rejects truncated prefixes, invalid rotations, overflow and unsupported shapes', () => {
      for (const rank of [
        '-',
        '*',
        '*Q7',
        '*4Q7',
        '*90Q7',
        '--Q7',
        '*2-Q7',
        '-*2',
        '-Q8',
        '-Q6',
        '-Z7',
        'nQ7',
        '*4A7',
        '*90d7',
        '--D7',
        'A8',
        'D6'
      ]) {
        const fen = `${rank}/8/8/8/8/8/8/8 w - - 0 1`;
        assert.equal(validateFEN(fen), false, fen);
        assert.ok(validateFENDetailed(fen).errorMessage, fen);
      }
    });

    test('validates the metadata instead of accepting arbitrary trailing fields', () => {
      for (const metadata of [
        'x - - 0 1',
        'w KK - 0 1',
        'w - a4 0 1',
        'w - - -1 1',
        'w - - 0 0',
        'w -',
        'w - - 0 1 extra'
      ]) {
        assert.equal(
          validateFEN(`-Q7/8/8/8/8/8/8/8 ${metadata}`),
          false,
          metadata
        );
      }
      assert.equal(
        normalizePositionFEN(' -q7/8/8/8/8/8/8/8 '),
        '-Q7/8/8/8/8/8/8/8 w - - 0 1'
      );
    });

    test('accepts a full neutral rotated board while preserving the standard length limit', () => {
      const placement = Array(8).fill('-*3Q'.repeat(8)).join('/');
      const fen = `${placement} w - - 0 1`;
      assert.ok(
        fen.length > MAX_FEN_LENGTH && fen.length <= MAX_POSITION_LENGTH
      );
      assert.equal(validateFEN(fen), true);
      assert.equal(boardToFEN(parseFEN(fen)), placement);
      assert.equal(
        validateFEN(`${fen}${' '.repeat(MAX_POSITION_LENGTH)}`),
        false
      );
      assert.equal(
        validateFEN(`${STARTING_FEN}${' '.repeat(MAX_FEN_LENGTH)}`),
        false
      );
    });

    test('standard positions remain standard FEN, and metadata hyphens do not select fairy mode', () => {
      assert.equal(isFairyFEN(STARTING_FEN), false);
      assert.equal(validateFEN(STARTING_FEN), true);
      assert.equal(normalizePositionFEN(STARTING_FEN), STARTING_FEN);
      assert.equal(isFairyFEN(FFEN), true);
    });
  });

  describe('fairy diagrams in LaTeX Studio', () => {
    test('draws both additional markers on their own squares without emitting them as LaTeX pieces', () => {
      const markerFEN = 'AD6/8/8/8/8/8/8/8';
      const preview = (fen: string) =>
        generatePositionPreview({ fen, size: 320 }, pieceSetGlyphs('cburnett'));
      const asterisk = preview('A7/8/8/8/8/8/8/8');
      const dame = preview('D7/8/8/8/8/8/8/8');
      assert.match(asterisk, /<svg x=.*<(?:path|polygon) /);
      assert.match(dame, /<svg x=.*<circle /);
      assert.notEqual(asterisk, dame);
      assert.equal((preview(markerFEN).match(/<svg x=/g) ?? []).length, 2);

      const latex = fairyDiagramPieces(markerFEN);
      assert.doesNotMatch(latex, /\\pieces/);
      assert.match(latex, /^\\fieldtext\{/);
      assert.match(latex, /\\endgroup\}a8, .*\\endgroup\}b8\}/);
      assert.equal((latex.match(/\\begin\{picture\}/g) ?? []).length, 2);
      const mixed = fairyDiagramPieces('ADKk4/8/8/8/8/8/8/8');
      assert.match(mixed, /^\\pieces\[1\+1\+0\]\{wKc8, sKd8\}\n\\fieldtext\{/);
      assert.notEqual(
        fairyDiagramPieces('A7/8/8/8/8/8/8/8'),
        fairyDiagramPieces('D7/8/8/8/8/8/8/8')
      );
    });
    test('uses documented German piece names, neutral counts and R/U/L turns', () => {
      assert.equal(
        fairyDiagramPieces(FFEN),
        '\\pieces[1+1+2]{nLa8, wLRb7, nTUc6, sDLd5}'
      );
    });
    test('preserves fairy pieces in the diagram package, with metadata and mixed standard positions', () => {
      const code = generatePositionLatex({
        latexPackage: 'diagram',
        mode: 'snippet',
        positions: [{ fen: FFEN, author: 'Example' }, { fen: STARTING_FEN }]
      });
      assert.match(code, /\\pieces\[1\+1\+2\]/);
      assert.match(code, /\\author\{Example, \}/);
      assert.match(code, /\\fen\[16\+16\]/);
      assert.doesNotMatch(code, /\\fen\[[^\]]*\]\{[^}]*\*/);
    });
    test('refuses packages that cannot represent the selected fairy glyphs', () => {
      assert.throws(
        () =>
          generatePositionLatex({
            latexPackage: 'skak',
            positions: [{ fen: FFEN }]
          }),
        /require.*diagram/
      );
    });
    test('preview contains actual neutral halves and rotations', () => {
      const svg = generatePositionPreview(
        { fen: FFEN, size: 320 },
        pieceSetGlyphs('cburnett')
      );
      assert.match(svg, /rotate\(90 22.5 22.5\)/);
      assert.match(svg, /rotate\(180 22.5 22.5\)/);
      assert.match(svg, /rotate\(270 22.5 22.5\)/);
      assert.equal((svg.match(/<clipPath /g) ?? []).length, 4);
      assert.equal((svg.match(/<svg x=/g) ?? []).length, 4);
    });
  });
});
