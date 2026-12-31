import { positionContext } from 'problemist/fairy';
import { useEffect, useState } from 'react';

import { cellAt } from '@/lib/chess/boardUpdates';
import { cellColor } from '@/lib/chess/cellColor';
import type {
  PopeyeMoveResolver,
  PreviousMove
} from '@/lib/engines/popeye/moves';
import type { ChessBoard } from '@/lib/types';
import { sidesAllowed } from '@/modules/analysis/tree/turns';

interface Destination {
  to: [number, number];
  capture: boolean;
}

interface Props {
  square: readonly [number, number] | null;
  turnOpen: boolean;
  fen: string;
  solverFen: string;
  board: ChessBoard;
  previousMove: PreviousMove | undefined;
  isBusy: boolean;
  loadResolver: () => Promise<PopeyeMoveResolver>;
}

export function usePopeyeDestinations({
  square,
  turnOpen,
  fen,
  solverFen,
  board,
  previousMove,
  isBusy,
  loadResolver
}: Props): Destination[] | null {
  const [found, setFound] = useState<{
    key: string;
    squares: Destination[];
  } | null>(null);
  const cell = square ? cellAt(board, ...square) : '';
  const from = square && square[0] * 8 + square[1];
  const key = `${from} ${solverFen}`;

  useEffect(() => {
    if (!cell || isBusy) return;
    let isCurrent = true;
    const search = async () => {
      const resolver = await loadResolver();
      const squares = new Map<number, Destination>();
      for (const side of sidesAllowed(
        cellColor(cell),
        positionContext(fen),
        turnOpen
      )) {
        if (!isCurrent) return;
        const moves = await resolver.legalMoves(solverFen, side, previousMove);
        for (const { intent } of moves)
          if (intent.from === from)
            squares.set(intent.to, {
              to: [Math.floor(intent.to / 8), intent.to % 8],
              capture: intent.capture >= 0
            });
      }
      if (isCurrent) setFound({ key, squares: [...squares.values()] });
    };
    search().catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [
    from,
    cell,
    key,
    fen,
    solverFen,
    turnOpen,
    previousMove,
    isBusy,
    loadResolver
  ]);

  return found?.key === key ? found.squares : null;
}
