import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createEmptyBoard, STARTING_FEN } from '@chessviewer-org/chess-viewer';

import {
  baseCells,
  boardToFEN,
  cellName,
  cellToFenPiece,
  isFairyCell,
  parseCellCode,
  positionPieceCounts
} from '@/lib/chess/boardCells';
import { namedCell } from '@/lib/chess/fairyCells';
import {
  FAIRY_COLORS,
  FAIRY_PIECE_TYPES,
  FAIRY_ROTATIONS,
  fairyCode
} from '@/lib/chess/fairyPieces';
import { parseFEN } from '@/lib/chess/fenParser';
import { getPieceKey, piecePath } from '@/lib/pieces/pieceUtils';
import { type ChessBoard, type PieceSymbol } from '@/lib/types';
import { moveBoardCell, setBoardCell } from '@/modules/board/boardUpdates';
import {
  type PieceSelection,
  resolveBoardClick
} from '@/modules/board/clickSelection';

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
