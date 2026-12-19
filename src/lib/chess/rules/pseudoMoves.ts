import { isAttacked, pawnStep, reach } from './attacks';
import {
  inside,
  type Move,
  opponent,
  type Position,
  squareCoords
} from './chessPosition';
import { pieceOf, SPECS } from './pieces';

const PROMOTIONS = ['q', 'r', 'b', 'n'] as const;

export function pseudoMoves(position: Position): Move[] {
  const { board, turn } = position;
  const moves: Move[] = [];
  const push = (
    from: [number, number],
    row: number,
    col: number,
    cell: string,
    extra: Partial<Move> = {}
  ) =>
    moves.push({
      from,
      to: [row, col],
      piece: cell,
      capture: !!pieceOf(board[row]![col]!) || extra.kind === 'enPassant',
      ...extra
    });
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const cell = board[row]![col]!;
      const piece = pieceOf(cell);
      if (!piece || (piece.color !== turn && piece.color !== 'n')) continue;
      const from: [number, number] = [row, col];
      if (piece.walk === 'P') {
        const step = pawnStep(turn);
        const last = turn === 'w' ? 0 : 7;
        const start = turn === 'w' ? 6 : 1;
        const plain = /^n?[Pp]$/.test(cell);
        const addPawn = (r: number, c: number, extra: Partial<Move> = {}) => {
          if (r !== last || !plain) push(from, r, c, cell, extra);
          else
            for (const promotion of PROMOTIONS)
              push(from, r, c, cell, { ...extra, promotion });
        };
        if (inside(row + step, col) && !pieceOf(board[row + step]![col]!)) {
          addPawn(row + step, col);
          if (row === start && !pieceOf(board[row + 2 * step]![col]!))
            push(from, row + 2 * step, col, cell);
        }
        for (const dc of [-1, 1]) {
          const r = row + step;
          const c = col + dc;
          if (!inside(r, c)) continue;
          const target = pieceOf(board[r]![c]!);
          if (target && target.color !== turn) addPawn(r, c);
          else if (!target && position.enPassant !== '-') {
            const [er, ec] = squareCoords(position.enPassant);
            if (er === r && ec === c) addPawn(r, c, { kind: 'enPassant' });
          }
        }
        continue;
      }
      const spec = SPECS[piece.walk];
      if (!spec) continue;
      for (const [r, c] of reach(board, row, col, spec))
        if (pieceOf(board[r]![c]!)?.color !== turn) push(from, r, c, cell);
    }
  }
  const home = turn === 'w' ? 7 : 0;
  const king = turn === 'w' ? 'K' : 'k';
  const enemy = opponent(turn);
  if (board[home]![4] === king && !isAttacked(board, home, 4, enemy)) {
    const rook = turn === 'w' ? 'R' : 'r';
    const right = (side: string) =>
      position.castling.includes(turn === 'w' ? side : side.toLowerCase());
    const free = (cols: number[]) => cols.every((c) => !board[home]![c]);
    const safe = (cols: number[]) =>
      cols.every((c) => !isAttacked(board, home, c, enemy));
    if (right('K') && board[home]![7] === rook && free([5, 6]) && safe([5, 6]))
      push([home, 4], home, 6, king, { kind: 'castleShort' });
    if (
      right('Q') &&
      board[home]![0] === rook &&
      free([1, 2, 3]) &&
      safe([2, 3])
    )
      push([home, 4], home, 2, king, { kind: 'castleLong' });
  }
  return moves;
}
