import type { BoardAnimation } from 'problemist/rules';
import { type CSSProperties, memo, useLayoutEffect, useRef } from 'react';

import { getPieceKey } from '@/lib/pieces/pieceArtwork';
import type { BoardCell } from '@/lib/types';
import { useSquarePatternSetting } from '@/modules/appearance/hooks/useSquarePattern';
import styles from '@/modules/board/styles/move-animation.module.scss';

interface Props {
  id: number;
  animation: BoardAnimation;
  board: BoardCell[][];
  pieceImages: Record<string, HTMLImageElement>;
  flipped: boolean;
  lightSquare: string;
  onDone: (id: number) => void;
}

function point(square: number, flipped: boolean) {
  return {
    x: (flipped ? 7 - (square % 8) : square % 8) * 100,
    y: (flipped ? 7 - Math.floor(square / 8) : Math.floor(square / 8)) * 100
  };
}

export const MoveAnimation = memo(function MoveAnimation({
  id,
  animation,
  board,
  pieceImages,
  flipped,
  lightSquare,
  onDone
}: Props) {
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    let active = true;
    // Empty or cancelled animations must also release the underlying board.
    const animations = layer.current?.getAnimations({ subtree: true }) ?? [];
    void Promise.allSettled(
      animations.map((animation) => animation.finished)
    ).then(() => {
      if (active) onDone(id);
    });
    return () => {
      active = false;
    };
  }, [id, onDone]);
  const [pattern] = useSquarePatternSetting();
  const stages = Math.min(
    3,
    Math.max(1, ...animation.motions.map((motion) => motion.path.length - 1))
  );
  const covered = new Set(
    animation.motions
      .filter((motion) => !motion.removed)
      .map((motion) => motion.path.at(-1))
  );
  const source = (piece: BoardCell) => {
    const key = getPieceKey(piece);
    return key ? pieceImages[key]?.src : undefined;
  };
  return (
    <div
      ref={layer}
      data-move-animation=""
      className={styles.layer}
      aria-hidden="true"
      data-stages={stages}
      data-square-pattern={pattern}
      style={{ '--board-light': lightSquare } as CSSProperties}
    >
      {board
        .flatMap((rank, row) =>
          rank.map((piece, col) => ({ piece, square: row * 8 + col }))
        )
        .map(({ piece, square }) => {
          const src = source(piece);
          if (!src || covered.has(square)) return null;
          const position = point(square, flipped);
          return (
            <span
              key={`static-${square}`}
              className={styles.still}
              data-shade={
                (Math.floor(square / 8) + (square % 8)) % 2 === 1
                  ? 'dark'
                  : 'light'
              }
              style={
                {
                  '--x': `${position.x}%`,
                  '--y': `${position.y}%`
                } as CSSProperties
              }
            >
              <img src={src} alt="" draggable={false} />
            </span>
          );
        })}
      {animation.motions.flatMap((motion) => {
        const src = source(motion.piece);
        const [start, ...stops] = motion.path;
        if (!src || start === undefined) return [];
        const targets = stops.length > 0 ? stops : [start];
        return Array.from(targets, (target, index) => {
          const origin = motion.path[index] ?? start;
          const from = point(origin, flipped);
          const to = point(target, flipped);
          const last = index === targets.length - 1;
          return (
            <span
              key={`${motion.id}-${index}-${origin}`}
              className={styles.segment}
              data-last={last}
              data-removed={motion.removed}
              data-shade="dark"
              data-motion-piece={motion.piece}
              style={
                {
                  '--from-x': `${from.x}%`,
                  '--from-y': `${from.y}%`,
                  '--to-x': `${to.x}%`,
                  '--to-y': `${to.y}%`,
                  '--segments': targets.length,
                  '--segment-index': index
                } as CSSProperties
              }
            >
              <img src={src} alt="" draggable={false} />
            </span>
          );
        });
      })}
    </div>
  );
});
