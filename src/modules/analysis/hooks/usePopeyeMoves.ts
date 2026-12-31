import { positionContext, serializePosition } from 'problemist/fairy';
import type { PopeyeMove } from 'problemist/popeye';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { cellColor } from '@/lib/chess/cellColor';
import type { Notify } from '@/lib/engines/core/types';
import type {
  PopeyeMoveResolver,
  PreviousMove
} from '@/lib/engines/popeye/moves';
import { tKnown } from '@/lib/language/translate';
import type { ChessBoard } from '@/lib/types';
import { passTurn, sidesAllowed } from '@/modules/analysis/tree/turns';

import { usePopeyeDestinations } from './usePopeyeDestinations';

interface Props {
  previousMove?: PreviousMove | undefined;
  active: boolean;
  turnOpen: boolean;
  fen: string;
  solverFen: string;
  board: ChessBoard;
  onCommit: (move: PopeyeMove, fen: string) => void;
  onNotify?: Notify | undefined;
  square?: readonly [number, number] | null;
}

export function usePopeyeMoves({
  previousMove,
  active,
  turnOpen,
  fen,
  solverFen,
  board,
  onCommit,
  onNotify,
  square = null
}: Props) {
  const resolver = useRef<PopeyeMoveResolver | null>(null);
  const request = useRef<object>({});
  const [previous, setPrevious] = useState<{
    fen: string;
    move: PreviousMove;
  } | null>(null);
  const [pending, setPending] = useState(false);
  const [choices, setChoices] = useState<PopeyeMove[]>([]);

  const loadResolver = useCallback(async () => {
    const { PopeyeMoveResolver } = await import('@/lib/engines/popeye/moves');
    return (resolver.current ??= new PopeyeMoveResolver());
  }, []);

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
      const next = serializePosition(
        move.board,
        passTurn({ board, metadata: positionContext(fen) }, move)
      );
      setPrevious({ fen: next, move: move.intent });
      setChoices([]);
      onCommit(move, next);
    },
    [fen, board, onCommit]
  );

  const move = useCallback(
    async (
      fromRow: number,
      fromCol: number,
      toRow: number,
      toCol: number,
      onIllegal?: () => void
    ) => {
      if (!active) return;
      cancel();
      const version = request.current;
      const piece = board[fromRow]?.[fromCol];
      if (!piece) return;
      const color = cellColor(piece);
      const sides = sidesAllowed(color, positionContext(fen), turnOpen);
      if (sides.length === 0) {
        onIllegal?.();
        return;
      }
      const context = previous?.fen === fen ? previous.move : previousMove;
      setPending(true);
      try {
        const moves = await loadResolver();
        if (request.current !== version) return;
        const candidates: PopeyeMove[] = [];
        for (const side of sides)
          candidates.push(
            ...(await moves.resolve(
              solverFen,
              side,
              fromRow * 8 + fromCol,
              toRow * 8 + toCol,
              context
            ))
          );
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
        if (!only) onIllegal?.();
        else if (others.length === 0) commit(only);
        else setChoices(unique);
      } catch (error) {
        if (
          request.current !== version ||
          (error instanceof DOMException && error.name === 'AbortError')
        )
          return;
        if (onIllegal) onIllegal();
        else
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
    [
      active,
      turnOpen,
      fen,
      solverFen,
      board,
      previous,
      previousMove,
      cancel,
      commit,
      loadResolver,
      onNotify
    ]
  );

  const lastMove = previous?.fen === fen ? previous.move : previousMove;
  const destinations = usePopeyeDestinations({
    square,
    turnOpen,
    fen,
    solverFen,
    board,
    previousMove: lastMove,
    isBusy: pending,
    loadResolver
  });

  return {
    move,
    destinations,
    pending,
    choices,
    choose: commit,
    cancel,
    previousMove: lastMove
  };
}
