type Side = 'white' | 'black';

interface Ply {
  text: string;
  after: string;
}

const FILES = 'abcdefgh';
const STRAIGHT = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1]
] as const;
const DIAGONAL = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1]
] as const;
const JUMPS = [
  [1, 2],
  [2, 1],
  [-1, 2],
  [-2, 1],
  [1, -2],
  [2, -1],
  [-1, -2],
  [-2, -1]
] as const;
const STEPS: Readonly<
  Record<string, ReadonlyArray<readonly [number, number]>>
> = {
  K: [...STRAIGHT, ...DIAGONAL],
  Q: [...STRAIGHT, ...DIAGONAL],
  R: STRAIGHT,
  B: DIAGONAL,
  S: JUMPS
};
const RIDERS = 'QRB';

const other = (side: Side): Side => (side === 'white' ? 'black' : 'white');
const sideOf = (piece: string): Side =>
  piece === piece.toUpperCase() ? 'white' : 'black';
const nameOf = (square: number) =>
  `${FILES[square % 8]}${Math.floor(square / 8) + 1}`;

export function placePieces(white: string, black: string): string {
  const board = Array.from({ length: 64 }, () => '.');
  for (const [pieces, side] of [
    [white, 'white'],
    [black, 'black']
  ] as const)
    for (const [, piece, file, rank] of pieces.matchAll(
      /([KQRBSP])([a-h])([1-8])/g
    ))
      board[(Number(rank) - 1) * 8 + FILES.indexOf(file!)] =
        side === 'white' ? piece! : piece!.toLowerCase();
  return board.join('');
}

function reached(board: string, from: number, side: Side): number[] {
  const kind = board[from]!.toUpperCase();
  const targets: number[] = [];
  const at = (file: number, rank: number) =>
    file >= 0 && file < 8 && rank >= 0 && rank < 8 ? rank * 8 + file : NaN;
  const file = from % 8;
  const rank = Math.floor(from / 8);
  if (kind === 'P') {
    const forward = side === 'white' ? 1 : -1;
    const step = at(file, rank + forward);
    if (board[step] === '.') {
      targets.push(step);
      const jump = at(file, rank + forward + forward);
      if (rank === (side === 'white' ? 1 : 6) && board[jump] === '.')
        targets.push(jump);
    }
    for (const sideways of [file - 1, file + 1]) {
      const target = at(sideways, rank + forward);
      const taken = board[target];
      if (taken && taken !== '.' && sideOf(taken) !== side)
        targets.push(target);
    }
    return targets;
  }
  for (const [right, up] of STEPS[kind]!)
    for (
      let target = at(file + right, rank + up), length = 2;
      target >= 0;
      target = at(file + right * length, rank + up * length), length++
    ) {
      const taken = board[target]!;
      if (taken !== '.' && sideOf(taken) === side) break;
      targets.push(target);
      if (taken !== '.' || !RIDERS.includes(kind)) break;
    }
  return targets;
}

const squaresOf = (board: string, side: Side) =>
  [...board].flatMap((piece, square) =>
    piece !== '.' && sideOf(piece) === side ? [square] : []
  );

export function inCheck(board: string, side: Side): boolean {
  const king = board.indexOf(side === 'white' ? 'K' : 'k');
  return squaresOf(board, other(side)).some((square) =>
    reached(board, square, other(side)).includes(king)
  );
}

function pliesOf(board: string, side: Side): Ply[] {
  return squaresOf(board, side).flatMap((from) =>
    reached(board, from, side).flatMap((to) => {
      const piece = board[from]!;
      const promotes = piece.toUpperCase() === 'P' && (to < 8 || to > 55);
      return (promotes ? [...'QRBS'] : ['']).flatMap((promoted) => {
        const squares = [...board];
        squares[from] = '.';
        squares[to] =
          side === 'white'
            ? promoted || piece
            : promoted.toLowerCase() || piece;
        const after = squares.join('');
        if (inCheck(after, side)) return [];
        const suffix = promoted && `=${promoted}`;
        return [{ text: `${nameOf(from)}${nameOf(to)}${suffix}`, after }];
      });
    })
  );
}

export const isMated = (board: string, side: Side) =>
  inCheck(board, side) && pliesOf(board, side).length === 0;

export function countLines(board: string, side: Side, plies: number): number {
  const next = pliesOf(board, side);
  return plies === 1
    ? next.length
    : next.reduce(
        (sum, { after }) => sum + countLines(after, other(side), plies - 1),
        0
      );
}

export function helpmates(board: string, plies: number): string[] {
  const lines: string[] = [];
  const search = (
    current: string,
    side: Side,
    left: number,
    line: string[]
  ) => {
    for (const { text, after } of pliesOf(current, side)) {
      const next = [...line, text];
      if (left > 1) search(after, other(side), left - 1, next);
      else if (isMated(after, 'black')) lines.push(next.join(' '));
    }
  };
  search(board, plies % 2 === 0 ? 'black' : 'white', plies, []);
  return lines.sort();
}

export function selfmateKeys(
  board: string,
  moves: number,
  known = new Map<string, boolean>()
): string[] {
  const mustMate = (current: string, left: number): boolean => {
    const id = `${left}${current}`;
    const cached = known.get(id);
    if (cached !== undefined) return cached;
    const replies = pliesOf(current, 'black');
    const forced =
      replies.length > 0 &&
      replies.every(
        ({ after }) =>
          isMated(after, 'white') ||
          (left > 1 &&
            pliesOf(after, 'white').some((ply) =>
              mustMate(ply.after, left - 1)
            ))
      );
    known.set(id, forced);
    return forced;
  };
  return pliesOf(board, 'white')
    .filter(({ after }) => mustMate(after, moves))
    .map(({ text }) => text)
    .sort();
}
