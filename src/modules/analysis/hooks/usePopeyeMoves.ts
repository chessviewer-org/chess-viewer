import { parseCellCode } from 'problemist/fairy';
import { parseNamedCell } from 'problemist/fairy';
import { positionContext, serializePosition } from 'problemist/fairy';
import type { PopeyeMove } from 'problemist/popeye';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import type {
  PopeyeMoveResolver,
  PreviousMove
} from '@/lib/engines/popeye/moves';
import { tKnown } from '@/lib/language/translate';
import type { ChessBoard } from '@/lib/types';

interface Props {
  previousMove?: PreviousMove | undefined;
  active: boolean;
  fen: string;
  board: ChessBoard;
  onCommit: (move: PopeyeMove, fen: string) => void;
  onNotify?: Notify | undefined;
}

export function usePopeyeMoves({
  previousMove,
  active,
  fen,
  board,
  onCommit,
  onNotify
}: Props) {
  const resolver = useRef<PopeyeMoveResolver | null>(null);
  const request = useRef<object>({});
  const [previous, setPrevious] = useState<{
    fen: string;
    move: PreviousMove;
  } | null>(null);
  const [pending, setPending] = useState(false);
  const [choices, setChoices] = useState<PopeyeMove[]>([]);

  const cancel = useCallback(() => {
    request.current = {};
    resolver.current?.cancel();
    setPending(false);
    setChoices([]);
  }, []);
  useLayoutEffect(() => {
    cancel();
    setPrevious((current) => (current?.fen === fen ? current : null));
    return cancel;
  }, [fen, board, active, cancel]);

  const commit = useCallback(
    (move: PopeyeMove) => {
      const next = serializePosition(move.board, positionContext(fen));
      setPrevious({ fen: next, move: move.intent });
      setChoices([]);
      onCommit(move, next);
    },
    [fen, onCommit]
  );

  const move = useCallback(
    async (fromRow: number, fromCol: number, toRow: number, toCol: number) => {
      if (!active) return;
      cancel();
      const version = request.current;
      const piece = board[fromRow]?.[fromCol];
      if (!piece) return;
      const code = parseNamedCell(piece) ?? parseCellCode(piece);
      const color = code?.color ?? (piece === piece.toUpperCase() ? 'w' : 'b');
      const source = serializePosition(board, positionContext(fen));
      const context = previous?.fen === fen ? previous.move : previousMove;
      setPending(true);
      try {
        const { PopeyeMoveResolver } =
          await import('@/lib/engines/popeye/moves');
        if (request.current !== version) return;
        resolver.current ??= new PopeyeMoveResolver();
        const moves = resolver.current;
        const resolve = (side: 'w' | 'b') =>
          moves.resolve(
            source,
            side,
            fromRow * 8 + fromCol,
            toRow * 8 + toCol,
            context
          );
        const candidates =
          color === 'n'
            ? [...(await resolve('w')), ...(await resolve('b'))]
            : await resolve(color);
        if (request.current !== version) return;
        const unique = [
          ...new Map(
            candidates.map((candidate) => [
              JSON.stringify(candidate.board),
              candidate
            ])
          ).values()
        ];
        const [only, ...others] = unique;
        if (only && others.length === 0) commit(only);
        else setChoices(unique);
      } catch (error) {
        if (
          request.current === version &&
          !(error instanceof DOMException && error.name === 'AbortError')
        )
          onNotify?.(
            tKnown(
              error instanceof Error
                ? error.message
                : 'Popeye could not check this move.'
            ),
            'error'
          );
      } finally {
        if (request.current === version) setPending(false);
      }
    },
    [active, fen, board, previous, previousMove, cancel, commit, onNotify]
  );

  return {
    move,
    pending,
    choices,
    choose: commit,
    cancel,
    previousMove: previous?.fen === fen ? previous.move : previousMove
  };
}
